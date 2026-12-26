const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID: uuidv4 } = require('crypto');
const pool = require('../config/database');
const { sendCodeVerificationEmail, sendPasswordResetCodeEmail } = require('../services/emailService');
const { validateImage } = require('../services/imageValidationService');
const { sanitizeUser, generateToken } = require('../utils/helpers');
const constants = require('../utils/constants');

function generateTokens(user) {
  const payload = { id: user.id, email: user.email, role: user.role };
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: constants.JWT_ACCESS_EXPIRY });
  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET, { expiresIn: constants.JWT_REFRESH_EXPIRY });
  return { accessToken, refreshToken };
}

async function register(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { nom, prenom, email, mot_de_passe, telephone, date_naissance, numero_cin } = req.body;

    if (!nom || !prenom || !email || !mot_de_passe) {
      return res.status(400).json({ message: 'Champs obligatoires manquants.' });
    }

    if (mot_de_passe.length < 8) {
      return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caractères.' });
    }

    const [existing] = await conn.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé.' });
    }

    // Vérifier blacklist (CIN ou téléphone)
    if (numero_cin || telephone) {
      const conditions = [];
      const blParams = [];
      if (numero_cin) { conditions.push('numero_cin = ?'); blParams.push(numero_cin); }
      if (telephone)  { conditions.push('telephone = ?');  blParams.push(telephone); }
      const [blRows] = await conn.execute(
        `SELECT id FROM blacklist WHERE ${conditions.join(' OR ')}`,
        blParams
      );
      if (blRows.length > 0) {
        conn.release();
        return res.status(403).json({ message: 'Votre compte a été bloqué définitivement. Vous ne pouvez pas créer un nouveau compte.' });
      }
    }

    // Photo de profil OBLIGATOIRE
    if (!req.files?.photo_profil?.[0]) {
      return res.status(400).json({ message: 'Photo de profil obligatoire.' });
    }

    // Valider photo profil
    const profilValidation = await validateImage(req.files.photo_profil[0].path);
    if (!profilValidation.valid) {
      return res.status(400).json({ message: 'Photo de profil invalide: ' + profilValidation.errors.join(' ') });
    }

    // Valider les images uploadées
    if (req.files?.photo_cin?.[0]) {
      const validation = await validateImage(req.files.photo_cin[0].path);
      if (!validation.valid) {
        return res.status(400).json({ message: 'Photo CIN invalide: ' + validation.errors.join(' ') });
      }
    }

    const hashedPassword = await bcrypt.hash(mot_de_passe, 12);
    const verificationCode = String(Math.floor(100000 + Math.random() * 900000));
    const codeExpiration = new Date(Date.now() + 10 * 60 * 1000); // +10 min
    const userId = uuidv4();

    const photo_profil = req.files?.photo_profil?.[0]?.filename || null;
    const photo_cin = req.files?.photo_cin?.[0]?.filename || null;
    const selfie_photo = req.files?.selfie_photo?.[0]?.filename || null;

    await conn.beginTransaction();

    await conn.execute(
      `INSERT INTO users (id, nom, prenom, email, mot_de_passe, telephone, date_naissance,
       photo_profil, numero_cin, photo_cin, selfie_photo, role, statut, email_verifie,
       code_verification, code_expiration)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'passager', 'actif', FALSE, ?, ?)`,
      [userId, nom, prenom, email, hashedPassword, telephone || null, date_naissance || null,
       photo_profil, numero_cin || null, photo_cin, selfie_photo, verificationCode, codeExpiration]
    );

    await conn.commit();

    // Envoyer code par email (non bloquant)
    try {
      await sendCodeVerificationEmail(email, prenom, verificationCode);
    } catch (emailErr) {
      console.error('Erreur envoi email vérification:', emailErr.message);
    }

    res.status(201).json({
      message: 'Compte créé. Un code de vérification a été envoyé à votre email.',
      email
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function login(req, res, next) {
  try {
    const { email, mot_de_passe } = req.body;

    if (!email || !mot_de_passe) {
      return res.status(400).json({ message: 'Email et mot de passe requis.' });
    }

    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
    }

    const user = rows[0];

    console.log('Login - Email:', email);
    console.log('Login - User found:', user ? 'yes' : 'no');
    console.log('Login - Role:', user?.role);

    if (user.statut === 'bloqué') {
      return res.status(403).json({ message: 'Compte bloqué. Contactez l\'administrateur.' });
    }
    if (user.statut === 'suspendu') {
      return res.status(403).json({ message: 'Compte suspendu en raison de signalements.' });
    }
    // email_verifie ne bloque JAMAIS la connexion

    const validPassword = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
    console.log('Login - Password match:', validPassword);
    if (!validPassword) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
    }

    // Mettre à jour dernière connexion
    await pool.execute('UPDATE users SET derniere_connexion = NOW(), statut = "actif" WHERE id = ?', [user.id]);

    const { accessToken, refreshToken } = generateTokens(user);

    // Récupérer infos conducteur si applicable
    let conducteurInfo = null;
    if (user.role === 'conducteur' || user.role === 'les_deux') {
      const [cRows] = await pool.execute('SELECT * FROM conducteurs WHERE user_id = ?', [user.id]);
      conducteurInfo = cRows[0] || null;
    }

    res.json({
      accessToken,
      refreshToken,
      user: sanitizeUser(user),
      conducteur: conducteurInfo
    });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res) {
  res.json({ message: 'Déconnexion réussie.' });
}

async function verifyEmail(req, res, next) {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ message: 'Email et code requis.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, code_verification, code_expiration FROM users WHERE email = ?',
      [email]
    );
    if (rows.length === 0) {
      return res.status(400).json({ message: 'Aucun compte trouvé avec cet email.' });
    }

    const user = rows[0];

    if (!user.code_verification) {
      return res.status(400).json({ message: 'Aucun code de vérification actif.' });
    }
    if (new Date() > new Date(user.code_expiration)) {
      return res.status(400).json({ message: 'Code expiré. Demandez un nouveau code.' });
    }
    if (user.code_verification !== String(code)) {
      return res.status(400).json({ message: 'Code incorrect.' });
    }

    await pool.execute(
      'UPDATE users SET email_verifie = TRUE, code_verification = NULL, code_expiration = NULL WHERE id = ?',
      [user.id]
    );

    res.json({ message: 'Email vérifié avec succès. Vous pouvez maintenant vous connecter.' });
  } catch (err) {
    next(err);
  }
}

