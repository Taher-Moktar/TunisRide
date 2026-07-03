const pool = require('../config/database');
const { getIO } = require('../config/socket');
const constants = require('../utils/constants');

async function createSignalement(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { reported_id, trajet_id, raison, description } = req.body;

    if (!reported_id || !raison) {
      return res.status(400).json({ message: 'reported_id et raison requis.' });
    }

    if (reported_id === req.user.id) {
      return res.status(400).json({ message: 'Vous ne pouvez pas vous signaler vous-même.' });
    }

    // Vérifier doublon
    const [existing] = await conn.execute(
      'SELECT id FROM signalements WHERE reporter_id = ? AND reported_id = ? AND trajet_id = ?',
      [req.user.id, reported_id, trajet_id || null]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Vous avez déjà signalé cet utilisateur pour ce trajet.' });
    }

    await conn.beginTransaction();

    await conn.execute(
      'INSERT INTO signalements (reporter_id, reported_id, trajet_id, raison, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, reported_id, trajet_id || null, raison, description || null]
    );

    // Incrémenter nombre_signalements
    await conn.execute(
      'UPDATE users SET nombre_signalements = nombre_signalements + 1 WHERE id = ?',
      [reported_id]
    );

    // Vérifier seuil de suspension
    const [userRows] = await conn.execute(
      'SELECT nombre_signalements FROM users WHERE id = ?',
      [reported_id]
    );

    if (userRows[0].nombre_signalements >= constants.SIGNALEMENTS_SUSPENSION) {
      await conn.execute(
        'UPDATE users SET statut = "suspendu" WHERE id = ?',
        [reported_id]
      );
      // Notifier admin via Socket.io
      try {
        getIO().emit('user_suspendu', { user_id: reported_id, raison: 'Trop de signalements' });
      } catch (e) {}
    }

    await conn.commit();

    // Alerte admin
    try {
      getIO().emit('nouveau_signalement', { reporter_id: req.user.id, reported_id, raison });
    } catch (e) {}

    res.status(201).json({ message: 'Signalement enregistré.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getSignalements(req, res, next) {
  try {
    const [signalements] = await pool.execute(
      `SELECT s.*,
       ur.nom as reporter_nom, ur.prenom as reporter_prenom,
       up.nom as reported_nom, up.prenom as reported_prenom,
       gd.nom as trajet_depart, ga.nom as trajet_arrivee
       FROM signalements s
       JOIN users ur ON s.reporter_id = ur.id
       JOIN users up ON s.reported_id = up.id
       LEFT JOIN trajets t ON s.trajet_id = t.id
       LEFT JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       LEFT JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       WHERE s.reporter_id = ?
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    res.json(signalements);
  } catch (err) {
    next(err);
  }
}

async function getMesSignalements(req, res, next) {
  try {
    const [signalements] = await pool.execute(
      `SELECT s.id, s.raison, s.description, s.statut, s.created_at,
       ur.nom as reporter_nom, ur.prenom as reporter_prenom
       FROM signalements s
       JOIN users ur ON s.reporter_id = ur.id
       WHERE s.reported_id = ?
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    res.json(signalements);
  } catch (err) {
    next(err);
  }
}

module.exports = { createSignalement, getSignalements, getMesSignalements };
