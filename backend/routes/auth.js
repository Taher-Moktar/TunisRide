const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const {
  register, login, logout, verifyEmail, resendVerificationCode,
  forgotPassword, resetPassword, refreshToken, refreshRole
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');
const passport = require('../config/passport');
const jwt = require('jsonwebtoken');

router.post('/register', upload.fields([
  { name: 'photo_profil', maxCount: 1 },
  { name: 'photo_cin', maxCount: 1 },
  { name: 'selfie_photo', maxCount: 1 }
]), register);

router.post('/login', login);
router.post('/logout', verifyToken, logout);
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerificationCode);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/refresh-token', refreshToken);
router.get('/refresh-role', verifyToken, refreshRole);

// Google OAuth (désactivé si non configuré dans .env)
const requireGoogle = (req, res, next) => passport.googleEnabled
  ? next()
  : res.status(503).json({ message: 'Connexion Google non configurée.' });

router.get('/google', requireGoogle, passport.authenticate('google', {
  scope: ['profile', 'email'],
  session: false
}));

router.get('/google/callback',
  requireGoogle,
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.FRONTEND_URL}/login?error=google` }),
  (req, res) => {
    const user = req.user;

    const accessToken = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );

    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    const profileComplete = !!(user.telephone && user.date_naissance);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/auth/google/success?token=${accessToken}&refresh=${refreshToken}&profile_complete=${profileComplete}`);
  }
);

module.exports = router;
