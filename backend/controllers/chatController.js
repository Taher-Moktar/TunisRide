const pool = require('../config/database');
const { getIO } = require('../config/socket');

async function getMessages(req, res, next) {
  try {
    const { trajet_id } = req.params;

    // Admin n'a pas accès au contenu des messages (vie privée)
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'Les administrateurs n\'ont pas accès au contenu des conversations.' });
    }

    // Vérifier que l'utilisateur est concerné par ce trajet
    const [access] = await pool.execute(
      `SELECT 1 FROM trajets t
       WHERE t.id = ? AND (
         t.conducteur_id = ? OR
         EXISTS (SELECT 1 FROM reservations r WHERE r.trajet_id = t.id AND r.passager_id = ? AND r.statut = 'confirmé')
       )`,
      [trajet_id, req.user.id, req.user.id]
    );

    if (access.length === 0) {
      return res.status(403).json({ message: 'Accès non autorisé à cette conversation.' });
    }

    const [messages] = await pool.execute(
      `SELECT m.*, u.nom as sender_nom, u.prenom as sender_prenom, u.photo_profil as sender_photo
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.trajet_id = ?
       ORDER BY m.created_at ASC LIMIT 100`,
      [trajet_id]
    );

    // Marquer les messages reçus comme lus
    await pool.execute(
      'UPDATE messages SET lu = TRUE WHERE trajet_id = ? AND receiver_id = ? AND lu = FALSE',
      [trajet_id, req.user.id]
    );

    res.json(messages);
  } catch (err) {
    next(err);
  }
}

async function sendMessage(req, res, next) {
  try {
    const { trajet_id } = req.params;
    const { receiver_id, contenu } = req.body;

    if (!receiver_id || !contenu) {
      return res.status(400).json({ message: 'receiver_id et contenu requis.' });
    }

    // Vérifier accès
    const [access] = await pool.execute(
      `SELECT 1 FROM trajets t
       WHERE t.id = ? AND (
         t.conducteur_id = ? OR
         EXISTS (SELECT 1 FROM reservations r WHERE r.trajet_id = t.id AND r.passager_id = ? AND r.statut = 'confirmé')
       )`,
      [trajet_id, req.user.id, req.user.id]
    );

    if (access.length === 0) {
      return res.status(403).json({ message: 'Accès non autorisé.' });
    }

    const [result] = await pool.execute(
      'INSERT INTO messages (trajet_id, sender_id, receiver_id, contenu) VALUES (?, ?, ?, ?)',
      [trajet_id, req.user.id, receiver_id, contenu]
    );

    const [sender] = await pool.execute(
      'SELECT nom, prenom, photo_profil FROM users WHERE id = ?',
      [req.user.id]
    );

    const newMessage = {
      id: result.insertId,
      trajet_id,
      sender_id: req.user.id,
      receiver_id,
      contenu,
      lu: false,
      created_at: new Date(),
      sender_nom: sender[0].nom,
      sender_prenom: sender[0].prenom,
      sender_photo: sender[0].photo_profil
    };

    // Émettre via Socket.io
    try {
      getIO().to(`trajet_${trajet_id}`).emit('new_message', newMessage);
      getIO().to(`user_${receiver_id}`).emit('message_notification', {
        trajet_id,
        sender: `${sender[0].prenom} ${sender[0].nom}`,
        contenu: contenu.substring(0, 50)
      });
    } catch (e) {}

    // Notification non lu
    await pool.execute(
      'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
      [receiver_id, 'Nouveau message', `${sender[0].prenom}: ${contenu.substring(0, 50)}`, 'message']
    );

    res.status(201).json(newMessage);
  } catch (err) {
    next(err);
  }
}

// Signaler une conversation (sans exposer le contenu)
async function reportConversation(req, res, next) {
  try {
    const { trajet_id } = req.params;
    const { reported_id, description } = req.body;

    if (!reported_id) {
      return res.status(400).json({ message: 'reported_id requis.' });
    }

    // Vérifier que le signalant est bien dans cette conversation
    const [access] = await pool.execute(
      `SELECT 1 FROM trajets t
       WHERE t.id = ? AND (
         t.conducteur_id = ? OR
         EXISTS (SELECT 1 FROM reservations r WHERE r.trajet_id = t.id AND r.passager_id = ? AND r.statut = 'confirmé')
       )`,
      [trajet_id, req.user.id, req.user.id]
    );

    if (access.length === 0) {
      return res.status(403).json({ message: 'Vous ne faites pas partie de cette conversation.' });
    }

    // Éviter les doublons
    const [existing] = await pool.execute(
      'SELECT id FROM signalements WHERE reporter_id = ? AND reported_id = ? AND trajet_id = ?',
      [req.user.id, reported_id, trajet_id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Vous avez déjà signalé cette conversation.' });
    }

    await pool.execute(
      `INSERT INTO signalements (reporter_id, reported_id, trajet_id, raison, description)
       VALUES (?, ?, ?, 'harcelement', ?)`,
      [req.user.id, reported_id, trajet_id, description || null]
    );

    res.status(201).json({ message: 'Conversation signalée. L\'équipe va examiner le signalement.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMessages, sendMessage, reportConversation };
