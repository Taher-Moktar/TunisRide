const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const {
  getReservations, createReservation, cancelReservation,
  accepterReservation, refuserReservation,
  getPassagersDuTrajet, getMesTrajetsAvecPassagers,
  getQRCode, validerQR, partagerReservation
} = require('../controllers/reservationController');

router.get('/', verifyToken, getReservations);
router.post('/', verifyToken, createReservation);
router.delete('/:id', verifyToken, cancelReservation);
router.put('/:id/accepter', verifyToken, accepterReservation);
router.put('/:id/refuser', verifyToken, refuserReservation);
router.get('/trajet/:trajet_id/passagers', verifyToken, getPassagersDuTrajet);
router.get('/mes-trajets-passagers', verifyToken, getMesTrajetsAvecPassagers);
router.get('/:id/qr', verifyToken, getQRCode);
router.post('/:id/valider-qr', verifyToken, validerQR);
router.post('/:id/partager', verifyToken, partagerReservation);

module.exports = router;
