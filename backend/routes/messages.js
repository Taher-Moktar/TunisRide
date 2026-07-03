const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const {
  getConversations,
  getMessages,
  getOrCreateConversation,
  sendMessage,
  markAsRead,
  getUnreadCount,
  deleteConversation
} = require('../controllers/messageController');

router.use(verifyToken);

// Routes statiques AVANT les routes paramétrées
router.get('/conversations', getConversations);
router.get('/non-lus/count', getUnreadCount);
router.post('/conversation', getOrCreateConversation);

// Routes paramétrées APRÈS
router.get('/:conversation_id', getMessages);
router.post('/:conversation_id', sendMessage);
router.put('/:conversation_id/lu', markAsRead);
router.delete('/:conversation_id', deleteConversation);

module.exports = router;
