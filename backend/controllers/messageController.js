const pool = require('../config/database');
const { getIO } = require('../config/socket');

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Trouve ou crée une conversation entre deux utilisateurs.
 * Retourne l'ID de la conversation.
 */
async function findOrCreateConversation(userId, interlocuteurId, trajetId = null) {
  const user1 = userId < interlocuteurId ? userId : interlocuteurId;
  const user2 = userId < interlocuteurId ? interlocuteurId : userId;

  // Chercher conversation existante par paire d'utilisateurs uniquement (sans filtrer par trajet)
  const [rows] = await pool.execute(
    'SELECT id FROM conversations WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?) LIMIT 1',
    [user1, user2, user2, user1]
  );

  if (rows.length > 0) return { id: rows[0].id, created: false };

  // Créer
  const [result] = await pool.execute(
    'INSERT INTO conversations (trajet_id, user1_id, user2_id) VALUES (?, ?, ?)',
    [trajetId || null, user1, user2]
  );
  console.log(`[Messages] Conversation créée: id=${result.insertId} user1=${user1} user2=${user2} trajet=${trajetId}`);
  return { id: result.insertId, created: true };
}

// ─── Controllers ────────────────────────────────────────────────────────────

// GET /api/messages/conversations
async function getConversations(req, res, next) {
  try {
    const userId = req.user.id;
    console.log(`[Messages] getConversations pour user=${userId}`);

    // Vérifier si les colonnes de soft-delete existent (migration progressive)
    const [convCols] = await pool.execute('DESCRIBE conversations');
    const convFields = convCols.map(c => c.Field);
    const hasSoftDelete = convFields.includes('deleted_by_user1');

    const softDeleteFilter = hasSoftDelete
      ? `AND NOT (c.user1_id = ? AND c.deleted_by_user1 = TRUE)
         AND NOT (c.user2_id = ? AND c.deleted_by_user2 = TRUE)`
      : '';
    const softDeleteParams = hasSoftDelete ? [userId, userId] : [];

    const [rows] = await pool.execute(
      `SELECT
         c.id,
         c.trajet_id,
         c.updated_at,
         CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END AS interlocuteur_id,
         u.prenom, u.nom, u.photo_profil,
         g_dep.nom AS ville_depart,
         g_arr.nom AS ville_arrivee,
         t.date_depart,
         (SELECT contenu FROM messages m2
          WHERE m2.conversation_id = c.id
          ORDER BY m2.id DESC LIMIT 1) AS dernier_message,
         (SELECT created_at FROM messages m2
          WHERE m2.conversation_id = c.id
          ORDER BY m2.id DESC LIMIT 1) AS dernier_message_at,
         (SELECT COUNT(*) FROM messages m3
          WHERE m3.conversation_id = c.id
          AND m3.receiver_id = ? AND m3.lu = FALSE) AS non_lus
       FROM conversations c
       JOIN users u ON u.id = (CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END)
       LEFT JOIN trajets t ON t.id = c.trajet_id
       LEFT JOIN gouvernorats g_dep ON g_dep.id = t.gouvernorat_depart_id
       LEFT JOIN gouvernorats g_arr ON g_arr.id = t.gouvernorat_arrivee_id
       WHERE (c.user1_id = ? OR c.user2_id = ?)
         ${softDeleteFilter}
       ORDER BY c.updated_at DESC`,
      [userId, userId, userId, userId, userId, ...softDeleteParams]
    );

    console.log(`[Messages] Conversations trouvées: ${rows.length}`);
    res.json({ conversations: rows });
  } catch (err) {
    console.error('[Messages] getConversations erreur:', err.message);
    next(err);
  }
}

// GET /api/messages/non-lus/count
async function getUnreadCount(req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT COUNT(*) as count FROM messages WHERE receiver_id = ? AND lu = FALSE',
      [req.user.id]
    );
    res.json({ count: parseInt(rows[0].count) || 0 });
  } catch (err) {
    console.error('[Messages] getUnreadCount erreur:', err.message);
    // Ne pas bloquer le frontend si la table n'existe pas encore
    res.json({ count: 0 });
  }
}

// GET /api/messages/:conversation_id
async function getMessages(req, res, next) {
  try {
    const userId = req.user.id;
    const { conversation_id } = req.params;
    const limit  = Math.min(parseInt(req.query.limit  || 50), 100);
    const offset = parseInt(req.query.offset || 0);
    console.log(`[Messages] getMessages conversation_id=${conversation_id} user=${userId} limit=${limit} offset=${offset}`);

    // Vérifier appartenance
    const [conv] = await pool.execute(
      'SELECT * FROM conversations WHERE id = ? AND (user1_id = ? OR user2_id = ?)',
      [conversation_id, userId, userId]
    );
    if (!conv.length) {
      console.log(`[Messages] Conversation ${conversation_id} introuvable pour user=${userId}`);
      return res.status(404).json({ message: 'Conversation introuvable' });
    }

    // Total pour pagination
    const [[{ total }]] = await pool.execute(
      'SELECT COUNT(*) as total FROM messages WHERE conversation_id = ?',
      [conversation_id]
    );

    // Charger du plus récent → inverser pour afficher du plus ancien au plus récent
    const [messages] = await pool.execute(
      `SELECT m.*, u.prenom, u.nom, u.photo_profil
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = ?
       ORDER BY m.created_at DESC
       LIMIT ? OFFSET ?`,
      [conversation_id, limit, offset]
    );
    messages.reverse();

    console.log(`[Messages] Messages trouvés: ${messages.length}/${total} dans conversation ${conversation_id}`);

    const conv0 = conv[0];
    const interlocuteurId = conv0.user1_id === userId ? conv0.user2_id : conv0.user1_id;
    const [interlocuteur] = await pool.execute(
      'SELECT id, prenom, nom, photo_profil FROM users WHERE id = ?',
      [interlocuteurId]
    );

    res.json({ messages, conversation: conv0, interlocuteur: interlocuteur[0] || null, total });
  } catch (err) {
    console.error('[Messages] getMessages erreur:', err.message);
    next(err);
  }
}

