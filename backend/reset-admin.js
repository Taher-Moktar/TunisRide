require('dotenv').config();
const bcrypt = require('bcryptjs');
const { randomUUID: uuidv4 } = require('crypto');

// Connexion directe à MySQL sans pool
const mysql = require('mysql2/promise');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@tunisride.tn';
const ADMIN_PASSWORD = process.env.ADMIN_DEFAULT_PASSWORD;

if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  console.error('❌ Définir ADMIN_DEFAULT_PASSWORD (12 caractères minimum) dans backend/.env');
  process.exit(1);
}

async function resetAdmin() {
  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'tunisride',
      port: process.env.DB_PORT || 3306
    });

    console.log('✅ Connexion MySQL OK');

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    const [existing] = await conn.execute(
      'SELECT id FROM users WHERE email = ?',
      [ADMIN_EMAIL]
    );

    if (existing.length > 0) {
      await conn.execute(
        `UPDATE users SET
          mot_de_passe = ?,
          role = 'admin',
          statut = 'actif',
          email_verifie = TRUE,
          token_verification = NULL,
          token_reset_password = NULL
         WHERE email = ?`,
        [hashedPassword, ADMIN_EMAIL]
      );
      console.log('✅ Admin réinitialisé avec succès');
    } else {
      const adminId = uuidv4();
      await conn.execute(
        `INSERT INTO users
          (id, nom, prenom, email, mot_de_passe, role, statut, email_verifie)
         VALUES (?, 'Admin', 'TunisRide', ?, ?, 'admin', 'actif', TRUE)`,
        [adminId, ADMIN_EMAIL, hashedPassword]
      );
      console.log('✅ Admin créé avec succès');
    }

    console.log('');
    console.log('═══════════════════════════════════');
    console.log('  Identifiants administrateur :');
    console.log(`  Email    : ${ADMIN_EMAIL}`);
    console.log('  Password : (valeur de ADMIN_DEFAULT_PASSWORD dans .env)');
    console.log('═══════════════════════════════════');
  } catch (err) {
    console.error('❌ Erreur reset-admin:', err.message);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

resetAdmin();
