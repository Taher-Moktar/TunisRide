// Admin - Tableau de bord et statistiques
const pool = require('../../config/database');

async function getDashboard(req, res, next) {
  try {
    console.log('[Admin] Dashboard appelé');
    console.log('[Admin] User role:', req.user?.role, '| id:', req.user?.id);

    const [[users]]               = await pool.execute("SELECT COUNT(*) as total FROM users WHERE role != 'admin'");
    const [[conducteurs]]         = await pool.execute("SELECT COUNT(*) as total FROM conducteurs WHERE statut_verification = 'vérifié'");
    const [[trajets]]             = await pool.execute('SELECT COUNT(*) as total FROM trajets');
    const [[reservations]]        = await pool.execute("SELECT COUNT(*) as total FROM reservations WHERE statut = 'confirmé'");
    const [[sos]]                 = await pool.execute("SELECT COUNT(*) as total FROM sos_alerts WHERE statut = 'actif'");
    const [[signalements]]        = await pool.execute("SELECT COUNT(*) as total FROM signalements WHERE statut = 'en_attente'");
    const [[conducteurs_pending]] = await pool.execute("SELECT COUNT(*) as total FROM conducteurs WHERE statut_verification = 'en_attente'");
    const [[trajets_aujourd_hui]] = await pool.execute('SELECT COUNT(*) as total FROM trajets WHERE DATE(created_at) = CURDATE()');
    const [[conversations_actives]] = await pool.execute(
      'SELECT COUNT(DISTINCT conversation_id) as total FROM messages WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)'
    );
    const [[messages_aujourd_hui]] = await pool.execute(
      'SELECT COUNT(*) as total FROM messages WHERE DATE(created_at) = CURDATE()'
    );
    const [[conversations_signalees]] = await pool.execute(
      "SELECT COUNT(*) as total FROM signalements WHERE trajet_id IS NOT NULL AND statut = 'en_attente'"
    );
    const [[sanctions_users]] = await pool.execute(
      "SELECT COUNT(*) as total FROM users WHERE statut IN ('suspendu','bloqué')"
    );
    const [[sanctions_bl]] = await pool.execute('SELECT COUNT(*) as total FROM blacklist');
    const [[messages_support]] = await pool.execute(
      "SELECT COUNT(*) as total FROM messages WHERE receiver_id = '00000000-0000-0000-0000-000000000001' AND lu = FALSE"
    );

    console.log('[Admin] Dashboard OK - users:', users.total, 'trajets:', trajets.total);

    res.json({
      users: users.total,
      conducteurs: conducteurs.total,
      trajets: trajets.total,
      reservations: reservations.total,
      sos_actifs: sos.total,
      signalements_pending: signalements.total,
      conducteurs_pending: conducteurs_pending.total,
      trajets_aujourd_hui: trajets_aujourd_hui.total,
      conversations_actives: conversations_actives.total,
      messages_aujourd_hui: messages_aujourd_hui.total,
      conversations_signalees: conversations_signalees.total,
      sanctions_total: sanctions_users.total + sanctions_bl.total,
      messages_non_lus: messages_support.total
    });
  } catch (err) {
    console.error('[Admin] Dashboard erreur:', err.message);
    next(err);
  }
}

