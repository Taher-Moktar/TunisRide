const pool = require('../config/database');
const { getIO } = require('../config/socket');
const {
  sendAccountDeletedEmail,
  sendAvertissementConducteurEmail,
  sendSuspensionConducteurEmail,
  sendBlocageConducteurEmail
} = require('../services/emailService');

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

    console.log('[Admin] Dashboard OK — users:', users.total, 'trajets:', trajets.total);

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

async function getUsers(req, res, next) {
  try {
    const { page = 1, limit = 20, search, role, statut } = req.query;
    const offset = (page - 1) * limit;

    let query = `SELECT u.id, u.nom, u.prenom, u.email, u.telephone, u.role, u.statut,
      u.email_verifie, u.nombre_signalements, u.points_fidelite, u.niveau_fidelite, u.created_at,
      c.statut_verification, c.note_moyenne
      FROM users u LEFT JOIN conducteurs c ON c.user_id = u.id
      WHERE u.role != 'admin'`;
    const params = [];

    if (search) {
      query += ' AND (u.nom LIKE ? OR u.prenom LIKE ? OR u.email LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (role) { query += ' AND u.role = ?'; params.push(role); }
    if (statut) { query += ' AND u.statut = ?'; params.push(statut); }

    query += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [users] = await pool.execute(query, params);
    const [[{ total }]] = await pool.execute('SELECT COUNT(*) as total FROM users WHERE role != "admin"');

    res.json({ users, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    next(err);
  }
}

async function bloquerUser(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const raison = req.body?.raison || 'Comportement inapproprié';
    console.log(`[bloquerUser] Tentative blocage user=${id} raison="${raison}"`);

    await conn.beginTransaction();

    await conn.execute(
      'UPDATE users SET statut = "bloqué", jwt_version = jwt_version + 1 WHERE id = ?',
      [id]
    );

    // Vérifier si déjà dans blacklist
    const [existing] = await conn.execute('SELECT id FROM blacklist WHERE user_id = ?', [id]);
    if (existing.length === 0) {
      const [userRows] = await conn.execute(
        `SELECT u.numero_cin, u.telephone, u.nom, u.prenom, c.numero_permis
         FROM users u LEFT JOIN conducteurs c ON c.user_id = u.id
         WHERE u.id = ?`,
        [id]
      );
      if (userRows.length > 0) {
        const u = userRows[0];
        await conn.execute(
          `INSERT INTO blacklist (user_id, numero_cin, numero_permis, telephone, nom, prenom, raison, bloque_par)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, u.numero_cin || null, u.numero_permis || null,
           u.telephone || null, u.nom || null, u.prenom || null,
           raison || null, req.user?.id || null]
        );
        console.log(`[bloquerUser] User ${id} ajouté à la blacklist.`);
      }
    } else {
      console.log(`[bloquerUser] User ${id} déjà dans blacklist — skipped insert.`);
    }

    await conn.commit();
    console.log(`[bloquerUser] User ${id} bloqué + blacklist OK`);
    res.json({ message: 'Utilisateur bloqué et déconnecté.' });
  } catch (err) {
    await conn.rollback();
    console.error(`[bloquerUser] ERREUR:`, err);
    next(err);
  } finally {
    conn.release();
  }
}

async function debloquerUser(req, res, next) {
  try {
    const { id } = req.params;
    await pool.execute(
      'UPDATE users SET statut = "actif", suspension_fin = NULL, suspension_raison = NULL WHERE id = ?',
      [id]
    );
    console.log(`[Admin] User ${id} débloqué → statut actif`);
    res.json({ message: 'Utilisateur débloqué.' });
  } catch (err) {
    next(err);
  }
}

async function suspendreUser(req, res, next) {
  try {
    const { id } = req.params;
    const { duree_jours, raison } = req.body;

    if (!duree_jours || duree_jours < 1) {
      return res.status(400).json({ message: 'duree_jours requis (min 1).' });
    }
    if (!raison?.trim()) {
      return res.status(400).json({ message: 'raison requise.' });
    }

    await pool.execute(
      `UPDATE users
       SET statut = 'suspendu',
           suspension_fin = DATE_ADD(NOW(), INTERVAL ? DAY),
           suspension_raison = ?
       WHERE id = ?`,
      [parseInt(duree_jours), raison.trim(), id]
    );

    console.log(`[Admin] User ${id} suspendu ${duree_jours}j — ${raison}`);
    res.json({ message: `Utilisateur suspendu pour ${duree_jours} jour(s).` });
  } catch (err) {
    next(err);
  }
}

async function annulerSuspension(req, res, next) {
  try {
    const { id } = req.params;
    await pool.execute(
      "UPDATE users SET statut = 'actif', suspension_fin = NULL, suspension_raison = NULL WHERE id = ?",
      [id]
    );
    console.log(`[Admin] Suspension levée pour user ${id}`);
    res.json({ message: 'Suspension annulée.' });
  } catch (err) {
    next(err);
  }
}

async function getConducteursSuspendus(req, res, next) {
  try {
    const [suspendus] = await pool.execute(
      `SELECT id, nom, prenom, email, telephone, photo_profil,
              statut, suspension_fin, suspension_raison, created_at
       FROM users
       WHERE statut = 'suspendu' AND suspension_fin > NOW()
       ORDER BY suspension_fin ASC`
    );
    const [bloques] = await pool.execute(
      `SELECT id, nom, prenom, email, telephone, photo_profil,
              statut, created_at
       FROM users
       WHERE statut = 'bloqué'
       ORDER BY updated_at DESC`
    );
    console.log(`[Admin] Suspendus: ${suspendus.length} | Bloqués: ${bloques.length}`);
    res.json({ suspendus, bloques });
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;

    // Récupérer infos avant suppression (pour email)
    const [rows] = await conn.execute("SELECT * FROM users WHERE id = ? AND role != 'admin'", [id]);
    if (!rows.length) {
      conn.release();
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }
    const user = rows[0];

    await conn.beginTransaction();

    // Désactiver FK temporairement pour cascade manuelle
    await conn.execute('SET FOREIGN_KEY_CHECKS = 0');

    // 1. Messages envoyés/reçus
    await conn.execute('DELETE FROM messages WHERE sender_id = ? OR receiver_id = ?', [id, id]);
    // 2. Conversations
    await conn.execute('DELETE FROM conversations WHERE user1_id = ? OR user2_id = ?', [id, id]);
    // 3. Notifications
    await conn.execute('DELETE FROM notifications WHERE user_id = ?', [id]);
    // 4. Évaluations données et reçues
    await conn.execute('DELETE FROM evaluations WHERE evaluateur_id = ? OR evalue_id = ?', [id, id]);
    // 5. Signalements
    await conn.execute('DELETE FROM signalements WHERE reporter_id = ? OR reported_id = ?', [id, id]);
    // 6. SOS
    await conn.execute('DELETE FROM sos_alerts WHERE user_id = ?', [id]);
    // 7. Partage trajet (lié aux réservations du passager)
    await conn.execute(
      'DELETE pt FROM partage_trajet pt JOIN reservations r ON pt.reservation_id = r.id WHERE r.passager_id = ?',
      [id]
    );
    // 8. Réservations des passagers sur les trajets de ce conducteur
    await conn.execute(
      'DELETE r FROM reservations r JOIN trajets t ON r.trajet_id = t.id WHERE t.conducteur_id = ?',
      [id]
    );
    // 9. Réservations en tant que passager
    await conn.execute('DELETE FROM reservations WHERE passager_id = ?', [id]);
    // 10. Trajets créés
    await conn.execute('DELETE FROM trajets WHERE conducteur_id = ?', [id]);
    // 11. Profil conducteur
    await conn.execute('DELETE FROM conducteurs WHERE user_id = ?', [id]);
    // 12. Points fidélité historique
    await conn.execute('DELETE FROM points_historique WHERE user_id = ?', [id]);
    // 13. Supprimer l'utilisateur
    await conn.execute('DELETE FROM users WHERE id = ?', [id]);

    await conn.execute('SET FOREIGN_KEY_CHECKS = 1');
    await conn.commit();

    console.log(`[Admin] Utilisateur ${id} (${user.email}) supprimé définitivement`);

    // Email asynchrone à l'utilisateur supprimé
    try {
      await sendAccountDeletedEmail(user.email, user.prenom || user.nom || 'Utilisateur');
    } catch (emailErr) {
      console.warn('[Admin] Email suppression non envoyé:', emailErr.message);
    }

    res.json({ message: 'Compte supprimé définitivement.' });
  } catch (err) {
    await conn.rollback();
    await conn.execute('SET FOREIGN_KEY_CHECKS = 1').catch(() => {});
    console.error('[Admin] Erreur deleteUser:', err.message);
    next(err);
  } finally {
    conn.release();
  }
}

async function getConducteursPending(req, res, next) {
  try {
    const [conducteurs] = await pool.execute(
      `SELECT c.*, u.nom, u.prenom, u.email, u.telephone, u.photo_profil, u.photo_cin
       FROM conducteurs c
       JOIN users u ON c.user_id = u.id
       WHERE c.statut_verification = 'en_attente'
       ORDER BY c.created_at ASC`
    );
    res.json(conducteurs);
  } catch (err) {
    next(err);
  }
}

async function validerConducteur(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    await conn.beginTransaction();

    const [rows] = await conn.execute('SELECT user_id FROM conducteurs WHERE id = ?', [id]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Conducteur introuvable.' });
    }

    await conn.execute(
      'UPDATE conducteurs SET statut_verification = "vérifié", documents_valides = TRUE WHERE id = ?',
      [id]
    );
    await conn.execute(
      'UPDATE users SET role = CASE WHEN role = "passager" THEN "conducteur" WHEN role = "passager" THEN "conducteur" ELSE "les_deux" END WHERE id = ?',
      [rows[0].user_id]
    );

    // Notification
    await conn.execute(
      'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
      [rows[0].user_id, 'Compte conducteur validé', 'Vos documents ont été validés. Vous pouvez maintenant créer des trajets.', 'validation']
    );

    await conn.commit();

    // Notifier le conducteur en temps réel pour forcer le refresh du token
    try {
      getIO().to(`user_${rows[0].user_id}`).emit('role_updated', { newRole: 'les_deux' });
    } catch (_) {}

    res.json({ message: 'Conducteur validé.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function refuserConducteur(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { raison } = req.body;

    const [rows] = await conn.execute('SELECT user_id FROM conducteurs WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Conducteur introuvable.' });

    await conn.execute(
      'UPDATE conducteurs SET statut_verification = "refusé" WHERE id = ?',
      [id]
    );

    await conn.execute(
      'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
      [rows[0].user_id, 'Demande conducteur refusée', raison || 'Vos documents n\'ont pas été acceptés. Veuillez les soumettre à nouveau.', 'validation']
    );

    res.json({ message: 'Demande refusée.' });
  } catch (err) {
    next(err);
  } finally {
    conn.release();
  }
}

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

      // Trouver ou créer la conversation admin ↔ conducteur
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

async function getChatStats(req, res, next) {
  try {
    const [[conversations_actives]] = await pool.execute(
      'SELECT COUNT(DISTINCT trajet_id) as total FROM messages WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)'
    );
    const [[messages_aujourd_hui]] = await pool.execute(
      'SELECT COUNT(*) as total FROM messages WHERE DATE(created_at) = CURDATE()'
    );

    // Conversations signalées — sans contenu des messages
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

// GET détails complets d'un utilisateur
async function getUserDetails(req, res, next) {
  try {
    const { id } = req.params;
    console.log('[getUserDetails] id reçu:', JSON.stringify(id), '| longueur:', id.length, '| type:', typeof id);
    const [rows] = await pool.execute(
      `SELECT u.*, c.statut_verification, c.note_moyenne, c.nombre_trajets_effectues,
       c.marque_voiture, c.modele_voiture, c.couleur_voiture, c.numero_plaque,
       c.photo_permis, c.photo_voiture, c.selfie_photo,
       c.cin_valide, c.permis_valide, c.voiture_valide, c.selfie_valide
       FROM users u LEFT JOIN conducteurs c ON c.user_id = u.id
       WHERE u.id = ?`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Utilisateur introuvable.' });

    const user = rows[0];

    const [[{ total_trajets }]] = await pool.execute(
      'SELECT COUNT(*) as total_trajets FROM trajets WHERE conducteur_id = ?', [id]
    );
    const [[{ total_reservations }]] = await pool.execute(
      'SELECT COUNT(*) as total_reservations FROM reservations WHERE passager_id = ?', [id]
    );
    const [[{ total_signalements }]] = await pool.execute(
      'SELECT COUNT(*) as total_signalements FROM signalements WHERE reported_id = ?', [id]
    );

    res.json({ ...user, total_trajets, total_reservations, total_signalements });
  } catch (err) {
    next(err);
  }
}

// GET détails conducteur complet
async function getConducteurDetails(req, res, next) {
  try {
    const { id } = req.params; // conducteur.id
    const [rows] = await pool.execute(
      `SELECT c.*, u.nom, u.prenom, u.email, u.telephone, u.photo_profil, u.photo_cin,
       u.numero_cin, u.date_naissance, u.statut as user_statut,
       u.points_fidelite, u.niveau_fidelite, u.nombre_signalements,
       u.derniere_connexion, u.created_at as user_created_at, u.id as user_id
       FROM conducteurs c JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Conducteur introuvable.' });

    const cond = rows[0];
    console.log('Conducteur data:', JSON.stringify(cond));

    const [trajets] = await pool.execute(
      `SELECT t.id, t.date_depart, t.heure_depart, t.statut, t.prix, t.places_total, t.places_disponibles,
       gd.nom as depart, ga.nom as arrivee,
       (SELECT COUNT(*) FROM reservations r WHERE r.trajet_id = t.id AND r.statut = 'confirmé') as nb_passagers
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       WHERE t.conducteur_id = ?
       ORDER BY t.date_depart DESC LIMIT 20`,
      [cond.user_id]
    );

    const [evaluations] = await pool.execute(
      `SELECT e.note, e.commentaire, e.created_at, u.prenom, u.nom
       FROM evaluations e JOIN users u ON e.evaluateur_id = u.id
       WHERE e.evalue_id = ? AND e.type = 'conducteur'
       ORDER BY e.created_at DESC LIMIT 10`,
      [cond.user_id]
    );

    res.json({ ...cond, trajets, evaluations });
  } catch (err) {
    next(err);
  }
}

// Valider/invalider un document individuel
async function validerDocument(req, res, next) {
  try {
    const { id } = req.params;
    const { document, valide, raison } = req.body;

    const validDocs = ['cin', 'permis', 'voiture', 'selfie'];
    if (!validDocs.includes(document)) {
      return res.status(400).json({ message: 'Document invalide.' });
    }

    const field = `${document}_valide`;
    await pool.execute(
      `UPDATE conducteurs SET ${field} = ? WHERE id = ?`,
      [valide ? 1 : 0, id]
    );

    // Si refusé, enregistrer la raison
    if (!valide && raison) {
      await pool.execute(
        'UPDATE conducteurs SET refus_raison = ? WHERE id = ?',
        [raison, id]
      );
    }

    // Vérifier si tous les docs sont validés → activer le conducteur
    const [rows] = await pool.execute(
      'SELECT cin_valide, permis_valide, voiture_valide, selfie_valide, user_id FROM conducteurs WHERE id = ?',
      [id]
    );
    if (rows.length > 0) {
      const c = rows[0];
      const allValid = c.cin_valide && c.permis_valide && c.voiture_valide && c.selfie_valide;
      if (allValid) {
        await pool.execute(
          'UPDATE conducteurs SET statut_verification = "vérifié", documents_valides = TRUE WHERE id = ?',
          [id]
        );
        await pool.execute(
          'UPDATE users SET role = CASE WHEN role = "passager" THEN "conducteur" ELSE "les_deux" END WHERE id = ?',
          [c.user_id]
        );
        await pool.execute(
          'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
          [c.user_id, 'Compte conducteur validé !', 'Tous vos documents ont été validés. Vous pouvez maintenant créer des trajets.', 'validation']
        );
      } else if (!valide) {
        // Au moins un doc refusé
        await pool.execute(
          'UPDATE conducteurs SET statut_verification = "refusé", documents_valides = FALSE WHERE id = ?',
          [id]
        );
        const docLabels = { cin: 'CIN', permis: 'Permis de conduire', voiture: 'Photo voiture', selfie: 'Selfie' };
        await pool.execute(
          'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
          [c.user_id, `Document refusé : ${docLabels[document]}`,
           `Votre ${docLabels[document]} a été refusé.${raison ? ' Raison : ' + raison : ' Veuillez le soumettre à nouveau.'}`,
           'validation']
        );
      }
    }

    res.json({ message: `Document ${document} ${valide ? 'validé' : 'refusé'}.` });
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

async function getBlacklist(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT b.*, u.email, u.photo_profil
       FROM blacklist b
       LEFT JOIN users u ON b.user_id = u.id
       ORDER BY b.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function retirerBlacklist(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;

    const [rows] = await conn.execute('SELECT * FROM blacklist WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Entrée introuvable.' });

    const entry = rows[0];

    await conn.beginTransaction();

    await conn.execute('DELETE FROM blacklist WHERE id = ?', [id]);

    if (entry.user_id) {
      await conn.execute('UPDATE users SET statut = "actif" WHERE id = ?', [entry.user_id]);
    }

    await conn.commit();
    res.json({ message: 'Retiré de la blacklist. Compte réactivé.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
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

module.exports = {
  getDashboard, getStatistiques, getUsers, bloquerUser, debloquerUser, deleteUser,
  suspendreUser, annulerSuspension, getConducteursSuspendus,
  getConducteursPending, validerConducteur, refuserConducteur, validerDocument,
  getConducteurDetails, getUserDetails,
  getTrajets, getAdminSignalements, traiterSignalement, actionSignalement,
  getAdminSOS, resoudreSOS, updateSOSStatut,
  getChatStats,
  getAdminReservations, adminAnnulerReservation,
  getPublicStats,
  getBlacklist, retirerBlacklist,
  getTrackingTrajets
};
