const pool = require('../config/database');
const { getIO } = require('../config/socket');
const { ajouterPoints } = require('../services/fideliteService');
const constants = require('../utils/constants');

async function createEvaluation(req, res, next) {
  const conn = await pool.getConnection();
  try {
    console.log('creerEvaluation body:', req.body);
    const { evalue_id, reservation_id, note, commentaire, type } = req.body;

    // Récupérer trajet_id depuis la réservation
    const [resa] = await pool.execute(
      'SELECT trajet_id FROM reservations WHERE id = ?',
      [reservation_id]
    );
    const trajet_id = resa[0]?.trajet_id;

    if (!trajet_id || !evalue_id || !note || !type) {
      console.log('Champs manquants:', { trajet_id, evalue_id, note });
      return res.status(400).json({ message: 'Champs obligatoires manquants.' });
    }

    if (note < 1 || note > 5) {
      return res.status(400).json({ message: 'La note doit être entre 1 et 5.' });
    }

    // Vérifier que le trajet est terminé
    const [trajetRows] = await conn.execute('SELECT statut FROM trajets WHERE id = ?', [trajet_id]);
    if (trajetRows.length === 0) return res.status(404).json({ message: 'Trajet introuvable.' });
    if (trajetRows[0].statut !== 'terminé') {
      return res.status(400).json({ message: 'Vous ne pouvez évaluer qu\'un trajet terminé.' });
    }

    // Vérifier que l'évaluateur a participé au trajet
    if (type === 'conducteur') {
      const [r] = await conn.execute(
        'SELECT id FROM reservations WHERE trajet_id = ? AND passager_id = ? AND statut = "terminé"',
        [trajet_id, req.user.id]
      );
      if (r.length === 0) return res.status(403).json({ message: 'Vous n\'avez pas participé à ce trajet.' });
    } else {
      const [t] = await conn.execute(
        'SELECT id FROM trajets WHERE id = ? AND conducteur_id = ?',
        [trajet_id, req.user.id]
      );
      if (t.length === 0) return res.status(403).json({ message: 'Vous n\'êtes pas le conducteur de ce trajet.' });
    }

    await conn.beginTransaction();

    await conn.execute(
      'INSERT INTO evaluations (trajet_id, evaluateur_id, evalue_id, note, commentaire, type) VALUES (?, ?, ?, ?, ?, ?)',
      [trajet_id, req.user.id, evalue_id, note, commentaire || null, type]
    );

    // Recalculer la note moyenne si évaluation conducteur
    if (type === 'conducteur') {
      const [avgRows] = await conn.execute(
        'SELECT AVG(note) as avg_note, COUNT(*) as total FROM evaluations WHERE evalue_id = ? AND type = "conducteur"',
        [evalue_id]
      );
      const avgNote = parseFloat(avgRows[0].avg_note).toFixed(2);

      await conn.execute(
        'UPDATE conducteurs SET note_moyenne = ? WHERE user_id = ?',
        [avgNote, evalue_id]
      );

      // Suspendre automatiquement si note < 3
      if (parseFloat(avgNote) < constants.NOTE_SUSPENSION && avgRows[0].total >= 5) {
        await conn.execute(
          'UPDATE users SET statut = "suspendu" WHERE id = ?',
          [evalue_id]
        );
      }
    }

    // Bonus fidélité si 5 étoiles
    if (note === 5 || note === '5') {
      try {
        await ajouterPoints(req.user.id, constants.POINTS.BONUS_5_ETOILES, 'bonus_5_etoiles', 'Bonus évaluation 5 étoiles donnée');
      } catch (e) {}
    }

    await conn.commit();

    // Notification Socket.io temps réel
    try {
      getIO().to(`user_${evalue_id}`).emit('nouvelle_evaluation', {
        note,
        commentaire,
        evaluateur_id: req.user.id
      });
    } catch (e) {}

    // Notification BDD
    await pool.execute(
      'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
      [evalue_id, 'Nouvelle évaluation', `Vous avez reçu une note de ${note}/5`, 'evaluation']
    );

    res.status(201).json({ message: 'Évaluation enregistrée.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Vous avez déjà évalué ce trajet.' });
    }
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getEvaluationsConducteur(req, res, next) {
  try {
    const { id } = req.params;
    const [evaluations] = await pool.execute(
      `SELECT e.note, e.commentaire, e.created_at, e.type,
       u.nom as evaluateur_nom, u.prenom as evaluateur_prenom, u.photo_profil as evaluateur_photo
       FROM evaluations e
       JOIN users u ON e.evaluateur_id = u.id
       WHERE e.evalue_id = ? AND e.type = 'conducteur'
       ORDER BY e.created_at DESC`,
      [id]
    );

    const [stats] = await pool.execute(
      `SELECT AVG(note) as note_moyenne, COUNT(*) as total,
       SUM(CASE WHEN note = 5 THEN 1 ELSE 0 END) as cinq_etoiles,
       SUM(CASE WHEN note = 4 THEN 1 ELSE 0 END) as quatre_etoiles,
       SUM(CASE WHEN note = 3 THEN 1 ELSE 0 END) as trois_etoiles,
       SUM(CASE WHEN note = 2 THEN 1 ELSE 0 END) as deux_etoiles,
       SUM(CASE WHEN note = 1 THEN 1 ELSE 0 END) as une_etoile
       FROM evaluations WHERE evalue_id = ? AND type = 'conducteur'`,
      [id]
    );

    res.json({ evaluations, stats: stats[0] });
  } catch (err) {
    next(err);
  }
}

async function getPendingEvaluations(req, res, next) {
  try {
    // Trajets terminés où l'utilisateur n'a pas encore évalué
    const [trajets] = await pool.execute(
      `SELECT t.id, t.date_depart, t.heure_depart,
       gd.nom as gouvernorat_depart, ga.nom as gouvernorat_arrivee,
       r.id as reservation_id, r.statut as reservation_statut,
       CASE WHEN t.conducteur_id = ? THEN 'passager' ELSE 'conducteur' END as type_evaluation,
       CASE WHEN t.conducteur_id = ? THEN r.passager_id ELSE t.conducteur_id END as evalue_id,
       CASE WHEN t.conducteur_id = ? THEN CONCAT(up.prenom, ' ', up.nom) ELSE CONCAT(uc.prenom, ' ', uc.nom) END as evalue_nom,
       CASE WHEN t.conducteur_id = ? THEN up.photo_profil ELSE uc.photo_profil END as evalue_photo
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       LEFT JOIN reservations r ON r.trajet_id = t.id AND r.passager_id = ?
       JOIN users uc ON t.conducteur_id = uc.id
       LEFT JOIN users up ON r.passager_id = up.id
       WHERE t.statut = 'terminé'
         AND (t.conducteur_id = ? OR r.passager_id = ?)
         AND NOT EXISTS (
           SELECT 1 FROM evaluations e
           WHERE e.trajet_id = t.id AND e.evaluateur_id = ?
         )
       ORDER BY t.date_depart DESC`,
      Array(8).fill(req.user.id)
    );
    res.json(trajets);
  } catch (err) {
    next(err);
  }
}

async function getMesEvaluations(req, res, next) {
  console.log('[getMesEvaluations] appelé par:', req.user?.id);
  try {
    const userId = req.user.id;
    console.log('[getMesEvaluations] userId (evalue_id cherché):', userId);

    const [evaluations] = await pool.execute(
      `SELECT e.id, e.note, e.commentaire, e.created_at, e.evalue_id,
       u.nom as evaluateur_nom, u.prenom as evaluateur_prenom, u.photo_profil as evaluateur_photo
       FROM evaluations e
       JOIN users u ON e.evaluateur_id = u.id
       WHERE e.evalue_id = ? AND e.type = 'conducteur'
       ORDER BY e.created_at DESC`,
      [userId]
    );
    console.log('[getMesEvaluations] evaluations trouvées:', evaluations.length, evaluations.map(e => ({ id: e.id, evalue_id: e.evalue_id, note: e.note })));

    const [noteRow] = await pool.execute(
      'SELECT note_moyenne FROM conducteurs WHERE user_id = ?',
      [userId]
    );

    const [trajetRow] = await pool.execute(
      `SELECT COUNT(*) as total_trajets FROM trajets WHERE conducteur_id = ? AND statut = 'terminé'`,
      [userId]
    );

    const [passagerRow] = await pool.execute(
      `SELECT COUNT(*) as total_passagers FROM reservations r
       JOIN trajets t ON r.trajet_id = t.id
       WHERE t.conducteur_id = ? AND r.statut = 'terminé'`,
      [userId]
    );

    const [avertRow] = await pool.execute(
      `SELECT COUNT(*) as total_avertissements FROM notifications WHERE user_id = ? AND type = 'warning'`,
      [userId]
    );

    res.json({
      evaluations,
      stats: {
        note_moyenne: noteRow[0]?.note_moyenne || null,
        total_trajets: trajetRow[0]?.total_trajets || 0,
        total_passagers: passagerRow[0]?.total_passagers || 0,
        total_avertissements: avertRow[0]?.total_avertissements || 0,
      }
    });
  } catch (err) {
    console.error('[getMesEvaluations] ERREUR:', err.message, err.stack);
    next(err);
  }
}

module.exports = { createEvaluation, getEvaluationsConducteur, getPendingEvaluations, getMesEvaluations };
