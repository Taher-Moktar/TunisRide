const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { randomUUID: uuidv4 } = require('crypto');
const { sanitizeUser } = require('../utils/helpers');
const { validateImage } = require('../services/imageValidationService');
const { generateHistoriquePDF } = require('../services/pdfService');

async function getProfile(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT u.*, c.marque_voiture, c.modele_voiture, c.couleur_voiture,
       c.numero_plaque, c.note_moyenne, c.nombre_trajets_effectues,
       c.statut_verification, c.nombre_places_total, c.refus_raison
       FROM users u
       LEFT JOIN conducteurs c ON c.user_id = u.id
       WHERE u.id = ?`,
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' });
    res.json(sanitizeUser(rows[0]));
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { nom, prenom, telephone, date_naissance, theme, langue, telephone_proche, nom_proche } = req.body;
    await pool.execute(
      `UPDATE users SET nom = COALESCE(?, nom), prenom = COALESCE(?, prenom),
       telephone = COALESCE(?, telephone), date_naissance = COALESCE(?, date_naissance),
       theme = COALESCE(?, theme), langue = COALESCE(?, langue),
       telephone_proche = ?, nom_proche = ?, updated_at = NOW()
       WHERE id = ?`,
      [nom || null, prenom || null, telephone || null, date_naissance || null,
       theme || null, langue || null,
       telephone_proche || null, nom_proche || null,
       req.user.id]
    );
    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
    res.json(sanitizeUser(rows[0]));
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { ancien_mot_de_passe, nouveau_mot_de_passe } = req.body;

    if (!ancien_mot_de_passe || !nouveau_mot_de_passe) {
      return res.status(400).json({ message: 'Anciens et nouveau mot de passe requis.' });
    }
    if (nouveau_mot_de_passe.length < 8) {
      return res.status(400).json({ message: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
    }

    const [rows] = await pool.execute('SELECT mot_de_passe FROM users WHERE id = ?', [req.user.id]);
    const valid = await bcrypt.compare(ancien_mot_de_passe, rows[0].mot_de_passe);
    if (!valid) {
      return res.status(401).json({ message: 'Mot de passe actuel incorrect.' });
    }

    const hashed = await bcrypt.hash(nouveau_mot_de_passe, 12);
    await pool.execute('UPDATE users SET mot_de_passe = ? WHERE id = ?', [hashed, req.user.id]);

    res.json({ message: 'Mot de passe modifié avec succès.' });
  } catch (err) {
    next(err);
  }
}

async function uploadPhoto(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ message: 'Aucun fichier reçu.' });

    const validation = await validateImage(req.file.path);
    if (!validation.valid) {
      return res.status(400).json({ message: 'Image invalide: ' + validation.errors.join(' ') });
    }

    await pool.execute('UPDATE users SET photo_profil = ? WHERE id = ?', [req.file.filename, req.user.id]);
    res.json({ message: 'Photo mise à jour.', photo_profil: req.file.filename });
  } catch (err) {
    next(err);
  }
}

async function getHistorique(req, res, next) {
  try {
    const [reservations] = await pool.execute(
      `SELECT r.*, t.date_depart, t.heure_depart, t.prix,
       gd.nom as gouvernorat_depart, ga.nom as gouvernorat_arrivee,
       u.nom as conducteur_nom, u.prenom as conducteur_prenom
       FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       JOIN users u ON t.conducteur_id = u.id
       WHERE r.passager_id = ?
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.json(reservations);
  } catch (err) {
    next(err);
  }
}

