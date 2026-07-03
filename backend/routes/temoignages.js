const express = require('express');
const router = express.Router();
const { verifyToken, isAdmin } = require('../middleware/auth');
const {
  soumettreTemoignage,
  getTemoignagesPublies,
  getTemoignagesAdmin,
  publierTemoignage,
  refuserTemoignage,
  depublierTemoignage,
  reconsidererTemoignage
} = require('../controllers/temoignageController');

router.get('/publies', getTemoignagesPublies);
router.post('/', verifyToken, soumettreTemoignage);
router.get('/admin', verifyToken, isAdmin, getTemoignagesAdmin);
router.put('/admin/:id/publier',      verifyToken, isAdmin, publierTemoignage);
router.put('/admin/:id/refuser',      verifyToken, isAdmin, refuserTemoignage);
router.put('/admin/:id/depublier',    verifyToken, isAdmin, depublierTemoignage);
router.put('/admin/:id/reconsiderer', verifyToken, isAdmin, reconsidererTemoignage);

module.exports = router;
