const pool = require('../config/database');

async function getNotifications(req, res, next) {
  try {
    const userId = req.user.id;

    const [cols] = await pool.execute('DESCRIBE notifications');
    const fields = cols.map(c => c.Field);
    const hasSenderId = fields.includes('sender_id');

    let query;
    if (hasSenderId) {
      query = `
        SELECT n.*,
               u.prenom AS sender_prenom,
               u.nom    AS sender_nom,
               u.photo_profil AS sender_photo
        FROM notifications n
        LEFT JOIN users u ON u.id = n.sender_id
        WHERE n.user_id = ?
        ORDER BY n.created_at DESC
        LIMIT 50`;
    } else {
      query = `
        SELECT n.*
        FROM notifications n
        WHERE n.user_id = ?
        ORDER BY n.created_at DESC
        LIMIT 50`;
    }

    const [notifications] = await pool.execute(query, [userId]);
    const [unread] = await pool.execute(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND lu = FALSE',
      [userId]
    );

    res.json({ notifications, unread_count: unread[0].count });
  } catch (err) {
    next(err);
  }
}

async function markAsRead(req, res, next) {
  try {
    const { id } = req.params;
    await pool.execute(
      'UPDATE notifications SET lu = TRUE WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );
    res.json({ message: 'Notification marquée comme lue.' });
  } catch (err) {
    next(err);
  }
}

async function markAllAsRead(req, res, next) {
  try {
    await pool.execute(
      'UPDATE notifications SET lu = TRUE WHERE user_id = ?',
      [req.user.id]
    );
    res.json({ message: 'Toutes les notifications marquées comme lues.' });
  } catch (err) {
    next(err);
  }
}

async function deleteNotification(req, res, next) {
  try {
    const { id } = req.params;
    await pool.execute(
      'DELETE FROM notifications WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );
    res.json({ message: 'Notification supprimée.' });
  } catch (err) {
    next(err);
  }
}

async function deleteAllNotifications(req, res, next) {
  try {
    await pool.execute(
      'DELETE FROM notifications WHERE user_id = ?',
      [req.user.id]
    );
    res.json({ message: 'Toutes les notifications supprimées.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getNotifications, markAsRead, markAllAsRead, deleteNotification, deleteAllNotifications };
