// Admin - Trajets, suivi et réservations
const pool = require('../../config/database');

async function getTrajets(req, res, next) {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [trajets] = await pool.execute(
      `SELECT t.*, gd.nom as depart, ga.nom as arrivee,
       u.nom as conducteur_nom, u.prenom as conducteur_prenom
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       JOIN users u ON t.conducteur_id = u.id
       ORDER BY t.created_at DESC LIMIT ? OFFSET ?`,
      [parseInt(limit), parseInt(offset)]
    );

    const [[{ total }]] = await pool.execute('SELECT COUNT(*) as total FROM trajets');
    res.json({ trajets, total });
  } catch (err) {
    next(err);
  }
}

async function getTrackingTrajets(req, res, next) {
  try {
    const [trajets] = await pool.execute(
      `SELECT t.id, t.statut, t.latitude_actuelle, t.longitude_actuelle,
       t.demarre_a, t.heure_depart,
       gd.nom as gouvernorat_depart, gd.latitude as lat_depart, gd.longitude as lng_depart,
       ga.nom as gouvernorat_arrivee, ga.latitude as lat_arrivee, ga.longitude as lng_arrivee,
       u.id as conducteur_id, u.prenom as conducteur_prenom, u.nom as conducteur_nom,
       u.photo_profil as conducteur_photo, u.telephone as conducteur_tel,
       (SELECT COUNT(*) FROM reservations r WHERE r.trajet_id = t.id AND r.statut = 'confirmé') as nb_passagers
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       JOIN users u ON t.conducteur_id = u.id
       WHERE t.statut = 'en_cours'
       ORDER BY t.demarre_a DESC`
    );

    if (trajets.length === 0) return res.json([]);

    // Récupérer les passagers confirmés pour tous les trajets en une seule requête
    const trajetIds = trajets.map(t => t.id);
    const placeholders = trajetIds.map(() => '?').join(',');
    const [passagers] = await pool.execute(
      `SELECT r.trajet_id, u.id, u.nom, u.prenom, u.telephone, u.photo_profil
       FROM reservations r
       JOIN users u ON u.id = r.passager_id
       WHERE r.trajet_id IN (${placeholders}) AND r.statut = 'confirmé'`,
      trajetIds
    );

    const passagersMap = {};
    for (const p of passagers) {
      if (!passagersMap[p.trajet_id]) passagersMap[p.trajet_id] = [];
      passagersMap[p.trajet_id].push({
        id: p.id, nom: p.nom, prenom: p.prenom,
        telephone: p.telephone, photo_profil: p.photo_profil
      });
    }

    const result = trajets.map(t => ({ ...t, passagers: passagersMap[t.id] || [] }));
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// GET toutes les réservations (admin)
async function getAdminReservations(req, res, next) {
  try {
    const { page = 1, limit = 20, statut, date, gouvernorat_id } = req.query;
    const offset = (page - 1) * limit;

    let where = '1=1';
    const params = [];

    if (statut && statut !== 'tous') { where += ' AND r.statut = ?'; params.push(statut); }
    if (date) { where += ' AND t.date_depart = ?'; params.push(date); }
    if (gouvernorat_id) {
      where += ' AND (t.gouvernorat_depart_id = ? OR t.gouvernorat_arrivee_id = ?)';
      params.push(gouvernorat_id, gouvernorat_id);
    }

    const [reservations] = await pool.execute(
      `SELECT r.id, r.statut, r.date_reservation, r.qr_valide,
       t.date_depart, t.heure_depart, t.prix,
       gd.nom as depart, ga.nom as arrivee,
       p.nom as passager_nom, p.prenom as passager_prenom, p.photo_profil as passager_photo, p.id as passager_id,
       cu.nom as conducteur_nom, cu.prenom as conducteur_prenom, cu.photo_profil as conducteur_photo, cu.id as conducteur_id
       FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       JOIN users p ON r.passager_id = p.id
       JOIN users cu ON t.conducteur_id = cu.id
       WHERE ${where}
       ORDER BY r.date_reservation DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [[{ total }]] = await pool.execute(
      `SELECT COUNT(*) as total FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       WHERE ${where}`,
      params
    );

    // Stats
    const [[stats_today]] = await pool.execute(
      "SELECT COUNT(*) as total FROM reservations WHERE statut = 'confirmé' AND DATE(date_reservation) = CURDATE()"
    );
    const [[stats_mois_annule]] = await pool.execute(
      "SELECT COUNT(*) as total FROM reservations WHERE statut = 'annulé' AND MONTH(date_reservation) = MONTH(NOW())"
    );
    const [[stats_all]] = await pool.execute('SELECT COUNT(*) as total FROM reservations');
    const [[stats_confirme]] = await pool.execute("SELECT COUNT(*) as total FROM reservations WHERE statut = 'confirmé'");

    res.json({
      reservations, total, page: parseInt(page), limit: parseInt(limit),
      stats: {
        total: stats_all.total,
        confirmees_aujourd_hui: stats_today.total,
        annulees_ce_mois: stats_mois_annule.total,
        taux_confirmation: stats_all.total > 0
          ? Math.round((stats_confirme.total / stats_all.total) * 100) : 0
      }
    });
  } catch (err) {
    next(err);
  }
}

// Annuler une réservation (admin)
async function adminAnnulerReservation(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const [rows] = await conn.execute('SELECT * FROM reservations WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Réservation introuvable.' });

    await conn.beginTransaction();
    await conn.execute('UPDATE reservations SET statut = "annulé" WHERE id = ?', [id]);
    if (['en_attente', 'confirmé'].includes(rows[0].statut)) {
      await conn.execute('UPDATE trajets SET places_disponibles = places_disponibles + 1 WHERE id = ?', [rows[0].trajet_id]);
    }
    await conn.commit();
    res.json({ message: 'Réservation annulée par l\'admin.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

module.exports = {
  getTrajets,
  getTrackingTrajets,
  getAdminReservations,
  adminAnnulerReservation
};
