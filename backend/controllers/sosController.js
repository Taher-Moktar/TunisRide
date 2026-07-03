const pool = require('../config/database');
const { getIO } = require('../config/socket');
const { sendSOSEmailAdmin } = require('../services/emailService');
const { sendSOSSMSProche } = require('../services/smsService');

async function createSOS(req, res, next) {
  try {
    const { trajet_id, latitude, longitude, message } = req.body;

    const [result] = await pool.execute(
      'INSERT INTO sos_alerts (user_id, trajet_id, latitude, longitude, message) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, trajet_id || null, latitude || null, longitude || null, message || null]
    );

    // Infos utilisateur + proche de confiance
    const [userRows] = await pool.execute(
      'SELECT nom, prenom, telephone, email, telephone_proche, nom_proche FROM users WHERE id = ?',
      [req.user.id]
    );
    const user = userRows[0];

    // Infos conducteur + plaque depuis le trajet
    let conducteurInfo = null;
    let trajetInfo = null;
    let passagersBord = [];
    if (trajet_id) {
      const [trajetRows] = await pool.execute(
        `SELECT gd.nom as depart, ga.nom as arrivee, t.date_depart, t.heure_depart,
         uc.prenom as conducteur_prenom, uc.nom as conducteur_nom,
         uc.telephone as conducteur_telephone, uc.photo_profil as conducteur_photo,
         c.marque_voiture, c.couleur_voiture, c.numero_plaque
         FROM trajets t
         JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
         JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
         JOIN users uc ON t.conducteur_id = uc.id
         LEFT JOIN conducteurs c ON c.user_id = uc.id
         WHERE t.id = ?`,
        [trajet_id]
      );
      if (trajetRows[0]) {
        const r = trajetRows[0];
        trajetInfo = { depart: r.depart, arrivee: r.arrivee, date: r.date_depart, heure: r.heure_depart };
        conducteurInfo = {
          prenom: r.conducteur_prenom,
          nom: r.conducteur_nom,
          telephone: r.conducteur_telephone,
          photo_profil: r.conducteur_photo,
          marque_voiture: r.marque_voiture,
          couleur_voiture: r.couleur_voiture,
          numero_plaque: r.numero_plaque
        };
      }
      // Passagers confirmés à bord
      const [passRows] = await pool.execute(
        `SELECT u.nom, u.prenom, u.telephone, u.photo_profil
         FROM reservations r
         JOIN users u ON u.id = r.passager_id
         WHERE r.trajet_id = ? AND r.statut = 'confirmé'`,
        [trajet_id]
      );
      passagersBord = passRows;
    }

    const position = latitude && longitude ? { lat: latitude, lng: longitude } : null;

    // Email urgent à l'admin
    try {
      await sendSOSEmailAdmin(user, position, trajetInfo, message, conducteurInfo);
    } catch (emailErr) {
      console.error('Erreur email SOS:', emailErr.message);
    }

    // SMS au proche de confiance
    if (user.telephone_proche) {
      try {
        await sendSOSSMSProche(user.telephone_proche, user.nom_proche || 'Proche', user, conducteurInfo, position);
        console.log(`[SOS] SMS envoyé au proche: +216${user.telephone_proche}`);
      } catch (smsErr) {
        console.warn('[SOS] SMS proche non envoyé:', smsErr.message);
      }
    }

    // Notification Socket.io admin (temps réel)
    try {
      getIO().emit('sos_alert', {
        id: result.insertId,
        statut: 'actif',
        created_at: new Date().toISOString(),
        // Utilisateur
        nom: user.nom,
        prenom: user.prenom,
        telephone: user.telephone,
        email: user.email,
        // Position
        latitude,
        longitude,
        // Trajet
        trajet_id,
        trajet_depart: trajetInfo?.depart || null,
        trajet_arrivee: trajetInfo?.arrivee || null,
        // Conducteur
        conducteur_nom: conducteurInfo?.nom || null,
        conducteur_prenom: conducteurInfo?.prenom || null,
        conducteur_telephone: conducteurInfo?.telephone || null,
        conducteur_photo: conducteurInfo?.photo_profil || null,
        numero_plaque: conducteurInfo?.numero_plaque || null,
        marque_voiture: conducteurInfo?.marque_voiture || null,
        couleur_voiture: conducteurInfo?.couleur_voiture || null,
        // Passagers à bord
        passagers_bord: passagersBord,
        // Message
        message: message || null
      });
    } catch (e) {}

    res.status(201).json({ message: 'Alerte SOS envoyée. L\'administration a été notifiée immédiatement.' });
  } catch (err) {
    next(err);
  }
}

async function getHistoriqueSOS(req, res, next) {
  try {
    const [alerts] = await pool.execute(
      `SELECT s.*,
       gd.nom as trajet_depart, ga.nom as trajet_arrivee
       FROM sos_alerts s
       LEFT JOIN trajets t ON s.trajet_id = t.id
       LEFT JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       LEFT JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    res.json(alerts);
  } catch (err) {
    next(err);
  }
}

// Retourne le trajet_id actif de l'utilisateur (passager ou conducteur)
async function getTrajetActif(req, res, next) {
  try {
    const userId = req.user.id;
    const role   = req.user.role;
    let trajet_id = null;

    // Conducteur : trajet en cours qu'il conduit
    if (role === 'conducteur' || role === 'les_deux') {
      const [rows] = await pool.execute(
        "SELECT id FROM trajets WHERE conducteur_id = ? AND statut = 'en_cours' LIMIT 1",
        [userId]
      );
      if (rows.length) trajet_id = rows[0].id;
    }

    // Passager : réservation confirmée sur un trajet en cours
    if (!trajet_id && (role === 'passager' || role === 'les_deux')) {
      const [rows] = await pool.execute(
        `SELECT r.trajet_id FROM reservations r
         JOIN trajets t ON r.trajet_id = t.id
         WHERE r.passager_id = ? AND r.statut = 'confirmé' AND t.statut = 'en_cours'
         LIMIT 1`,
        [userId]
      );
      if (rows.length) trajet_id = rows[0].trajet_id;
    }

    res.json({ trajet_id });
  } catch (err) {
    next(err);
  }
}

module.exports = { createSOS, getHistoriqueSOS, getTrajetActif };
