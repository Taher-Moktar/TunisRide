const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { createSignalement, getSignalements, getMesSignalements } = require('../controllers/signalementController');

router.post('/', verifyToken, createSignalement);
router.get('/mes-signalements', verifyToken, getMesSignalements);
router.get('/', verifyToken, getSignalements);

module.exports = router;