async function getStatistiques(req, res, next) {
  try {
    // Inscriptions par mois (6 derniers mois)
    const [inscriptions] = await pool.execute(`
      SELECT DATE_FORMAT(created_at, '%Y-%m') as mois, COUNT(*) as total
      FROM users WHERE role != 'admin' AND created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY mois ORDER BY mois
    `);

    // Trajets par jour de la semaine
    const [trajetsSemaine] = await pool.execute(`
      SELECT DAYOFWEEK(date_depart) as jour, COUNT(*) as total
      FROM trajets WHERE date_depart >= DATE_SUB(NOW(), INTERVAL 1 MONTH)
      GROUP BY jour ORDER BY jour
    `);

    // Top 5 conducteurs
    const [topConducteurs] = await pool.execute(`
      SELECT u.nom, u.prenom, u.photo_profil, c.note_moyenne, c.nombre_trajets_effectues
      FROM conducteurs c JOIN users u ON c.user_id = u.id
      WHERE c.statut_verification = 'vérifié' AND c.nombre_trajets_effectues > 0
      ORDER BY c.note_moyenne DESC, c.nombre_trajets_effectues DESC LIMIT 5
    `);

    // Taux remplissage moyen
    const [[remplissage]] = await pool.execute(`
      SELECT AVG((places_total - places_disponibles) / places_total * 100) as taux
      FROM trajets WHERE statut = 'terminé'
    `);

    // Annulations par mois
    const [annulations] = await pool.execute(`
      SELECT DATE_FORMAT(created_at, '%Y-%m') as mois, COUNT(*) as total
      FROM reservations WHERE statut = 'annulé' AND created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY mois ORDER BY mois
    `);

    // Alertes SOS par semaine
    const [sosSemaine] = await pool.execute(`
      SELECT DATE_FORMAT(created_at, '%Y-%u') as semaine, COUNT(*) as total
      FROM sos_alerts WHERE created_at >= DATE_SUB(NOW(), INTERVAL 4 WEEK)
      GROUP BY semaine ORDER BY semaine
    `);

    res.json({
      inscriptions,
      trajetsSemaine,
      topConducteurs,
      taux_remplissage: remplissage?.taux ? parseFloat(remplissage.taux).toFixed(1) : 0,
      annulations,
      sosSemaine
    });
  } catch (err) {
    next(err);
  }
}

// GET stats publiques pour la home page
async function getPublicStats(req, res, next) {
  try {
    const [[users]] = await pool.execute("SELECT COUNT(*) as total FROM users WHERE statut = 'actif' AND role != 'admin'");
    const [[trajets]] = await pool.execute("SELECT COUNT(*) as total FROM trajets WHERE statut IN ('terminé','en_cours')");
    const [[reservations]] = await pool.execute("SELECT COUNT(*) as total FROM reservations WHERE statut = 'confirmé'");
    const [[note]] = await pool.execute("SELECT AVG(note_moyenne) as avg FROM conducteurs WHERE statut_verification = 'vérifié' AND note_moyenne > 0");
    const [[aujourd_hui]] = await pool.execute("SELECT COUNT(*) as total FROM trajets WHERE DATE(created_at) = CURDATE()");

    res.json({
      total_users: users.total,
      total_trajets: trajets.total,
      total_reservations: reservations.total,
      gouvernorats_couverts: 24,
      note_moyenne: note.avg ? parseFloat(note.avg).toFixed(1) : null,
      trajets_aujourd_hui: aujourd_hui.total
    });
  } catch (err) {
    next(err);
  }
}

async function getChatStats(req, res, next) {
  try {
    const [[conversations_actives]] = await pool.execute(
      'SELECT COUNT(DISTINCT trajet_id) as total FROM messages WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)'
    );
    const [[messages_aujourd_hui]] = await pool.execute(
      'SELECT COUNT(*) as total FROM messages WHERE DATE(created_at) = CURDATE()'
    );

    // Conversations signalées - sans contenu des messages
    const [signalements] = await pool.execute(`
      SELECT s.id, s.trajet_id, s.description, s.created_at, s.statut,
             ur.nom as reporter_nom, ur.prenom as reporter_prenom,
             ud.nom as reported_nom, ud.prenom as reported_prenom,
             gd.nom as ville_depart, ga.nom as ville_arrivee
      FROM signalements s
      JOIN users ur ON s.reporter_id = ur.id
      JOIN users ud ON s.reported_id = ud.id
      LEFT JOIN trajets t ON s.trajet_id = t.id
      LEFT JOIN gouvernorats gd ON gd.id = t.gouvernorat_depart_id
      LEFT JOIN gouvernorats ga ON ga.id = t.gouvernorat_arrivee_id
      WHERE s.trajet_id IS NOT NULL
      ORDER BY s.created_at DESC
      LIMIT 50
    `);

    res.json({
      conversations_actives: conversations_actives.total,
      messages_aujourd_hui: messages_aujourd_hui.total,
      signalements
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  getStatistiques,
  getPublicStats,
  getChatStats
};
