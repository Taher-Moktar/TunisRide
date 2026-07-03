const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiter');
const {
  getProfile, updateProfile, changePassword, uploadPhoto,
  getHistorique, getFidelite, getPDFHistorique, devenirConducteur, getProfilPublic
} = require('../controllers/userController');

router.get('/profile', verifyToken, getProfile);
router.put('/profile', verifyToken, updateProfile);
router.put('/change-password', verifyToken, changePassword);
router.post('/upload-photo', verifyToken, uploadLimiter, upload.single('photo_profil'), uploadPhoto);
router.get('/historique', verifyToken, getHistorique);
router.get('/fidelite', verifyToken, getFidelite);
router.get('/pdf-historique', verifyToken, getPDFHistorique);
router.post('/devenir-conducteur', verifyToken, upload.fields([
  { name: 'photo_permis', maxCount: 1 },
  { name: 'photo_voiture', maxCount: 1 },
  { name: 'photo_cin_recto', maxCount: 1 },
  { name: 'selfie_cin', maxCount: 1 }
]), devenirConducteur);
router.get('/:id/profil-public', getProfilPublic);

module.exports = router;
