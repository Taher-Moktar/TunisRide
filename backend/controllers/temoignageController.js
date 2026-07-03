const pool = require('../config/database');
const { getIO } = require('../config/socket');

const ADMIN_ID = '00000000-0000-0000-0000-000000000001';

async function soumettreTemoignage(req, res, next) {
  try {
    const { commentaire, note } = req.body;
    if (!commentaire || commentaire.trim().length < 10) {
      return res.status(400).json({ message: 'Le commentaire doit faire au moins 10 caractères.' });
    }
    const n = parseInt(note) || 5;
    if (n < 1 || n > 5) {
      return res.status(400).json({ message: 'La note doit être entre 1 et 5.' });
    }
    await pool.execute(
      'INSERT INTO temoignages (user_id, commentaire, note) VALUES (?, ?, ?)',
      [req.user.id, commentaire.trim(), n]
    );

    await pool.execute(
      'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
      [ADMIN_ID, 'Nouveau témoignage', 'Un utilisateur a laissé un témoignage en attente de validation.', 'info']
    );

    try {
      getIO().to(`user_${ADMIN_ID}`).emit('new_temoignage', { message: 'Nouveau témoignage à valider' });
    } catch (e) {}

    res.status(201).json({ message: 'Témoignage soumis. En attente de validation.' });
  } catch (err) {
    next(err);
  }
}

async function getTemoignagesPublies(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT t.id, t.commentaire, t.note, t.created_at,
       u.nom, u.prenom, u.photo_profil
       FROM temoignages t
       JOIN users u ON t.user_id = u.id
       WHERE t.statut = 'publié'
       ORDER BY t.created_at DESC
       LIMIT 20`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function getTemoignagesAdmin(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT t.id, t.commentaire, t.note, t.statut, t.created_at,
       u.nom, u.prenom, u.photo_profil, u.email
       FROM temoignages t
       JOIN users u ON t.user_id = u.id
       ORDER BY FIELD(t.statut,'en_attente','publié','refusé'), t.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function publierTemoignage(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute(
      "UPDATE temoignages SET statut = 'publié' WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Témoignage introuvable.' });
    res.json({ message: 'Témoignage publié.' });
  } catch (err) {
    next(err);
  }
}

async function refuserTemoignage(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute(
      "UPDATE temoignages SET statut = 'refusé' WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Témoignage introuvable.' });
    res.json({ message: 'Témoignage refusé.' });
  } catch (err) {
    next(err);
  }
}

async function depublierTemoignage(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute(
      "UPDATE temoignages SET statut = 'en_attente' WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Témoignage introuvable.' });
    res.json({ message: 'Témoignage dépublié.' });
  } catch (err) {
    next(err);
  }
}

async function reconsidererTemoignage(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute(
      "UPDATE temoignages SET statut = 'en_attente' WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Témoignage introuvable.' });
    res.json({ message: 'Témoignage remis en attente.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  soumettreTemoignage,
  getTemoignagesPublies,
  getTemoignagesAdmin,
  publierTemoignage,
  refuserTemoignage,
  depublierTemoignage,
  reconsidererTemoignage
};
