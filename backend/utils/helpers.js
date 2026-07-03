const crypto = require('crypto');
const { NIVEAU_FIDELITE } = require('./constants');

function generateToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

function calculerNiveauFidelite(points) {
  if (points >= NIVEAU_FIDELITE.OR.min) return 'or';
  if (points >= NIVEAU_FIDELITE.ARGENT.min) return 'argent';
  return 'bronze';
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('fr-TN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

function formatHeure(heure) {
  return heure ? heure.substring(0, 5) : '';
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeUser(user) {
  const { mot_de_passe, token_verification, token_reset_password, token_reset_expiry, ...safe } = user;
  return safe;
}

module.exports = {
  generateToken,
  calculerNiveauFidelite,
  formatDate,
  formatHeure,
  isValidEmail,
  sanitizeUser
};
