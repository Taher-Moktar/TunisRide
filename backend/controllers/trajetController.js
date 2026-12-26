const { randomUUID: uuidv4 } = require('crypto');
const pool = require('../config/database');
const { getIO } = require('../config/socket');

const TRAJET_SELECT = `
  SELECT DISTINCT t.id, t.*,
    gd.nom as gouvernorat_depart, gd.latitude as lat_depart, gd.longitude as lng_depart,
    ga.nom as gouvernorat_arrivee, ga.latitude as lat_arrivee, ga.longitude as lng_arrivee,
    ad.nom as arret_depart_nom, aa.nom as arret_arrivee_nom,
    u.nom as conducteur_nom, u.prenom as conducteur_prenom,
    u.photo_profil as conducteur_photo, u.telephone as conducteur_tel,
    c.note_moyenne, c.marque_voiture, c.modele_voiture, c.couleur_voiture, c.numero_plaque
  FROM trajets t
  JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
  JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
  LEFT JOIN arrets ad ON t.arret_depart_id = ad.id
  LEFT JOIN arrets aa ON t.arret_arrivee_id = aa.id
  JOIN users u ON t.conducteur_id = u.id
  LEFT JOIN conducteurs c ON c.user_id = u.id
`;

async function getTrajets(req, res, next) {
  try {
    const { depart, arrivee, date, prix_max, note_min } = req.query;

    let query = TRAJET_SELECT + ` WHERE t.statut = 'planifié' AND t.places_disponibles > 0`;
    const params = [];

    if (depart) { query += ' AND t.gouvernorat_depart_id = ?'; params.push(depart); }
    if (arrivee) { query += ' AND t.gouvernorat_arrivee_id = ?'; params.push(arrivee); }
    if (date) { query += ' AND t.date_depart = ?'; params.push(date); }
    if (prix_max) { query += ' AND t.prix <= ?'; params.push(prix_max); }
    if (note_min) { query += ' AND c.note_moyenne >= ?'; params.push(note_min); }

    query += ' ORDER BY t.date_depart ASC, t.heure_depart ASC LIMIT 50';

    const [trajets] = await pool.execute(query, params);
    res.json(trajets);
  } catch (err) {
    next(err);
  }
}

