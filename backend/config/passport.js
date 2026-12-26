const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { randomUUID: uuidv4 } = require('crypto');
const bcrypt = require('bcryptjs');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const pool = require('./database');

function downloadGoogleAvatar(url, userId) {
  return new Promise((resolve) => {
    const filename = `google_${userId}.jpg`;
    const uploadsDir = path.join(__dirname, '../uploads/profiles');
    const filePath = path.join(uploadsDir, filename);

    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const protocol = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(filePath);

    protocol.get(url, (response) => {
      // Follow redirects
      if (response.statusCode === 301 || response.statusCode === 302) {
        file.destroy();
        fs.unlink(filePath, () => {});
        downloadGoogleAvatarUrl(response.headers.location, filePath, filename, resolve);
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve(filename);
      });
    }).on('error', () => {
      file.destroy();
      fs.unlink(filePath, () => {});
      resolve(null);
    });
  });
}

function downloadGoogleAvatarUrl(url, filePath, filename, resolve) {
  const protocol = url.startsWith('https') ? https : http;
  const file = fs.createWriteStream(filePath);
  protocol.get(url, (response) => {
    response.pipe(file);
    file.on('finish', () => {
      file.close();
      resolve(filename);
    });
  }).on('error', () => {
    file.destroy();
    fs.unlink(filePath, () => {});
    resolve(null);
  });
}

// Google OAuth est optionnel : sans GOOGLE_CLIENT_ID, l'API démarre sans cette stratégie
const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

if (googleEnabled) passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL
}, async (accessToken, refreshToken, profile, done) => {
  try {
    const email = profile.emails?.[0]?.value;
    if (!email) return done(null, false, { message: 'Pas d\'email associé au compte Google.' });

    const googleId = profile.id;
    const prenom = profile.name?.givenName || profile.displayName?.split(' ')[0] || 'Utilisateur';
    const nom = profile.name?.familyName || profile.displayName?.split(' ').slice(1).join(' ') || '';
    const avatarUrl = profile.photos?.[0]?.value?.replace('=s96-c', '=s400-c');

    // Check if user exists by google_id OR email
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE google_id = ? OR email = ? LIMIT 1',
      [googleId, email]
    );

    let user = rows[0];

    if (user) {
      // Link google_id if not already set (user registered with email before)
      if (!user.google_id) {
        await pool.query(
          'UPDATE users SET google_id = ?, auth_provider = ? WHERE id = ?',
          [googleId, 'google', user.id]
        );
        user.google_id = googleId;
      }
      return done(null, user);
    }

    // New user - create account
    const newId = uuidv4();
    const fakePassword = await bcrypt.hash(uuidv4(), 10);

    // Download avatar
    let photoProfil = null;
    if (avatarUrl) {
      photoProfil = await downloadGoogleAvatar(avatarUrl, newId);
    }

    await pool.query(
      `INSERT INTO users (id, nom, prenom, email, mot_de_passe, google_id, auth_provider,
        photo_profil, email_verifie, role, statut)
       VALUES (?, ?, ?, ?, ?, ?, 'google', ?, 1, 'passager', 'actif')`,
      [newId, nom, prenom, email, fakePassword, googleId, photoProfil]
    );

    const [newRows] = await pool.query('SELECT * FROM users WHERE id = ?', [newId]);
    return done(null, newRows[0]);

  } catch (err) {
    return done(err, null);
  }
}));

passport.googleEnabled = googleEnabled;

module.exports = passport;
