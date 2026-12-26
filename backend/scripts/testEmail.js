require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const transporter = require('../config/mailer');

const MAIL_FROM = process.env.MAIL_FROM || process.env.SMTP_USER;
const MAIL_TO = process.argv[2] || MAIL_FROM; // usage : node scripts/testEmail.js [destinataire]

async function sendTestEmail() {
  console.log('SMTP config:', {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER
  });

  try {
    const info = await transporter.sendMail({
      from: `TunisRide <${MAIL_FROM}>`,
      to: MAIL_TO,
      subject: 'Test TunisRide',
      text: 'Email configuré !',
      html: '<p>Email configuré !</p>'
    });
    console.log('✅ Email envoyé :', info.messageId);
  } catch (err) {
    console.error('❌ Erreur envoi :', err.message);
  }
}

sendTestEmail();
