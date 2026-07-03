const pool = require('../config/database');
const { POINTS, calculerNiveauFidelite } = require('../utils/helpers');
const constants = require('../utils/constants');

async function ajouterPoints(userId, points, action, description) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Ajouter les points
    await conn.execute(
      'UPDATE users SET points_fidelite = points_fidelite + ? WHERE id = ?',
      [points, userId]
    );

    // Récupérer le nouveau total
    const [rows] = await conn.execute(
      'SELECT points_fidelite FROM users WHERE id = ?',
      [userId]
    );
    const totalPoints = rows[0].points_fidelite;

    // Calculer le niveau
    let niveau = 'bronze';
    if (totalPoints >= constants.NIVEAU_FIDELITE.OR.min) niveau = 'or';
    else if (totalPoints >= constants.NIVEAU_FIDELITE.ARGENT.min) niveau = 'argent';

    // Mettre à jour le niveau
    await conn.execute(
      'UPDATE users SET niveau_fidelite = ? WHERE id = ?',
      [niveau, userId]
    );

    // Enregistrer dans l'historique
    await conn.execute(
      'INSERT INTO points_historique (user_id, points, action, description) VALUES (?, ?, ?, ?)',
      [userId, points, action, description]
    );

    await conn.commit();
    return { totalPoints, niveau };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { ajouterPoints };
