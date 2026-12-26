const { randomUUID: uuidv4 } = require('crypto');
const pool = require('../config/database');
const { getIO } = require('../config/socket');
const { generateQRCode } = require('../services/qrService');
const {
  sendReservationEmailConducteur,
  sendReservationEmailPassager,
  sendPartageTrajetEmail,
  sendReservationAcceptedEmail,
  sendReservationRefusedEmail
} = require('../services/emailService');
const { ajouterPoints } = require('../services/fideliteService');
const { findOrCreateConversation } = require('./messageController');

async function getReservations(req, res, next) {
  try {
    const [reservations] = await pool.execute(
      `SELECT r.*,
       t.date_depart, t.heure_depart, t.prix, t.statut as trajet_statut,
       t.conducteur_id,
       gd.nom as gouvernorat_depart, ga.nom as gouvernorat_arrivee,
       u.nom as conducteur_nom, u.prenom as conducteur_prenom, u.photo_profil as conducteur_photo,
       u.telephone as conducteur_tel, c.marque_voiture, c.couleur_voiture, c.numero_plaque, c.note_moyenne
       FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       JOIN users u ON t.conducteur_id = u.id
       LEFT JOIN conducteurs c ON c.user_id = u.id
       WHERE r.passager_id = ?
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    console.log(`[getReservations] passager=${req.user.id} → ${reservations.length} réservation(s)`);
    res.json(reservations);
  } catch (err) {
    console.error('[getReservations] Erreur SQL:', err.message, '| user:', req.user?.id);
    next(err);
  }
}

// GET passagers pour un trajet du conducteur
async function getPassagersDuTrajet(req, res, next) {
  try {
    const { trajet_id } = req.params;

    // Vérifier que c'est bien le conducteur du trajet
    const [trajets] = await pool.execute(
      'SELECT conducteur_id FROM trajets WHERE id = ?',
      [trajet_id]
    );
    if (trajets.length === 0) return res.status(404).json({ message: 'Trajet introuvable.' });
    if (trajets[0].conducteur_id !== req.user.id) return res.status(403).json({ message: 'Non autorisé.' });

    const [passagers] = await pool.execute(
      `SELECT r.id as reservation_id, r.statut, r.created_at, r.qr_valide,
       COALESCE(r.nombre_places, 1) as nombre_places,
       u.id, u.nom, u.prenom, u.telephone, u.photo_profil,
       (SELECT AVG(note) FROM evaluations WHERE evalue_id = u.id AND type = 'passager') as note_moyenne
       FROM reservations r
       JOIN users u ON r.passager_id = u.id
       WHERE r.trajet_id = ? AND r.statut IN ('en_attente','confirmé')
       ORDER BY r.created_at ASC`,
      [trajet_id]
    );

    res.json(passagers);
  } catch (err) {
    next(err);
  }
}

// GET tous les trajets du conducteur avec leurs passagers
async function getMesTrajetsAvecPassagers(req, res, next) {
  try {
    // Vérifier que l'utilisateur est un conducteur vérifié
    const role = req.user?.role;
    if (role !== 'conducteur' && role !== 'les_deux') {
      return res.status(403).json({ message: 'Accès refusé - Conducteur requis.' });
    }
    const [cond] = await pool.execute(
      'SELECT statut_verification FROM conducteurs WHERE user_id = ?',
      [req.user.id]
    );
    if (cond.length === 0 || cond[0].statut_verification !== 'vérifié') {
      return res.status(403).json({ message: 'Accès refusé - Conducteur non vérifié.' });
    }

    const [trajets] = await pool.execute(
      `SELECT t.id, t.date_depart, t.heure_depart, t.places_disponibles, t.places_total,
       t.prix, t.statut,
       gd.nom as gouvernorat_depart, ga.nom as gouvernorat_arrivee
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       WHERE t.conducteur_id = ? AND t.statut IN ('planifié','en_cours')
       ORDER BY t.date_depart ASC, t.heure_depart ASC`,
      [req.user.id]
    );

    // Pour chaque trajet, récupérer les passagers
    const result = await Promise.all(trajets.map(async (trajet) => {
      const [passagers] = await pool.execute(
        `SELECT r.id as reservation_id, r.statut, r.qr_valide,
         COALESCE(r.nombre_places, 1) as nombre_places,
         u.id, u.nom, u.prenom, u.telephone, u.photo_profil,
         (SELECT AVG(note) FROM evaluations WHERE evalue_id = u.id AND type = 'passager') as note_moyenne
         FROM reservations r
         JOIN users u ON r.passager_id = u.id
         WHERE r.trajet_id = ? AND r.statut IN ('en_attente','confirmé')
         ORDER BY r.statut DESC, r.created_at ASC`,
        [trajet.id]
      );
      return { ...trajet, passagers };
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function createReservation(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { trajet_id } = req.body;
    const nombre_places = parseInt(req.body.nombre_places) || 1;
    if (!trajet_id) return res.status(400).json({ message: 'trajet_id requis.' });
    if (nombre_places < 1) return res.status(400).json({ message: 'Le nombre de places doit être au moins 1.' });

    await conn.beginTransaction();

    // Vérifier le trajet
    const [trajets] = await conn.execute(
      `SELECT t.*, gd.nom as depart, ga.nom as arrivee,
       u.id as conducteur_user_id, u.email as conducteur_email,
       u.nom as conducteur_nom, u.prenom as conducteur_prenom,
       u.telephone as conducteur_tel, c.marque_voiture, c.modele_voiture,
       c.couleur_voiture, c.numero_plaque, c.note_moyenne
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       JOIN users u ON t.conducteur_id = u.id
       LEFT JOIN conducteurs c ON c.user_id = u.id
       WHERE t.id = ? FOR UPDATE`,
      [trajet_id]
    );

    if (trajets.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Trajet introuvable.' });
    }

    const trajet = trajets[0];

    if (trajet.statut !== 'planifié') {
      await conn.rollback();
      return res.status(400).json({ message: 'Ce trajet n\'est plus disponible.' });
    }

    if (trajet.places_disponibles <= 0) {
      await conn.rollback();
      return res.status(400).json({ message: 'Plus de places disponibles.' });
    }

    if (nombre_places > trajet.places_disponibles) {
      await conn.rollback();
      return res.status(400).json({ message: `Seulement ${trajet.places_disponibles} place(s) disponible(s).` });
    }

    if (trajet.conducteur_user_id === req.user.id) {
      await conn.rollback();
      return res.status(400).json({ message: 'Vous ne pouvez pas réserver votre propre trajet.' });
    }

    // Vérifier si déjà réservé (statut actif)
    const [existing] = await conn.execute(
      'SELECT id FROM reservations WHERE trajet_id = ? AND passager_id = ? AND statut IN ("en_attente","confirmé")',
      [trajet_id, req.user.id]
    );
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({ message: 'Vous avez déjà une réservation pour ce trajet.' });
    }

    // Récupérer infos passager
    const [passagers] = await conn.execute(
      'SELECT id, nom, prenom, email, telephone, photo_profil FROM users WHERE id = ?',
      [req.user.id]
    );
    const passager = passagers[0];

    // Note moyenne passager
    const [noteRows] = await conn.execute(
      'SELECT AVG(note) as note_avg FROM evaluations WHERE evalue_id = ? AND type = "passager"',
      [req.user.id]
    );
    passager.note = noteRows[0].note_avg ? parseFloat(noteRows[0].note_avg).toFixed(1) : null;

    const reservationId = uuidv4();

    // Créer la réservation en statut EN_ATTENTE
    // Essai avec nombre_places, fallback sans si la colonne n'existe pas encore
    try {
      await conn.execute(
        `INSERT INTO reservations (id, trajet_id, passager_id, statut, qr_code, nombre_places) VALUES (?, ?, ?, 'en_attente', ?, ?)`,
        [reservationId, trajet_id, req.user.id, reservationId, nombre_places]
      );
    } catch (insertErr) {
      if (insertErr.code === 'ER_BAD_FIELD_ERROR') {
        // La colonne nombre_places n'existe pas encore -> fallback
        await conn.execute(
          `INSERT INTO reservations (id, trajet_id, passager_id, statut, qr_code) VALUES (?, ?, ?, 'en_attente', ?)`,
          [reservationId, trajet_id, req.user.id, reservationId]
        );
      } else {
        throw insertErr;
      }
    }

    // Décrémenter les places (réservées mais en attente)
    await conn.execute(
      'UPDATE trajets SET places_disponibles = places_disponibles - ? WHERE id = ?',
      [nombre_places, trajet_id]
    );

    await conn.commit();

    // Émettre places_disponibles mis à jour
    try {
      const [[t]] = await pool.execute('SELECT places_disponibles FROM trajets WHERE id = ?', [trajet_id]);
      getIO().emit('update_places', { trajet_id, places_disponibles: t.places_disponibles });
    } catch (e) {}

    // Notification Socket.io au conducteur
    try {
      getIO().to(`user_${trajet.conducteur_user_id}`).emit('nouvelle_reservation', {
        message: `${passager.prenom} ${passager.nom} veut réserver ${nombre_places} place(s) sur votre trajet`,
        trajet_id,
        reservation_id: reservationId,
        nombre_places,
        passager,
        sender_id: req.user.id,
        depart: trajet.depart,
        arrivee: trajet.arrivee,
        heure: trajet.heure_depart?.substring(0, 5)
      });
    } catch (e) {}

    // Notification BDD
    try {
      await pool.execute(
        'INSERT INTO notifications (user_id, sender_id, trajet_id, reservation_id, titre, message, type) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [trajet.conducteur_user_id, req.user.id, trajet_id, reservationId,
         'Nouvelle demande de réservation',
         `${passager.prenom} ${passager.nom} veut réserver ${nombre_places} place(s) sur votre trajet ${trajet.depart} → ${trajet.arrivee}`,
         'reservation']
      ).catch(() =>
        pool.execute(
          'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
          [trajet.conducteur_user_id,
           'Nouvelle demande de réservation',
           `${passager.prenom} ${passager.nom} veut réserver ${nombre_places} place(s) sur votre trajet`,
           'reservation']
        )
      );
    } catch (e) {}

    // Email au conducteur
    const trajetInfo = {
      depart: trajet.depart,
      arrivee: trajet.arrivee,
      date: new Date(trajet.date_depart).toLocaleDateString('fr-TN'),
      heure: trajet.heure_depart.substring(0, 5),
      prix: trajet.prix
    };

    try {
      await sendReservationEmailConducteur(trajet.conducteur_email, trajet.conducteur_prenom, passager, trajetInfo);
    } catch (emailErr) {
      console.error('Erreur email conducteur:', emailErr.message);
    }

    // Créer conversation automatiquement
    try {
      await findOrCreateConversation(req.user.id, trajet.conducteur_user_id, trajet_id);
    } catch (e) {}

    res.status(201).json({
      message: 'Demande de réservation envoyée. En attente d\'acceptation du conducteur.',
      reservation_id: reservationId,
      statut: 'en_attente'
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

// Conducteur ACCEPTE une réservation
async function accepterReservation(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;

    const [rows] = await conn.execute(
      `SELECT r.*, t.conducteur_id,
       t.date_depart, t.heure_depart, t.prix,
       gd.nom as depart, ga.nom as arrivee,
       p.nom as passager_nom, p.prenom as passager_prenom,
       p.email as passager_email, p.telephone as passager_tel,
       cu.nom as conducteur_nom, cu.prenom as conducteur_prenom,
       cu.telephone as conducteur_tel,
       c.marque_voiture, c.modele_voiture, c.couleur_voiture, c.numero_plaque
       FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       JOIN users p ON r.passager_id = p.id
       JOIN users cu ON t.conducteur_id = cu.id
       LEFT JOIN conducteurs c ON c.user_id = cu.id
       WHERE r.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Réservation introuvable.' });
    }
    const resa = rows[0];

    if (resa.conducteur_id !== req.user.id) {
      return res.status(403).json({ message: 'Non autorisé.' });
    }

    // Idempotent : déjà acceptée -> succès direct (double-clic / double requête)
    if (resa.statut === 'confirmé') {
      return res.json({ message: 'Réservation déjà acceptée.', reservation_id: id, already_done: true });
    }

    if (resa.statut !== 'en_attente') {
      return res.status(400).json({
        message: `Cette réservation ne peut pas être acceptée (statut actuel : ${resa.statut}).`
      });
    }

    await conn.beginTransaction();

    await conn.execute(
      'UPDATE reservations SET statut = "confirmé" WHERE id = ?',
      [id]
    );

    await conn.commit();

    // Points fidélité passager
    try {
      await ajouterPoints(resa.passager_id, 10, 'reservation', 'Réservation confirmée');
    } catch (e) {}

    // Notification Socket.io au passager
    try {
      getIO().to(`user_${resa.passager_id}`).emit('reservation_acceptee', {
        reservation_id: id,
        message: 'Votre réservation a été acceptée !',
        trajet_id: resa.trajet_id
      });
    } catch (e) {}

    // Notification BDD au passager
    try {
      await pool.execute(
        'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
        [resa.passager_id, 'Réservation confirmée !',
         `${resa.conducteur_prenom} ${resa.conducteur_nom} a accepté votre réservation pour le trajet ${resa.depart} → ${resa.arrivee}`,
         'reservation']
      );
    } catch (e) {}

    // Email de confirmation au passager
    try {
      const conducteurInfo = {
        nom: resa.conducteur_nom, prenom: resa.conducteur_prenom,
        telephone: resa.conducteur_tel,
        marque: resa.marque_voiture, modele: resa.modele_voiture,
        couleur: resa.couleur_voiture, plaque: resa.numero_plaque
      };
      const trajetInfo = {
        depart: resa.depart, arrivee: resa.arrivee,
        date: new Date(resa.date_depart).toLocaleDateString('fr-TN'),
        heure: resa.heure_depart.substring(0, 5),
        prix: resa.prix
      };
      await sendReservationAcceptedEmail(
        resa.passager_email, resa.passager_prenom,
        conducteurInfo, trajetInfo, null
      );
    } catch (emailErr) {
      console.error('Erreur email acceptation:', emailErr.message);
    }

    res.json({ message: 'Réservation acceptée.', reservation_id: id });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

// Conducteur REFUSE une réservation
async function refuserReservation(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { raison } = req.body;

    const [rows] = await conn.execute(
      `SELECT r.*, t.conducteur_id,
       t.date_depart, t.heure_depart,
       gd.nom as depart, ga.nom as arrivee,
       p.nom as passager_nom, p.prenom as passager_prenom, p.email as passager_email
       FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       JOIN users p ON r.passager_id = p.id
       WHERE r.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Réservation introuvable.' });
    }
    const resa = rows[0];

    if (resa.conducteur_id !== req.user.id) {
      return res.status(403).json({ message: 'Non autorisé.' });
    }

    // Idempotent : déjà refusée
    if (resa.statut === 'refusé') {
      return res.json({ message: 'Réservation déjà refusée.', reservation_id: id, already_done: true });
    }

    if (resa.statut !== 'en_attente') {
      return res.status(400).json({
        message: `Cette réservation ne peut pas être refusée (statut actuel : ${resa.statut}).`
      });
    }

    await conn.beginTransaction();

    const nb = resa.nombre_places || 1;
    await conn.execute('UPDATE reservations SET statut = "refusé", raison_refus = ? WHERE id = ?', [raison || null, id]);
    // Remettre les places
    await conn.execute(
      'UPDATE trajets SET places_disponibles = places_disponibles + ? WHERE id = ?',
      [nb, resa.trajet_id]
    );

    await conn.commit();

    // Émettre places mis à jour
    try {
      const [[t]] = await pool.execute('SELECT places_disponibles FROM trajets WHERE id = ?', [resa.trajet_id]);
      getIO().emit('update_places', { trajet_id: resa.trajet_id, places_disponibles: t.places_disponibles });
    } catch (e) {}

    // Notification Socket.io au passager
    try {
      getIO().to(`user_${resa.passager_id}`).emit('reservation_refusee', {
        reservation_id: id,
        message: 'Votre demande de réservation a été refusée.',
        raison: raison || null,
        trajet_id: resa.trajet_id
      });
    } catch (e) {}

    // Notification BDD au passager
    try {
      await pool.execute(
        'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
        [resa.passager_id, 'Réservation refusée',
         `Votre demande pour le trajet ${resa.depart} → ${resa.arrivee} a été refusée.${raison ? ' Raison : ' + raison : ''}`,
         'reservation']
      );
    } catch (e) {}

    // Email de refus au passager
    try {
      const trajetInfo = {
        depart: resa.depart, arrivee: resa.arrivee,
        date: new Date(resa.date_depart).toLocaleDateString('fr-TN'),
        heure: resa.heure_depart.substring(0, 5)
      };
      await sendReservationRefusedEmail(
        resa.passager_email, resa.passager_prenom,
        trajetInfo, raison || null
      );
    } catch (emailErr) {
      console.error('Erreur email refus:', emailErr.message);
    }

    res.json({ message: 'Réservation refusée.', reservation_id: id });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function cancelReservation(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const [rows] = await conn.execute(
      'SELECT r.*, t.conducteur_id, t.statut as trajet_statut FROM reservations r JOIN trajets t ON r.trajet_id = t.id WHERE r.id = ?',
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Réservation introuvable.' });
    const resa = rows[0];

    if (resa.passager_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Non autorisé.' });
    }
    if (!['en_attente', 'confirmé'].includes(resa.statut)) {
      return res.status(400).json({ message: 'Cette réservation ne peut plus être annulée.' });
    }
    if (resa.trajet_statut === 'en_cours') {
      return res.status(400).json({ message: 'Impossible d\'annuler une réservation pour un trajet en cours.' });
    }

    const nbCancel = resa.nombre_places || 1;
    await conn.beginTransaction();
    await conn.execute('UPDATE reservations SET statut = "annulé" WHERE id = ?', [id]);
    await conn.execute('UPDATE trajets SET places_disponibles = places_disponibles + ? WHERE id = ?', [nbCancel, resa.trajet_id]);
    await conn.commit();

    try {
      getIO().to(`user_${resa.conducteur_id}`).emit('reservation_annulee', { reservation_id: id, trajet_id: resa.trajet_id });
    } catch (e) {}

    try {
      const [[t]] = await pool.execute('SELECT places_disponibles FROM trajets WHERE id = ?', [resa.trajet_id]);
      getIO().emit('update_places', { trajet_id: resa.trajet_id, places_disponibles: t.places_disponibles });
    } catch (e) {}

    res.json({ message: 'Réservation annulée.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getQRCode(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM reservations WHERE id = ? AND passager_id = ?',
      [id, req.user.id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Réservation introuvable.' });

    const qrData = {
      reservation_id: rows[0].id,
      trajet_id: rows[0].trajet_id,
      passager_id: rows[0].passager_id
    };
    const qrBase64 = await generateQRCode(qrData);
    res.json({ qr_code: qrBase64 });
  } catch (err) {
    next(err);
  }
}

async function validerQR(req, res, next) {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      `SELECT r.*, t.conducteur_id FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       WHERE r.id = ?`,
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Réservation introuvable.' });
    const resa = rows[0];

    if (resa.conducteur_id !== req.user.id) {
      return res.status(403).json({ message: 'Non autorisé.' });
    }

    if (resa.qr_valide) {
      return res.status(400).json({ message: 'QR Code déjà validé.' });
    }

    await pool.execute('UPDATE reservations SET qr_valide = TRUE WHERE id = ?', [id]);
    res.json({ message: 'QR Code validé. Passager confirmé.' });
  } catch (err) {
    next(err);
  }
}

async function partagerReservation(req, res, next) {
  try {
    const { id } = req.params;
    const { email_proche, nom_proche } = req.body;

    const [rows] = await pool.execute(
      `SELECT r.*, t.date_depart, t.heure_depart,
       gd.nom as depart, ga.nom as arrivee,
       u.nom as conducteur_nom, u.prenom as conducteur_prenom,
       u.telephone as conducteur_tel,
       c.marque_voiture, c.couleur_voiture, c.numero_plaque
       FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       JOIN users u ON t.conducteur_id = u.id
       LEFT JOIN conducteurs c ON c.user_id = u.id
       WHERE r.id = ? AND r.passager_id = ?`,
      [id, req.user.id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Réservation introuvable.' });

    const resa = rows[0];
    const token = require('crypto').randomUUID();

    await pool.execute(
      'INSERT INTO partage_trajet (reservation_id, token_unique, email_proche, nom_proche) VALUES (?, ?, ?, ?)',
      [id, token, email_proche || null, nom_proche || null]
    );

    if (email_proche) {
      try {
        const conducteurInfo = {
          nom: resa.conducteur_nom, prenom: resa.conducteur_prenom,
          marque: resa.marque_voiture, couleur: resa.couleur_voiture, plaque: resa.numero_plaque
        };
        const trajetInfo = {
          depart: resa.depart, arrivee: resa.arrivee,
          date: new Date(resa.date_depart).toLocaleDateString('fr-TN'),
          heure: resa.heure_depart.substring(0, 5)
        };
        await sendPartageTrajetEmail(email_proche, nom_proche || 'Cher proche', resa, conducteurInfo, trajetInfo, token);
      } catch (emailErr) {
        console.error('Erreur email partage:', emailErr.message);
      }
    }

    res.json({
      message: 'Trajet partagé.',
      token,
      lien: `${process.env.FRONTEND_URL}/partage/${token}`
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getReservations, createReservation, cancelReservation,
  accepterReservation, refuserReservation,
  getPassagersDuTrajet, getMesTrajetsAvecPassagers,
  getQRCode, validerQR, partagerReservation
};
