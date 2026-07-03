const rateLimit = require('express-rate-limit');

const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  message: { message: 'Trop de requêtes, réessayez dans une minute.' },
  standardHeaders: true,
  legacyHeaders: false
});

// Login : 20 tentatives / 1 minute
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { message: 'Trop de tentatives de connexion, réessayez dans une minute.' },
  standardHeaders: true,
  legacyHeaders: false
});

// Inscription : 10 tentatives / 1 minute
const registerLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { message: 'Trop de tentatives d\'inscription, réessayez dans une minute.' },
  standardHeaders: true,
  legacyHeaders: false
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: { message: 'Limite d\'upload atteinte, réessayez dans une heure.' }
});

module.exports = { generalLimiter, authLimiter, registerLimiter, uploadLimiter };
