require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const transporter = require('../config/mailer');

async function sendTestEmail() {
  console.log('SMTP config:', {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER
  });

  try {
    const info = await transporter.sendMail({
      from: `TunisRide <your_email@gmail.com>`,
      to: 'your_email@gmail.com',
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