async function getFidelite(req, res, next) {
  try {
    const [userRows] = await pool.execute(
      'SELECT points_fidelite, niveau_fidelite FROM users WHERE id = ?',
      [req.user.id]
    );
    const [historique] = await pool.execute(
      'SELECT * FROM points_historique WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json({ ...userRows[0], historique });
  } catch (err) {
    next(err);
  }
}

async function getPDFHistorique(req, res, next) {
  try {
    const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
    const user = userRows[0];

    const [reservations] = await pool.execute(
      `SELECT r.*, t.date_depart, t.heure_depart, t.prix,
       gd.nom as gouvernorat_depart, ga.nom as gouvernorat_arrivee
       FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       WHERE r.passager_id = ?
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );

    const [evaluations] = await pool.execute(
      `SELECT e.*, u.nom as evaluateur_nom, u.prenom as evaluateur_prenom
       FROM evaluations e
       JOIN users u ON e.evaluateur_id = u.id
       WHERE e.evalue_id = ?
       ORDER BY e.created_at DESC`,
      [req.user.id]
    );

    const pdfBuffer = await generateHistoriquePDF(user, [], reservations, evaluations);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="tunisride-historique-${user.prenom}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

async function devenirConducteur(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const {
      numero_permis, marque_voiture, modele_voiture,
      couleur_voiture, numero_plaque, annee_voiture, nombre_places_total,
      numero_cin
    } = req.body;

    // Vérifier si déjà conducteur
    const [existing] = await conn.execute(
      'SELECT id, statut_verification FROM conducteurs WHERE user_id = ?',
      [req.user.id]
    );
    const existingRecord = existing[0];
    if (existingRecord && existingRecord.statut_verification !== 'refusé') {
      return res.status(409).json({ message: 'Vous avez déjà soumis une demande conducteur.' });
    }

    // Valider photos
    if (req.files?.photo_permis?.[0]) {
      const validation = await validateImage(req.files.photo_permis[0].path);
      if (!validation.valid) {
        return res.status(400).json({ message: 'Photo permis invalide: ' + validation.errors.join(' ') });
      }
    }
    if (req.files?.photo_voiture?.[0]) {
      const validation = await validateImage(req.files.photo_voiture[0].path);
      if (!validation.valid) {
        return res.status(400).json({ message: 'Photo voiture invalide: ' + validation.errors.join(' ') });
      }
    }

    const photoPermis  = req.files?.photo_permis?.[0]?.filename   || null;
    const photoVoiture = req.files?.photo_voiture?.[0]?.filename  || null;
    const photoCin     = req.files?.photo_cin_recto?.[0]?.filename || null;
    const selfieCin    = req.files?.selfie_cin?.[0]?.filename     || null;

    await conn.beginTransaction();

    if (existingRecord) {
      await conn.execute(
        `UPDATE conducteurs SET
           numero_permis       = ?,
           photo_permis        = COALESCE(?, photo_permis),
           marque_voiture      = ?,
           modele_voiture      = ?,
           couleur_voiture     = ?,
           numero_plaque       = ?,
           photo_voiture       = COALESCE(?, photo_voiture),
           annee_voiture       = ?,
           nombre_places_total = ?,
           photo_cin_recto     = COALESCE(?, photo_cin_recto),
           selfie_cin          = COALESCE(?, selfie_cin),
           statut_verification = 'en_attente',
           refus_raison        = NULL
         WHERE user_id = ?`,
        [numero_permis || null, photoPermis,
         marque_voiture || null, modele_voiture || null,
         couleur_voiture || null, numero_plaque || null,
         photoVoiture, annee_voiture || null, nombre_places_total || 4,
         photoCin, selfieCin,
         req.user.id]
      );
    } else {
      await conn.execute(
        `INSERT INTO conducteurs
           (user_id, numero_permis, photo_permis, marque_voiture, modele_voiture,
            couleur_voiture, numero_plaque, photo_voiture, annee_voiture,
            nombre_places_total, photo_cin_recto, selfie_cin, statut_verification)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'en_attente')`,
        [req.user.id, numero_permis || null, photoPermis,
         marque_voiture || null, modele_voiture || null,
         couleur_voiture || null, numero_plaque || null,
         photoVoiture, annee_voiture || null, nombre_places_total || 4,
         photoCin, selfieCin]
      );
    }

    const [userRows] = await conn.execute('SELECT role FROM users WHERE id = ?', [req.user.id]);
    const currentRole = userRows[0].role;
    const newRole = currentRole === 'passager' ? 'conducteur' : currentRole;

    await conn.execute('UPDATE users SET role = ? WHERE id = ?', [newRole, req.user.id]);

    if (numero_cin) {
      await conn.execute('UPDATE users SET numero_cin = ? WHERE id = ?', [numero_cin, req.user.id]);
    }

    await conn.commit();
    res.json({ message: 'Demande conducteur soumise. En attente de validation.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getProfilPublic(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      `SELECT u.id, u.nom, u.prenom, u.photo_profil, u.telephone, u.role,
       u.points_fidelite, u.niveau_fidelite, u.created_at,
       c.marque_voiture, c.modele_voiture, c.couleur_voiture, c.numero_plaque,
       c.photo_voiture, c.note_moyenne, c.nombre_trajets_effectues, c.statut_verification
       FROM users u
       LEFT JOIN conducteurs c ON c.user_id = u.id
       WHERE u.id = ? AND u.statut = 'actif'`,
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Profil introuvable.' });

    // Évaluations reçues (conducteur) avec trajet associé
    const [evaluations] = await pool.execute(
      `SELECT e.note, e.commentaire, e.created_at, e.type,
       u.nom as evaluateur_nom, u.prenom as evaluateur_prenom,
       u.photo_profil as evaluateur_photo,
       gd.nom as depart, ga.nom as arrivee
       FROM evaluations e
       JOIN users u ON e.evaluateur_id = u.id
       LEFT JOIN trajets t ON e.trajet_id = t.id
       LEFT JOIN gouvernorats gd ON gd.id = t.gouvernorat_depart_id
       LEFT JOIN gouvernorats ga ON ga.id = t.gouvernorat_arrivee_id
       WHERE e.evalue_id = ? AND e.type = 'conducteur'
       ORDER BY e.created_at DESC`,
      [id]
    );

    // Signalements par type
    const [signalements] = await pool.execute(
      `SELECT raison, COUNT(*) as count
       FROM signalements WHERE reported_id = ?
       GROUP BY raison`,
      [id]
    );

    // Nombre de trajets annulés par le conducteur
    const [[annules]] = await pool.execute(
      `SELECT COUNT(*) as nb_annules FROM trajets
       WHERE conducteur_id = ? AND statut = 'annulé'`,
      [id]
    );

    // Trajets disponibles du conducteur
    const [trajets] = await pool.execute(
      `SELECT t.id, t.date_depart, t.heure_depart, t.prix, t.places_disponibles,
       gd.nom as gouvernorat_depart, ga.nom as gouvernorat_arrivee,
       ad.nom as arret_depart_nom, aa.nom as arret_arrivee_nom
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       LEFT JOIN arrets ad ON ad.id = t.arret_depart_id
       LEFT JOIN arrets aa ON aa.id = t.arret_arrivee_id
       WHERE t.conducteur_id = ? AND t.statut = 'planifié' AND t.places_disponibles > 0
         AND t.date_depart >= CURDATE()
       ORDER BY t.date_depart ASC, t.heure_depart ASC
       LIMIT 5`,
      [id]
    );

    const nb_signalements_total = signalements.reduce((s, r) => s + parseInt(r.count), 0);

    res.json({
      ...rows[0],
      evaluations,
      trajets_disponibles: trajets,
      signalements,
      nb_signalements_total,
      nb_annules: annules.nb_annules
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProfile, updateProfile, changePassword, uploadPhoto,
  getHistorique, getFidelite, getPDFHistorique, devenirConducteur, getProfilPublic
};