async function getTrajetById(req, res, next) {
  try {
    const [rows] = await pool.execute(TRAJET_SELECT + ' WHERE t.id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Trajet introuvable.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function createTrajet(req, res, next) {
  try {
    const {
      gouvernorat_depart_id, gouvernorat_arrivee_id,
      arret_depart_id, arret_arrivee_id,
      date_depart, heure_depart, places_total, prix, description,
      adresse_depart
    } = req.body;

    if (!gouvernorat_depart_id || !gouvernorat_arrivee_id || !date_depart || !heure_depart || !places_total || !prix) {
      return res.status(400).json({ message: 'Champs obligatoires manquants.' });
    }

    if (gouvernorat_depart_id === gouvernorat_arrivee_id) {
      return res.status(400).json({ message: 'Départ et arrivée doivent être différents.' });
    }

    // Vérifier le rôle
    const role = req.user.role;
    console.log('[createTrajet] user_id:', req.user.id, 'role:', role);
    if (role !== 'conducteur' && role !== 'les_deux' && role !== 'admin') {
      return res.status(403).json({ message: 'Vous n\'êtes pas conducteur.' });
    }

    // Vérifier chevauchement d'horaire
    const [chevauchement] = await pool.execute(
      `SELECT id FROM trajets
       WHERE conducteur_id = ?
       AND DATE(date_depart) = DATE(?)
       AND statut_trajet != 'terminé'
       AND ABS(TIMESTAMPDIFF(MINUTE,
           CONCAT(date_depart, ' ', heure_depart),
           CONCAT(?, ' ', ?))) < 120`,
      [req.user.id, date_depart, date_depart, heure_depart]
    );
    if (chevauchement.length > 0) {
      return res.status(409).json({ message: 'Vous avez déjà un trajet prévu à cette date. Veuillez choisir une autre date ou heure.' });
    }

    // Vérifier que le conducteur est validé
    const [conducteur] = await pool.execute(
      'SELECT statut_verification, nombre_places_total FROM conducteurs WHERE user_id = ?',
      [req.user.id]
    );
    console.log('[createTrajet] conducteur trouvé:', conducteur.length,
      'statut:', conducteur[0]?.statut_verification);
    if (conducteur.length === 0) {
      return res.status(403).json({ message: 'Demande conducteur en attente de validation.' });
    }
    if (conducteur[0].statut_verification !== 'vérifié') {
      return res.status(403).json({ message: 'Votre compte conducteur n\'est pas encore validé.' });
    }

    const id = uuidv4();
    await pool.execute(
      `INSERT INTO trajets (id, conducteur_id, gouvernorat_depart_id, gouvernorat_arrivee_id,
       arret_depart_id, arret_arrivee_id, date_depart, heure_depart,
       places_disponibles, places_total, prix, description, adresse_depart)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user.id, gouvernorat_depart_id, gouvernorat_arrivee_id,
       arret_depart_id || null, arret_arrivee_id || null,
       date_depart, heure_depart, places_total, places_total, prix, description || null,
       adresse_depart || null]
    );

    const [newTrajet] = await pool.execute(TRAJET_SELECT + ' WHERE t.id = ?', [id]);
    res.status(201).json(newTrajet[0]);
  } catch (err) {
    next(err);
  }
}

async function updateTrajet(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute('SELECT conducteur_id, statut FROM trajets WHERE id = ?', [id]);

    if (rows.length === 0) return res.status(404).json({ message: 'Trajet introuvable.' });
    if (rows[0].conducteur_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Non autorisé.' });
    }
    if (rows[0].statut !== 'planifié') {
      return res.status(400).json({ message: 'Impossible de modifier un trajet en cours ou terminé.' });
    }

    const { date_depart, heure_depart, prix, description, places_disponibles } = req.body;
    await pool.execute(
      `UPDATE trajets SET date_depart = COALESCE(?, date_depart),
       heure_depart = COALESCE(?, heure_depart), prix = COALESCE(?, prix),
       description = COALESCE(?, description), places_disponibles = COALESCE(?, places_disponibles)
       WHERE id = ?`,
      [date_depart || null, heure_depart || null, prix || null, description || null, places_disponibles || null, id]
    );

    res.json({ message: 'Trajet mis à jour.' });
  } catch (err) {
    next(err);
  }
}

async function deleteTrajet(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute('SELECT conducteur_id, statut FROM trajets WHERE id = ?', [id]);

    if (rows.length === 0) return res.status(404).json({ message: 'Trajet introuvable.' });
    if (rows[0].conducteur_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Non autorisé.' });
    }
    if (rows[0].statut === 'en_cours') {
      return res.status(400).json({ message: 'Impossible d\'annuler un trajet en cours.' });
    }

    await pool.execute('UPDATE trajets SET statut = "annulé" WHERE id = ?', [id]);
    // Notifier les passagers
    try {
      getIO().to(`trajet_${id}`).emit('trajet_annule', { trajet_id: id });
    } catch (e) {}

    res.json({ message: 'Trajet annulé.' });
  } catch (err) {
    next(err);
  }
}

async function getGouvernorats(req, res, next) {
  try {
    const [gouvernorats] = await pool.execute('SELECT * FROM gouvernorats ORDER BY nom');
    res.json(gouvernorats);
  } catch (err) {
    next(err);
  }
}

async function getArrets(req, res, next) {
  try {
    const { gouvernorat_id } = req.query;
    let query = 'SELECT * FROM arrets WHERE actif = TRUE';
    const params = [];
    if (gouvernorat_id) { query += ' AND gouvernorat_id = ?'; params.push(gouvernorat_id); }
    const [arrets] = await pool.execute(query, params);
    res.json(arrets);
  } catch (err) {
    next(err);
  }
}

async function demarrerTrajet(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      `SELECT t.conducteur_id, t.statut, gd.nom as depart, ga.nom as arrivee
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       WHERE t.id = ?`,
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Trajet introuvable.' });
    if (rows[0].conducteur_id !== req.user.id) return res.status(403).json({ message: 'Non autorisé.' });
    if (rows[0].statut !== 'planifié') return res.status(400).json({ message: 'Ce trajet ne peut pas être démarré.' });

    await pool.execute(
      'UPDATE trajets SET statut = "en_cours", statut_trajet = "en_cours", demarre_a = NOW() WHERE id = ?',
      [id]
    );
    console.log(`[demarrerTrajet] trajet ${id} démarré`);

    // Notif DB à tous les passagers confirmés
    const [passagers] = await pool.execute(
      'SELECT passager_id FROM reservations WHERE trajet_id = ? AND statut = "confirmé"',
      [id]
    );
    const titre = 'Trajet démarré !';
    const message = `Le trajet ${rows[0].depart} → ${rows[0].arrivee} vient de démarrer.`;
    for (const p of passagers) {
      await pool.execute(
        'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
        [p.passager_id, titre, message, 'trajet']
      ).catch(() => {});
    }

    try {
      const io = getIO();
      io.to(`trajet_${id}`).emit('trajet_demarre', { trajet_id: id });
      io.to('admins').emit('trajet_demarre', { trajet_id: id });
    } catch (e) {}

    res.json({ message: 'Trajet démarré.' });
  } catch (err) {
    next(err);
  }
}

async function terminerTrajet(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      `SELECT t.conducteur_id, t.statut, gd.nom as depart, ga.nom as arrivee
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       WHERE t.id = ?`,
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Trajet introuvable.' });
    if (rows[0].conducteur_id !== req.user.id) return res.status(403).json({ message: 'Non autorisé.' });
    if (rows[0].statut !== 'en_cours') return res.status(400).json({ message: 'Ce trajet n\'est pas en cours.' });

    await pool.execute(
      'UPDATE trajets SET statut = "terminé", statut_trajet = "terminé", termine_a = NOW() WHERE id = ?',
      [id]
    );
    console.log(`[terminerTrajet] trajet ${id} terminé`);

    // Marquer les réservations comme terminées + récupérer passagers
    const [passagers] = await pool.execute(
      'SELECT passager_id FROM reservations WHERE trajet_id = ? AND statut = "confirmé"',
      [id]
    );
    await pool.execute('UPDATE reservations SET statut = "terminé" WHERE trajet_id = ? AND statut = "confirmé"', [id]);

    // Créditer points conducteur + nb trajets
    await pool.execute('UPDATE users SET points_fidelite = points_fidelite + 20 WHERE id = ?', [req.user.id]);
    await pool.execute('UPDATE conducteurs SET nombre_trajets_effectues = nombre_trajets_effectues + 1 WHERE user_id = ?', [req.user.id]);

    // Notif DB passagers : trajet terminé + invitation à évaluer
    const titre = 'Trajet terminé';
    const message = `Votre trajet ${rows[0].depart} → ${rows[0].arrivee} est terminé. N'oubliez pas d'évaluer votre conducteur !`;
    for (const p of passagers) {
      await pool.execute(
        'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
        [p.passager_id, titre, message, 'evaluation']
      ).catch(() => {});
    }

    try {
      const io = getIO();
      io.to(`trajet_${id}`).emit('trajet_termine', { trajet_id: id });
      io.to('admins').emit('trajet_termine', { trajet_id: id });
    } catch (e) {}

    res.json({ message: 'Trajet terminé.' });
  } catch (err) {
    next(err);
  }
}

async function updatePosition(req, res, next) {
  try {
    const { id } = req.params;
    const { latitude, longitude } = req.body;

    if (!latitude || !longitude) return res.status(400).json({ message: 'Coordonnées manquantes.' });

    await pool.execute(
      'UPDATE trajets SET latitude_actuelle = ?, longitude_actuelle = ? WHERE id = ? AND conducteur_id = ?',
      [latitude, longitude, id, req.user.id]
    );
    console.log(`[updatePosition] trajet ${id} → lat:${latitude} lng:${longitude}`);

    try {
      const io = getIO();
      const payload = { trajet_id: id, latitude, longitude };
      io.to(`trajet_${id}`).emit('conducteur_position', payload);
      io.to('admins').emit('conducteur_position', payload);
    } catch (e) {}

    res.json({ message: 'Position mise à jour.' });
  } catch (err) {
    next(err);
  }
}

async function getMesTrajets(req, res, next) {
  try {
    const [trajets] = await pool.execute(
      TRAJET_SELECT + ' WHERE t.conducteur_id = ? ORDER BY t.created_at DESC',
      [req.user.id]
    );
    res.json(trajets);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTrajets, getTrajetById, createTrajet, updateTrajet, deleteTrajet,
  getGouvernorats, getArrets, demarrerTrajet, terminerTrajet, updatePosition, getMesTrajets
};