async function resendVerificationCode(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email requis.' });

    const [rows] = await pool.execute(
      'SELECT id, prenom, email_verifie FROM users WHERE email = ?',
      [email]
    );
    if (rows.length === 0) {
      return res.json({ message: 'Si ce compte existe, un nouveau code a été envoyé.' });
    }

    const user = rows[0];
    if (user.email_verifie) {
      return res.status(400).json({ message: 'Cet email est déjà vérifié.' });
    }

    const newCode = String(Math.floor(100000 + Math.random() * 900000));
    const newExpiry = new Date(Date.now() + 10 * 60 * 1000);

    await pool.execute(
      'UPDATE users SET code_verification = ?, code_expiration = ? WHERE id = ?',
      [newCode, newExpiry, user.id]
    );

    try {
      await sendCodeVerificationEmail(email, user.prenom, newCode);
    } catch (e) {
      console.error('Erreur renvoi code:', e.message);
    }

    res.json({ message: 'Nouveau code envoyé.' });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    console.log('forgotPassword appelé pour:', req.body.email);
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email requis.' });
    }

    console.log('1. Recherche user...');
    const [rows] = await pool.execute('SELECT id, prenom FROM users WHERE email = ?', [email]);
    console.log('2. User trouvé:', !!rows[0]);
    // Toujours répondre 200 pour ne pas divulguer si l'email existe
    if (rows.length === 0) {
      return res.json({ message: 'Si cet email existe, vous recevrez un lien de réinitialisation.' });
    }

    const user = rows[0];
    const resetCode = String(Math.floor(100000 + Math.random() * 900000));
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // +10 min

    await pool.execute(
      'UPDATE users SET token_reset_password = ?, token_reset_expiry = ? WHERE id = ?',
      [resetCode, expiry, user.id]
    );

    try {
      console.log('3. Envoi code reset...');
      await sendPasswordResetCodeEmail(email, user.prenom, resetCode);
      console.log('4. Code envoyé !');
    } catch (emailErr) {
      console.error('Erreur envoi email reset:', emailErr.message);
    }

    res.json({ message: 'Si cet email existe, un code de réinitialisation a été envoyé.' });
  } catch (err) {
    console.error('ERREUR forgotPassword:', err.message);
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { email, code, nouveau_mot_de_passe } = req.body;

    if (!email || !code || !nouveau_mot_de_passe) {
      return res.status(400).json({ message: 'Email, code et nouveau mot de passe requis.' });
    }
    if (nouveau_mot_de_passe.length < 8) {
      return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caractères.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, token_reset_password, token_reset_expiry FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: 'Aucun compte trouvé avec cet email.' });
    }

    const user = rows[0];

    if (!user.token_reset_password) {
      return res.status(400).json({ message: 'Aucune demande de réinitialisation active.' });
    }
    if (new Date() > new Date(user.token_reset_expiry)) {
      return res.status(400).json({ message: 'Code expiré. Veuillez refaire une demande.' });
    }
    if (user.token_reset_password !== String(code)) {
      return res.status(400).json({ message: 'Code incorrect.' });
    }

    const hashedPassword = await bcrypt.hash(nouveau_mot_de_passe, 12);
    await pool.execute(
      'UPDATE users SET mot_de_passe = ?, token_reset_password = NULL, token_reset_expiry = NULL WHERE id = ?',
      [hashedPassword, user.id]
    );

    res.json({ message: 'Mot de passe réinitialisé avec succès.' });
  } catch (err) {
    next(err);
  }
}

async function refreshToken(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token requis.' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET);
    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [decoded.id]);

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Utilisateur introuvable.' });
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(rows[0]);
    res.json({ accessToken, refreshToken: newRefreshToken });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Refresh token invalide ou expiré.' });
    }
    next(err);
  }
}

async function refreshRole(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' });

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(rows[0]);
    res.json({ accessToken, refreshToken: newRefreshToken });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, logout, verifyEmail, resendVerificationCode, forgotPassword, resetPassword, refreshToken, refreshRole };
