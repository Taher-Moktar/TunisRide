const express = require('express');
const router = express.Router();
const { verifyToken, isConducteurValide, checkNotSuspendu } = require('../middleware/auth');
const {
  getTrajets, getTrajetById, createTrajet, updateTrajet, deleteTrajet,
  getGouvernorats, getArrets, demarrerTrajet, terminerTrajet, updatePosition, getMesTrajets
} = require('../controllers/trajetController');

router.get('/gouvernorats', getGouvernorats);
router.get('/arrets', getArrets);
router.get('/mes-trajets', verifyToken, getMesTrajets);
router.get('/', getTrajets);
router.get('/:id', getTrajetById);
router.post('/', verifyToken, checkNotSuspendu, isConducteurValide, createTrajet);
router.put('/:id', verifyToken, updateTrajet);
router.delete('/:id', verifyToken, deleteTrajet);
router.post('/:id/demarrer', verifyToken, checkNotSuspendu, demarrerTrajet);
router.post('/:id/terminer', verifyToken, checkNotSuspendu, terminerTrajet);
router.put('/:id/position', verifyToken, updatePosition);

module.exports = router;
