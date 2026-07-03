const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { createSOS, getHistoriqueSOS, getTrajetActif } = require('../controllers/sosController');

router.post('/', verifyToken, createSOS);
router.get('/historique', verifyToken, getHistoriqueSOS);
router.get('/trajet-actif', verifyToken, getTrajetActif);

module.exports = router;
