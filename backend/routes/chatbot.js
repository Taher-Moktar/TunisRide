const express = require('express');
const router = express.Router();
const { sendMessage } = require('../controllers/chatbotController');

// Public endpoint - no auth required (accessible à tous les visiteurs)
router.post('/message', sendMessage);

module.exports = router;
