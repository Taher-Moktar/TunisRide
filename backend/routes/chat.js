const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { getMessages, sendMessage, reportConversation } = require('../controllers/chatController');

router.get('/:trajet_id', verifyToken, getMessages);
router.post('/:trajet_id', verifyToken, sendMessage);
router.post('/:trajet_id/signaler', verifyToken, reportConversation);

module.exports = router;
