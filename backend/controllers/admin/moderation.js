// Admin - Signalements et alertes SOS
const pool = require('../../config/database');
const { getIO } = require('../../config/socket');
const {
  sendAvertissementConducteurEmail,
  sendSuspensionConducteurEmail,
  sendBlocageConducteurEmail
} = require('../../services/emailService');

async function getAdminSignalements(req, res, next) {
  try {
    const [signalements] = await pool.execute(
      `SELECT s.*,
       ur.nom as reporter_nom, ur.prenom as reporter_prenom,
       up.nom as reported_nom, up.prenom as reported_prenom,
       up.statut as reported_statut, up.telephone as reported_telephone,
       up.email as reported_email, up.nombre_signalements,
       gd.nom as trajet_depart, ga.nom as trajet_arrivee
       FROM signalements s
       JOIN users ur ON s.reporter_id = ur.id
       JOIN users up ON s.reported_id = up.id
       LEFT JOIN trajets t ON s.trajet_id = t.id
       LEFT JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       LEFT JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       ORDER BY (s.statut = 'en_attente') DESC, s.created_at DESC`
    );
    res.json(signalements);
  } catch (err) {
    next(err);
  }
}

async function traiterSignalement(req, res, next) {
  try {
    const { id } = req.params;
    await pool.execute('UPDATE signalements SET statut = "traité" WHERE id = ?', [id]);
    res.json({ message: 'Signalement traité.' });
  } catch (err) {
    next(err);
  }
}