// POST /api/messages/conversation — créer ou trouver une conversation
async function getOrCreateConversation(req, res, next) {
  try {
    const userId = req.user.id;
    const { interlocuteur_id, trajet_id } = req.body;

    console.log(`[Messages] getOrCreate: userId=${userId} interlocuteur=${interlocuteur_id} trajet=${trajet_id}`);

    if (!interlocuteur_id) return res.status(400).json({ message: 'interlocuteur_id requis' });
    if (interlocuteur_id === userId) return res.status(400).json({ message: 'Impossible de créer une conversation avec vous-même' });

    const { id, created } = await findOrCreateConversation(userId, interlocuteur_id, trajet_id || null);
    res.json({ conversation_id: id, created });
  } catch (err) {
    console.error('[Messages] getOrCreate erreur:', err.message);
    next(err);
  }
}

// POST /api/messages/:conversation_id — envoyer un message
async function sendMessage(req, res, next) {
  try {
    const userId = req.user.id;
    const { conversation_id } = req.params;
    const { contenu } = req.body;

    if (!contenu?.trim()) return res.status(400).json({ message: 'Message vide' });

    // Vérifier appartenance
    const [conv] = await pool.execute(
      'SELECT * FROM conversations WHERE id = ? AND (user1_id = ? OR user2_id = ?)',
      [conversation_id, userId, userId]
    );
    if (!conv.length) return res.status(404).json({ message: 'Conversation introuvable' });

    const receiverId = conv[0].user1_id === userId ? conv[0].user2_id : conv[0].user1_id;

    // Insérer message
    const [result] = await pool.execute(
      'INSERT INTO messages (conversation_id, trajet_id, sender_id, receiver_id, contenu) VALUES (?, ?, ?, ?, ?)',
      [conversation_id, conv[0].trajet_id || null, userId, receiverId, contenu.trim()]
    );

    // Mettre à jour updated_at conversation
    await pool.execute('UPDATE conversations SET updated_at = NOW() WHERE id = ?', [conversation_id]);

    // Récupérer expéditeur
    const [sender] = await pool.execute(
      'SELECT id, prenom, nom, photo_profil FROM users WHERE id = ?',
      [userId]
    );

    const message = {
      id: result.insertId,
      conversation_id: parseInt(conversation_id),
      sender_id: userId,
      receiver_id: receiverId,
      contenu: contenu.trim(),
      lu: false,
      created_at: new Date().toISOString(),
      prenom: sender[0]?.prenom,
      nom: sender[0]?.nom,
      photo_profil: sender[0]?.photo_profil
    };

    console.log(`[Messages] Message envoyé: id=${result.insertId} conv=${conversation_id} de=${userId} vers=${receiverId}`);

    // Socket.io — émettre au destinataire ET dans la room de conversation
    try {
      const io = getIO();
      const payload = { message, conversation_id: parseInt(conversation_id) };
      io.to(`user_${receiverId}`).emit('nouveau_message', payload);
      io.to(`conv_${conversation_id}`).emit('nouveau_message', payload);
    } catch (e) {
      console.warn('[Messages] Socket.io non disponible:', e.message);
    }

    res.status(201).json({ message });
  } catch (err) {
    console.error('[Messages] sendMessage erreur:', err.message);
    next(err);
  }
}

// PUT /api/messages/:conversation_id/lu
async function markAsRead(req, res, next) {
  try {
    const userId = req.user.id;
    const { conversation_id } = req.params;

    const [result] = await pool.execute(
      'UPDATE messages SET lu = TRUE WHERE conversation_id = ? AND receiver_id = ? AND lu = FALSE',
      [conversation_id, userId]
    );

    // Notifier l'expéditeur via socket
    try {
      const io = getIO();
      io.to(`conv_${conversation_id}`).emit('messages_lus', {
        conversation_id: parseInt(conversation_id),
        lu_par: userId
      });
    } catch (e) {}

    res.json({ message: 'Messages marqués comme lus', count: result.affectedRows });
  } catch (err) {
    console.error('[Messages] markAsRead erreur:', err.message);
    next(err);
  }
}

// DELETE /api/messages/:conversation_id — soft delete pour l'utilisateur courant
async function deleteConversation(req, res, next) {
  try {
    const userId = req.user.id;
    const { conversation_id } = req.params;

    const [conv] = await pool.execute(
      'SELECT * FROM conversations WHERE id = ? AND (user1_id = ? OR user2_id = ?)',
      [conversation_id, userId, userId]
    );
    if (!conv.length) return res.status(404).json({ message: 'Conversation introuvable.' });

    const c = conv[0];
    let field;
    if (c.user1_id === userId) {
      field = 'deleted_by_user1';
    } else {
      field = 'deleted_by_user2';
    }

    // Essayer avec les colonnes soft-delete
    try {
      await pool.execute(
        `UPDATE conversations SET ${field} = TRUE WHERE id = ?`,
        [conversation_id]
      );
    } catch (e) {
      // Colonne pas encore migrée : supprimer physiquement
      await pool.execute('DELETE FROM messages WHERE conversation_id = ?', [conversation_id]);
      await pool.execute('DELETE FROM conversations WHERE id = ?', [conversation_id]);
    }

    res.json({ message: 'Conversation supprimée.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getConversations,
  getMessages,
  getOrCreateConversation,
  sendMessage,
  markAsRead,
  getUnreadCount,
  deleteConversation,
  findOrCreateConversation   // exporté pour reservationController
};
