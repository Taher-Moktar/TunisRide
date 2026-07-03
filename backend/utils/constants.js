module.exports = {
  POINTS: {
    RESERVATION: 10,
    TRAJET_TERMINE: 20,
    BONUS_5_ETOILES: 5
  },
  NIVEAU_FIDELITE: {
    BRONZE: { min: 0, max: 100 },
    ARGENT: { min: 101, max: 300 },
    OR: { min: 301, max: Infinity }
  },
  SIGNALEMENTS_SUSPENSION: 3,
  NOTE_SUSPENSION: 3.0,
  JWT_ACCESS_EXPIRY: '15m',
  JWT_REFRESH_EXPIRY: '7d',
  RESET_TOKEN_EXPIRY_HOURS: 1,
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  MIN_IMAGE_WIDTH: 300,
  MIN_IMAGE_HEIGHT: 200,
  ACCEPTED_IMAGE_TYPES: ['image/jpeg', 'image/png'],
  RATE_LIMIT: {
    WINDOW_MS: 15 * 60 * 1000,
    MAX_REQUESTS: 100,
    AUTH_MAX: 5
  }
};
