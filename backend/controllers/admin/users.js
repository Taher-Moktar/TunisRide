// Admin - Gestion des utilisateurs, sanctions et blacklist
const pool = require('../../config/database');
const {
  sendAccountDeletedEmail
} = require('../../services/emailService');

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
      console.log(`[bloquerUser] User ${id} déjà dans blacklist - skipped insert.`);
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

    console.log(`[Admin] User ${id} suspendu ${duree_jours}j - ${raison}`);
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

module.exports = {
  getUsers,
  getUserDetails,
  bloquerUser,
  debloquerUser,
  suspendreUser,
  annulerSuspension,
  getConducteursSuspendus,
  deleteUser,
  getBlacklist,
  retirerBlacklist
};