async function actionSignalement(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { action, note_admin, duree_jours } = req.body;

    console.log(`[actionSignalement] id=${id} action=${action} duree_jours=${duree_jours}`);

    if (!action) return res.status(400).json({ message: 'action requise.' });
    if (!note_admin?.trim()) return res.status(400).json({ message: 'La note admin est obligatoire.' });

    const [rows] = await conn.execute(
      `SELECT s.*, up.email as reported_email, up.prenom as reported_prenom, up.nom as reported_nom
       FROM signalements s JOIN users up ON s.reported_id = up.id WHERE s.id = ?`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Signalement introuvable.' });
    const sig = rows[0];

    const statutMap = { avertir: 'averti', suspendre: 'suspendu', bloquer: 'bloqué', classer: 'classé' };
    const newStatut = statutMap[action];
    if (!newStatut) return res.status(400).json({ message: 'Action invalide.' });

    await conn.beginTransaction();

    await conn.execute(
      'UPDATE signalements SET statut = ?, note_admin = ? WHERE id = ?',
      [newStatut, note_admin.trim(), id]
    );

    if (action === 'avertir') {
      const adminId = '00000000-0000-0000-0000-000000000001';
      const raison = note_admin.trim();

      // Notification in-app pour le conducteur
      await conn.execute(
        `INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)`,
        [
          sig.reported_id,
          'Avertissement officiel',
          `Vous avez reçu un avertissement de TunisRide Admin : ${raison}`,
          'warning'
        ]
      );

      // Trouver ou créer la conversation admin <-> conducteur
      const u1 = adminId < sig.reported_id ? adminId : sig.reported_id;
      const u2 = adminId < sig.reported_id ? sig.reported_id : adminId;
      const [convRows] = await conn.execute(
        'SELECT id FROM conversations WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?) LIMIT 1',
        [u1, u2, u2, u1]
      );
      let conversationId;
      if (convRows.length > 0) {
        conversationId = convRows[0].id;
      } else {
        const [convResult] = await conn.execute(
          'INSERT INTO conversations (trajet_id, user1_id, user2_id) VALUES (NULL, ?, ?)',
          [u1, u2]
        );
        conversationId = convResult.insertId;
      }

      // Message automatique dans la conversation
      await conn.execute(
        'INSERT INTO messages (conversation_id, sender_id, receiver_id, contenu, lu) VALUES (?, ?, ?, ?, FALSE)',
        [conversationId, adminId, sig.reported_id, `⚠️ Avertissement officiel : ${raison}`]
      );
    } else if (action === 'suspendre') {
      const nbJours = parseInt(duree_jours, 10) || 7;
      await conn.execute(
        `UPDATE users SET statut = 'suspendu',
         suspension_fin = DATE_ADD(NOW(), INTERVAL ? DAY),
         suspension_raison = ?
         WHERE id = ?`,
        [nbJours, note_admin.trim(), sig.reported_id]
      );
    } else if (action === 'bloquer') {
      await conn.execute('UPDATE users SET statut = "bloqué" WHERE id = ?', [sig.reported_id]);

      // Copier dans la blacklist
      const [userRows] = await conn.execute(
        `SELECT u.numero_cin, u.telephone, u.nom, u.prenom, c.numero_permis
         FROM users u LEFT JOIN conducteurs c ON c.user_id = u.id
         WHERE u.id = ?`,
        [sig.reported_id]
      );
      if (userRows.length > 0) {
        const u = userRows[0];
        await conn.execute(
          `INSERT INTO blacklist (user_id, numero_cin, numero_permis, telephone, nom, prenom, raison, bloque_par)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [sig.reported_id, u.numero_cin || null, u.numero_permis || null,
           u.telephone || null, u.nom || null, u.prenom || null,
           note_admin.trim(), req.user.id]
        );
      }
    }

    await conn.commit();

    try {
      if (action === 'avertir') {
        await sendAvertissementConducteurEmail(sig.reported_email, sig.reported_prenom, sig.raison);
      } else if (action === 'suspendre') {
        await sendSuspensionConducteurEmail(sig.reported_email, sig.reported_prenom);
      } else if (action === 'bloquer') {
        await sendBlocageConducteurEmail(sig.reported_email, sig.reported_prenom);
      }
    } catch (emailErr) {
      console.warn('[Admin] Email action signalement non envoyé:', emailErr.message);
    }

    try {
      getIO().emit('signalement_traite', { id: parseInt(id), action, statut: newStatut });
      if (action === 'avertir') {
        getIO().to(sig.reported_id).emit('new_notification', {
          titre: 'Avertissement officiel',
          message: `Vous avez reçu un avertissement de TunisRide Admin : ${note_admin.trim()}`,
          type: 'warning'
        });
      }
    } catch (e) {}

    res.json({ message: 'Action effectuée.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getAdminSOS(req, res, next) {
  try {
    const [alerts] = await pool.execute(
      `SELECT s.*, u.nom, u.prenom, u.telephone, u.email,
       gd.nom as trajet_depart, ga.nom as trajet_arrivee,
       uc.nom as conducteur_nom, uc.prenom as conducteur_prenom,
       uc.telephone as conducteur_telephone, uc.photo_profil as conducteur_photo,
       co.marque_voiture, co.couleur_voiture, co.numero_plaque
       FROM sos_alerts s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN trajets t ON s.trajet_id = t.id
       LEFT JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       LEFT JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       LEFT JOIN users uc ON t.conducteur_id = uc.id
       LEFT JOIN conducteurs co ON co.user_id = uc.id
       ORDER BY (s.statut = 'actif') DESC, (s.statut = 'en_cours') DESC, s.created_at DESC`
    );

    // Récupérer les passagers pour chaque alerte ayant un trajet
    const alertsAvecTrajet = alerts.filter(a => a.trajet_id);
    if (alertsAvecTrajet.length > 0) {
      const trajetIds = [...new Set(alertsAvecTrajet.map(a => a.trajet_id))];
      const placeholders = trajetIds.map(() => '?').join(',');
      const [passagers] = await pool.execute(
        `SELECT r.trajet_id, u.nom, u.prenom, u.telephone, u.photo_profil
         FROM reservations r
         JOIN users u ON u.id = r.passager_id
         WHERE r.trajet_id IN (${placeholders}) AND r.statut IN ('confirmé', 'terminé')`,
        trajetIds
      );
      const passagersMap = {};
      for (const p of passagers) {
        if (!passagersMap[p.trajet_id]) passagersMap[p.trajet_id] = [];
        passagersMap[p.trajet_id].push({
          nom: p.nom, prenom: p.prenom,
          telephone: p.telephone, photo_profil: p.photo_profil
        });
      }
      return res.json(alerts.map(a => ({
        ...a,
        passagers_bord: a.trajet_id ? (passagersMap[a.trajet_id] || []) : []
      })));
    }

    res.json(alerts.map(a => ({ ...a, passagers_bord: [] })));
  } catch (err) {
    next(err);
  }
}

async function resoudreSOS(req, res, next) {
  try {
    const { id } = req.params;
    await pool.execute('UPDATE sos_alerts SET statut = "résolu" WHERE id = ?', [id]);
    res.json({ message: 'Alerte SOS résolue.' });
  } catch (err) {
    next(err);
  }
}

async function updateSOSStatut(req, res, next) {
  try {
    const { id } = req.params;
    const { statut, note_admin } = req.body;

    if (!['en_cours', 'résolu'].includes(statut)) {
      return res.status(400).json({ message: 'Statut invalide.' });
    }

    await pool.execute(
      'UPDATE sos_alerts SET statut = ?, note_admin = ? WHERE id = ?',
      [statut, note_admin || null, id]
    );

    try {
      getIO().emit('sos_statut_update', { id: parseInt(id), statut });
    } catch (e) {}

    res.json({ message: `SOS mis à jour : ${statut}.` });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminSignalements,
  traiterSignalement,
  actionSignalement,
  getAdminSOS,
  resoudreSOS,
  updateSOSStatut
};
