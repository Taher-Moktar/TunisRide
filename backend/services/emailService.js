const transporter = require('../config/mailer');

// ═══════════════════════════════════════════════════════════════
//  BLOCS RÉUTILISABLES
// ═══════════════════════════════════════════════════════════════

const MAIL_FROM = process.env.MAIL_FROM || 'your_email@gmail.com';
const FRONTEND  = process.env.FRONTEND_URL || 'http://localhost:3000';

function emailHeader(tagline = 'Covoiturage en Tunisie') {
  return `
  <tr>
    <td bgcolor="#1A2E4A" style="border-radius:16px 16px 0 0;padding:36px 40px;text-align:center">
      <span style="display:inline-block;background:#00B894;color:#ffffff;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;padding:5px 14px;border-radius:20px">
        TUNISRIDE
      </span>
      <p style="color:#ffffff;font-family:Arial,sans-serif;font-size:24px;font-weight:900;margin:12px 0 4px;letter-spacing:-0.3px">
        Votre application de covoiturage
      </p>
      <p style="color:#7a9abf;font-family:Arial,sans-serif;font-size:13px;margin:0">${tagline}</p>
    </td>
  </tr>`;
}

function emailFooter() {
  const year = new Date().getFullYear();
  return `
  <tr>
    <td bgcolor="#1A2E4A" style="border-radius:0 0 16px 16px;padding:28px 40px;text-align:center">
      <p style="color:#4a6a8a;font-family:Arial,sans-serif;font-size:12px;margin:0 0 6px">
        &copy; ${year} TunisRide &middot; Tous droits r&eacute;serv&eacute;s
      </p>
      <p style="color:#3a5a7a;font-family:Arial,sans-serif;font-size:11px;margin:0">
        Cet email a &eacute;t&eacute; envoy&eacute; automatiquement &mdash; merci de ne pas y r&eacute;pondre.
      </p>
    </td>
  </tr>`;
}

function buildEmail(headerTagline, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
</head>
<body style="margin:0;padding:0;background:#eef2f7;font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f7;padding:40px 16px">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
        ${emailHeader(headerTagline)}
        <tr>
          <td bgcolor="#ffffff" style="padding:44px 40px;border-left:1px solid #dce4ef;border-right:1px solid #dce4ef">
            ${bodyHtml}
          </td>
        </tr>
        ${emailFooter()}
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function btn(url, label, color = '#00B894') {
  return `
  <table cellpadding="0" cellspacing="0" align="center" style="margin:32px auto">
    <tr>
      <td style="border-radius:10px;background:${color}">
        <a href="${url}"
           style="display:inline-block;padding:15px 36px;color:#ffffff;font-family:Arial,sans-serif;font-weight:700;font-size:15px;text-decoration:none;letter-spacing:0.3px">
          ${label}
        </a>
      </td>
    </tr>
  </table>`;
}

function infoBox(rows, borderColor = '#00B894') {
  const rowsHtml = rows.map(([k, v]) => `
    <tr>
      <td style="padding:6px 0;color:#4a5568;font-family:Arial,sans-serif;font-size:14px;font-weight:700;width:130px;vertical-align:top">${k}&nbsp;</td>
      <td style="padding:6px 0;color:#2d3748;font-family:Arial,sans-serif;font-size:14px;vertical-align:top">${v}</td>
    </tr>`).join('');

  return `
  <table cellpadding="0" cellspacing="0" width="100%"
    style="background:#f0fdf9;border-left:4px solid ${borderColor};border-radius:0 10px 10px 0;padding:20px 24px;margin:20px 0">
    <tr><td>
      <table cellpadding="0" cellspacing="0" width="100%">${rowsHtml}</table>
    </td></tr>
  </table>`;
}

function divider() {
  return `<tr><td style="border-top:1px solid #e8ecf4;margin:24px 0;display:block;height:1px;font-size:0">&nbsp;</td></tr>`;
}

async function sendEmail(to, subject, html) {
  return transporter.sendMail({
    from: `"TunisRide" <${MAIL_FROM}>`,
    to,
    subject,
    html
  });
}

// ═══════════════════════════════════════════════════════════════
//  1. VÉRIFICATION EMAIL
// ═══════════════════════════════════════════════════════════════

async function sendVerificationEmail(email, nom, token) {
  const url = `${FRONTEND}/verify-email/${token}`;

  const body = `
    <h2 style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:22px;margin:0 0 16px">
      Bienvenue sur TunisRide, ${nom}&nbsp;!
    </h2>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Merci de vous &ecirc;tre inscrit(e). Pour activer votre compte et commencer &agrave; voyager
      entre les 24 gouvernorats tunisiens, veuillez confirmer votre adresse email.
    </p>

    ${btn(url, 'V&eacute;rifier mon email')}

    <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:13px;text-align:center;margin:0">
      Ce lien est valable pendant <strong>24 heures</strong>.
    </p>

    <table cellpadding="0" cellspacing="0" width="100%" style="margin-top:36px">
      <tr>
        <td style="background:#f8fafd;border-radius:10px;padding:20px 24px">
          <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:12px;margin:0;line-height:1.6">
            Si le bouton ne fonctionne pas, copiez-collez ce lien dans votre navigateur&nbsp;:<br>
            <span style="color:#00B894;word-break:break-all">${url}</span>
          </p>
          <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:12px;margin:12px 0 0">
            Si vous n'avez pas cr&eacute;&eacute; de compte, ignorez simplement cet email.
          </p>
        </td>
      </tr>
    </table>`;

  return sendEmail(email, 'TunisRide — Confirmez votre adresse email', buildEmail('Confirmation de votre compte', body));
}

// ═══════════════════════════════════════════════════════════════
//  2. RESET MOT DE PASSE
// ═══════════════════════════════════════════════════════════════

async function sendPasswordResetEmail(email, nom, token) {
  const url = `${FRONTEND}/reset-password/${token}`;

  const body = `
    <h2 style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:22px;margin:0 0 16px">
      R&eacute;initialisation du mot de passe
    </h2>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 8px">
      Bonjour <strong>${nom}</strong>,
    </p>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Vous avez demand&eacute; &agrave; r&eacute;initialiser votre mot de passe. Cliquez sur le bouton
      ci-dessous pour choisir un nouveau mot de passe.
    </p>

    ${btn(url, 'R&eacute;initialiser mon mot de passe', '#1A2E4A')}

    <table cellpadding="0" cellspacing="0" width="100%" style="margin-top:8px">
      <tr>
        <td style="background:#fff8f0;border-left:4px solid #f59e0b;border-radius:0 10px 10px 0;padding:16px 20px">
          <p style="color:#92400e;font-family:Arial,sans-serif;font-size:13px;margin:0;font-weight:700">
            Attention &mdash; Ce lien expire dans 1 heure.
          </p>
        </td>
      </tr>
    </table>

    <table cellpadding="0" cellspacing="0" width="100%" style="margin-top:20px">
      <tr>
        <td style="background:#f8fafd;border-radius:10px;padding:20px 24px">
          <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:12px;margin:0;line-height:1.6">
            Si vous n'avez pas demand&eacute; &agrave; r&eacute;initialiser votre mot de passe, ignorez cet email.
            Votre compte reste s&eacute;curis&eacute; et aucune modification ne sera apport&eacute;e.
          </p>
          <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:12px;margin:10px 0 0">
            Lien direct&nbsp;: <span style="color:#1A2E4A;word-break:break-all">${url}</span>
          </p>
        </td>
      </tr>
    </table>`;

  return sendEmail(email, 'TunisRide — Réinitialisation de votre mot de passe', buildEmail('Sécurité de votre compte', body));
}

// ═══════════════════════════════════════════════════════════════
//  3. CONFIRMATION RÉSERVATION — PASSAGER
// ═══════════════════════════════════════════════════════════════

async function sendReservationEmailPassager(passagerEmail, passagerNom, conducteur, trajet, qrCodeBase64) {
  const whatsapp = `https://wa.me/216${conducteur.telephone}?text=${encodeURIComponent(`Bonjour, je suis votre passager sur TunisRide pour le trajet ${trajet.depart} → ${trajet.arrivee}`)}`;
  const dashUrl  = `${FRONTEND}/profil`;

  const qrSection = qrCodeBase64 ? `
    <table cellpadding="0" cellspacing="0" align="center" width="100%" style="margin:28px 0">
      <tr>
        <td align="center" style="background:#f8fafd;border-radius:14px;padding:28px;border:2px dashed #00B894">
          <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:14px;font-weight:700;margin:0 0 16px">
            Votre QR Code de r&eacute;servation
          </p>
          <img src="cid:qrcode" alt="QR Code" width="180" height="180"
               style="display:block;margin:0 auto;border-radius:8px" />
          <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:12px;margin:14px 0 0">
            Pr&eacute;sentez ce QR code au conducteur lors du trajet
          </p>
        </td>
      </tr>
    </table>` : '';

  const body = `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px">
      <tr>
        <td style="background:#f0fdf9;border-radius:10px;padding:18px 22px">
          <span style="background:#00B894;color:#fff;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;padding:3px 10px;border-radius:12px">
            R&eacute;servation confirm&eacute;e
          </span>
          <p style="color:#065f46;font-family:Arial,sans-serif;font-size:16px;font-weight:700;margin:10px 0 0">
            Bonjour ${passagerNom}, votre trajet est r&eacute;serv&eacute; !
          </p>
        </td>
      </tr>
    </table>

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 8px">
      Retrouvez ci-dessous tous les d&eacute;tails de votre r&eacute;servation.
    </p>

    <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:15px;font-weight:700;margin:24px 0 8px">
      Votre conducteur
    </p>
    ${infoBox([
      ['Conducteur', `${conducteur.prenom} ${conducteur.nom}`],
      ['T&eacute;l&eacute;phone', `+216 ${conducteur.telephone}`],
      ['Note', `${conducteur.note_moyenne || 'Nouveau'} / 5`],
      ['V&eacute;hicule', `${conducteur.marque} ${conducteur.modele} &mdash; ${conducteur.couleur}`],
      ['Plaque', conducteur.plaque || '&mdash;']
    ])}

    <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:15px;font-weight:700;margin:24px 0 8px">
      D&eacute;tails du trajet
    </p>
    ${infoBox([
      ['D&eacute;part', trajet.depart],
      ['Arriv&eacute;e', trajet.arrivee],
      ['Date', trajet.date],
      ['Heure', trajet.heure],
      ['Prix', `<strong>${trajet.prix} TND</strong>`]
    ], '#1A2E4A')}

    ${qrSection}

    <table cellpadding="0" cellspacing="0" align="center" style="margin:24px auto">
      <tr>
        <td style="border-radius:10px;background:#00B894;padding-right:0">
          <a href="tel:+216${conducteur.telephone}"
             style="display:inline-block;padding:13px 22px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            Appeler le conducteur
          </a>
        </td>
        <td width="10"></td>
        <td style="border-radius:10px;background:#25D366">
          <a href="${whatsapp}"
             style="display:inline-block;padding:13px 22px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            WhatsApp
          </a>
        </td>
        <td width="10"></td>
        <td style="border-radius:10px;background:#1A2E4A">
          <a href="${dashUrl}"
             style="display:inline-block;padding:13px 22px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            Voir ma r&eacute;servation
          </a>
        </td>
      </tr>
    </table>`;

  const mailOptions = {
    from: `"TunisRide" <${MAIL_FROM}>`,
    to:   passagerEmail,
    subject: 'TunisRide — Votre réservation est confirmée !',
    html: buildEmail('R&eacute;servation confirm&eacute;e', body)
  };

  if (qrCodeBase64) {
    mailOptions.attachments = [{
      filename: 'qr-reservation.png',
      content:  qrCodeBase64.split('base64,')[1],
      encoding: 'base64',
      cid:      'qrcode'
    }];
  }

  return transporter.sendMail(mailOptions);
}

// ═══════════════════════════════════════════════════════════════
//  4. NOTIFICATION RÉSERVATION — CONDUCTEUR
// ═══════════════════════════════════════════════════════════════

async function sendReservationEmailConducteur(conducteurEmail, conducteurNom, passager, trajet) {
  const whatsapp  = `https://wa.me/216${passager.telephone}?text=${encodeURIComponent(`Bonjour ${passager.prenom}, je suis votre conducteur sur TunisRide`)}`;
  const chatUrl   = `${FRONTEND}/chat/${trajet.id}`;
  const dashUrl   = `${FRONTEND}/profil`;

  const body = `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px">
      <tr>
        <td style="background:#eff6ff;border-radius:10px;padding:18px 22px">
          <span style="background:#1A2E4A;color:#fff;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;padding:3px 10px;border-radius:12px">
            Nouveau passager
          </span>
          <p style="color:#1e3a5f;font-family:Arial,sans-serif;font-size:16px;font-weight:700;margin:10px 0 0">
            Bonjour ${conducteurNom}, un passager a rejoint votre trajet !
          </p>
        </td>
      </tr>
    </table>

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 8px">
      Un nouveau passager a r&eacute;serv&eacute; une place sur votre trajet. Voici ses informations.
    </p>

    <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:15px;font-weight:700;margin:24px 0 8px">
      Informations passager
    </p>
    ${infoBox([
      ['Passager', `${passager.prenom} ${passager.nom}`],
      ['T&eacute;l&eacute;phone', `+216 ${passager.telephone}`],
      ['Note moyenne', passager.note_moyenne ? `${passager.note_moyenne} / 5` : 'Nouveau passager']
    ])}

    <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:15px;font-weight:700;margin:24px 0 8px">
      Votre trajet
    </p>
    ${infoBox([
      ['D&eacute;part', trajet.depart],
      ['Arriv&eacute;e', trajet.arrivee],
      ['Date', trajet.date],
      ['Heure', trajet.heure],
      ['Places restantes', `${trajet.places_disponibles || '?'}`]
    ], '#1A2E4A')}

    <table cellpadding="0" cellspacing="0" align="center" style="margin:24px auto">
      <tr>
        <td style="border-radius:10px;background:#00B894">
          <a href="tel:+216${passager.telephone}"
             style="display:inline-block;padding:13px 20px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            Appeler
          </a>
        </td>
        <td width="8"></td>
        <td style="border-radius:10px;background:#25D366">
          <a href="${whatsapp}"
             style="display:inline-block;padding:13px 20px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            WhatsApp
          </a>
        </td>
        <td width="8"></td>
        <td style="border-radius:10px;background:#1A2E4A">
          <a href="${chatUrl}"
             style="display:inline-block;padding:13px 20px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            Chat interne
          </a>
        </td>
      </tr>
    </table>`;

  return sendEmail(conducteurEmail, 'TunisRide — Nouveau passager sur votre trajet', buildEmail('Nouvelle r&eacute;servation', body));
}

// ═══════════════════════════════════════════════════════════════
//  5. RAPPEL 2H / 30MIN
// ═══════════════════════════════════════════════════════════════

async function sendRappelEmail(email, nom, trajet, type) {
  const is2h    = type === '2h';
  const duree   = is2h ? '2 heures' : '30 minutes';
  const urgence = is2h ? '' : 'URGENT — ';
  const color   = is2h ? '#f59e0b' : '#ef4444';
  const dashUrl = `${FRONTEND}/trajets`;

  const body = `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px">
      <tr>
        <td style="background:${is2h ? '#fffbeb' : '#fef2f2'};border-radius:10px;padding:18px 22px;border-left:4px solid ${color}">
          <p style="color:${is2h ? '#92400e' : '#991b1b'};font-family:Arial,sans-serif;font-size:16px;font-weight:700;margin:0">
            ${urgence}Votre trajet commence dans ${duree}&nbsp;!
          </p>
        </td>
      </tr>
    </table>

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Bonjour <strong>${nom}</strong>, c'est l'heure de vous pr&eacute;parer.
      ${is2h ? 'Pensez &agrave; &ecirc;tre au point de rendez-vous &agrave; l\'heure.' : 'D&eacute;partez maintenant pour &ecirc;tre au point de rendez-vous &agrave; temps !'}
    </p>

    <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:15px;font-weight:700;margin:0 0 8px">
      D&eacute;tails du trajet
    </p>
    ${infoBox([
      ['D&eacute;part', trajet.depart],
      ['Arriv&eacute;e', trajet.arrivee],
      ['Heure', `<strong style="color:${color}">${trajet.heure}</strong>`],
      ['Date', trajet.date],
      trajet.telephone ? ['Contact', `+216 ${trajet.telephone}`] : null
    ].filter(Boolean), color)}

    ${btn(dashUrl, 'Voir le trajet', color)}

    <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:13px;text-align:center;margin:0">
      Bonne route et bon voyage sur TunisRide !
    </p>`;

  const subject = is2h
    ? 'TunisRide — Rappel : votre trajet démarre dans 2 heures'
    : 'TunisRide — URGENT : départ dans 30 minutes !';

  return sendEmail(email, subject, buildEmail(urgence + 'Rappel de trajet', body));
}

// ═══════════════════════════════════════════════════════════════
//  6. ALERTE SOS — ADMIN
// ═══════════════════════════════════════════════════════════════

async function sendSOSEmailAdmin(user, position, trajet, message, conducteur = null) {
  const mapsLink = position
    ? `https://maps.google.com?q=${position.lat},${position.lng}`
    : null;

  const body = `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:28px">
      <tr>
        <td style="background:#ef4444;border-radius:10px;padding:22px;text-align:center">
          <p style="color:#ffffff;font-family:Arial,sans-serif;font-size:22px;font-weight:900;margin:0;letter-spacing:1px">
            ALERTE SOS
          </p>
          <p style="color:#fca5a5;font-family:Arial,sans-serif;font-size:14px;margin:8px 0 0">
            Un utilisateur a d&eacute;clench&eacute; une alerte SOS &mdash; intervention imm&eacute;diate requise
          </p>
        </td>
      </tr>
    </table>

    <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:15px;font-weight:700;margin:0 0 8px">
      Utilisateur en danger
    </p>
    ${infoBox([
      ['Nom', `<strong>${user.prenom} ${user.nom}</strong>`],
      ['T&eacute;l&eacute;phone', `<a href="tel:+216${user.telephone}" style="color:#ef4444;font-weight:700">+216 ${user.telephone}</a>`],
      ['Email', user.email || '&mdash;']
    ], '#ef4444')}

    <table cellpadding="0" cellspacing="0" align="center" style="margin:16px auto 24px">
      <tr>
        <td style="border-radius:10px;background:#991b1b;padding-right:0">
          <a href="tel:197" style="display:inline-block;padding:12px 20px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            Appeler Police 197
          </a>
        </td>
        <td width="10"></td>
        <td style="border-radius:10px;background:#1d4ed8">
          <a href="tel:190" style="display:inline-block;padding:12px 20px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            Appeler SAMU 190
          </a>
        </td>
        ${user.telephone ? `<td width="10"></td>
        <td style="border-radius:10px;background:#ef4444">
          <a href="tel:+216${user.telephone}" style="display:inline-block;padding:12px 20px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            Appeler l'utilisateur
          </a>
        </td>` : ''}
      </tr>
    </table>

    ${conducteur ? `
    <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:15px;font-weight:700;margin:24px 0 8px">
      Conducteur &amp; V&eacute;hicule
    </p>
    ${infoBox([
      ['Conducteur', `${conducteur.prenom} ${conducteur.nom}`],
      ['T&eacute;l&eacute;phone', conducteur.telephone ? `<a href="tel:+216${conducteur.telephone}" style="color:#ef4444;font-weight:700">+216 ${conducteur.telephone}</a>` : '&mdash;'],
      ['V&eacute;hicule', `${conducteur.marque_voiture || ''} ${conducteur.couleur_voiture || ''}`.trim() || '&mdash;'],
      ['Plaque', `<strong style="font-size:16px;letter-spacing:2px">${conducteur.numero_plaque || 'Non disponible'}</strong>`]
    ], '#ef4444')}` : ''}

    ${trajet ? `
    <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:15px;font-weight:700;margin:24px 0 8px">
      Trajet en cours
    </p>
    ${infoBox([
      ['Trajet', `${trajet.depart} &rarr; ${trajet.arrivee}`],
      ['Date', trajet.date || '&mdash;'],
      ['Heure', trajet.heure || '&mdash;']
    ], '#ef4444')}` : ''}

    ${mapsLink ? `
    <table cellpadding="0" cellspacing="0" align="center" style="margin:20px auto">
      <tr>
        <td style="border-radius:10px;background:#1A2E4A">
          <a href="${mapsLink}"
             style="display:inline-block;padding:14px 28px;color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:14px;text-decoration:none">
            Voir la position GPS sur la carte
          </a>
        </td>
      </tr>
    </table>` : ''}

    ${message ? `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin:16px 0">
      <tr>
        <td style="background:#fef2f2;border-left:4px solid #ef4444;border-radius:0 10px 10px 0;padding:16px 20px">
          <p style="color:#7f1d1d;font-family:Arial,sans-serif;font-size:14px;font-weight:700;margin:0 0 4px">Message de l'utilisateur :</p>
          <p style="color:#991b1b;font-family:Arial,sans-serif;font-size:14px;margin:0">"${message}"</p>
        </td>
      </tr>
    </table>` : ''}

    <table cellpadding="0" cellspacing="0" width="100%" style="margin-top:28px">
      <tr>
        <td style="background:#fef2f2;border-radius:10px;padding:18px 22px;border:2px solid #ef4444">
          <p style="color:#991b1b;font-family:Arial,sans-serif;font-size:14px;font-weight:700;margin:0">
            Veuillez contacter cet utilisateur imm&eacute;diatement et prendre les mesures n&eacute;cessaires.
          </p>
        </td>
      </tr>
    </table>`;

  const adminEmail = process.env.ADMIN_EMAIL || MAIL_FROM;
  return sendEmail(adminEmail, '⚠ TunisRide — ALERTE SOS URGENTE', buildEmail('ALERTE SOS', body));
}

// ═══════════════════════════════════════════════════════════════
//  7. PARTAGE DE TRAJET
// ═══════════════════════════════════════════════════════════════

async function sendPartageTrajetEmail(emailProche, nomProche, reservation, conducteur, trajet, token) {
  const lienSuivi = `${FRONTEND}/partage/${token}`;

  const body = `
    <h2 style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:20px;margin:0 0 16px">
      Bonjour ${nomProche},
    </h2>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Un(e) proche partage son trajet TunisRide avec vous pour votre tranquillit&eacute; d'esprit.
      Vous pouvez suivre son trajet en temps r&eacute;el via le lien ci-dessous.
    </p>

    <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:15px;font-weight:700;margin:0 0 8px">
      D&eacute;tails du trajet
    </p>
    ${infoBox([
      ['Trajet', `${trajet.depart} &rarr; ${trajet.arrivee}`],
      ['Date', trajet.date],
      ['Heure', trajet.heure],
      ['Conducteur', `${conducteur.prenom} ${conducteur.nom}`],
      ['V&eacute;hicule', `${conducteur.marque} ${conducteur.couleur} &mdash; ${conducteur.plaque}`]
    ])}

    ${btn(lienSuivi, 'Suivre le trajet en temps r&eacute;el')}

    <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:12px;text-align:center;margin:0">
      Lien de suivi&nbsp;: <span style="color:#00B894;word-break:break-all">${lienSuivi}</span>
    </p>`;

  return sendEmail(emailProche, 'TunisRide — Suivi de trajet partagé', buildEmail('Suivi de trajet en temps r&eacute;el', body));
}

// ═══════════════════════════════════════════════════════════════
//  8. AVERTISSEMENT CONDUCTEUR (suite à signalement)
// ═══════════════════════════════════════════════════════════════

async function sendAvertissementConducteurEmail(email, prenom, raison) {
  const raisonLabels = {
    dangereux: 'Conduite dangereuse',
    retard: 'Retard important',
    irresponsable: 'Comportement irrespectueux',
    harcelement: 'Harcèlement',
    prix_different: 'Prix différent du convenu',
    arnaque: 'Arnaque'
  };

  const body = `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px">
      <tr>
        <td style="background:#fff8f0;border-radius:10px;padding:18px 22px;border-left:4px solid #f59e0b">
          <span style="background:#f59e0b;color:#fff;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;padding:3px 10px;border-radius:12px">
            Avertissement officiel
          </span>
          <p style="color:#92400e;font-family:Arial,sans-serif;font-size:16px;font-weight:700;margin:10px 0 0">
            Bonjour ${prenom}, votre compte fait l'objet d'un signalement.
          </p>
        </td>
      </tr>
    </table>

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 16px">
      Un passager a signal&eacute; un probl&egrave;me concernant un de vos trajets.
      L'&eacute;quipe TunisRide a examin&eacute; ce signalement et vous adresse cet avertissement officiel.
    </p>

    ${infoBox([
      ['Motif', raisonLabels[raison] || raison],
      ['Cons&eacute;quence', 'Avertissement officiel enregistr&eacute;']
    ], '#f59e0b')}

    <table cellpadding="0" cellspacing="0" width="100%" style="margin:16px 0">
      <tr>
        <td style="background:#fff8f0;border-left:4px solid #f59e0b;border-radius:0 10px 10px 0;padding:16px 20px">
          <p style="color:#92400e;font-family:Arial,sans-serif;font-size:14px;font-weight:700;margin:0 0 6px">
            Attention &mdash; En cas de r&eacute;cidive
          </p>
          <p style="color:#78350f;font-family:Arial,sans-serif;font-size:13px;margin:0;line-height:1.6">
            De nouveaux signalements pourront entra&icirc;ner la suspension ou le blocage d&eacute;finitif de votre compte.
            Nous vous invitons &agrave; respecter scrupuleusement les r&egrave;gles de la plateforme.
          </p>
        </td>
      </tr>
    </table>

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;margin:16px 0 0">
      Pour toute question, contactez notre &eacute;quipe&nbsp;:
      <a href="mailto:support@tunisride.tn" style="color:#00B894;font-weight:700">support@tunisride.tn</a>
    </p>`;

  return sendEmail(email, 'TunisRide — Avertissement officiel sur votre compte', buildEmail('Avertissement conducteur', body));
}

// ═══════════════════════════════════════════════════════════════
//  9. SUSPENSION COMPTE CONDUCTEUR
// ═══════════════════════════════════════════════════════════════

async function sendSuspensionConducteurEmail(email, prenom) {
  const body = `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px">
      <tr>
        <td style="background:#fef2f2;border-radius:10px;padding:18px 22px;border-left:4px solid #ef4444">
          <span style="background:#ef4444;color:#fff;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;padding:3px 10px;border-radius:12px">
            Compte suspendu
          </span>
          <p style="color:#991b1b;font-family:Arial,sans-serif;font-size:16px;font-weight:700;margin:10px 0 0">
            Bonjour ${prenom}, votre compte a &eacute;t&eacute; suspendu.
          </p>
        </td>
      </tr>
    </table>

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 16px">
      Suite &agrave; plusieurs signalements valid&eacute;s par notre &eacute;quipe, votre compte TunisRide a &eacute;t&eacute;
      <strong style="color:#ef4444">suspendu temporairement</strong>.
    </p>

    ${infoBox([
      ['Statut', '<strong style="color:#ef4444">Suspendu</strong>'],
      ['Raison', 'Signalements multiples valid&eacute;s'],
      ['Dur&eacute;e', 'Jusqu\'&agrave; r&eacute;vision par l\'administration']
    ], '#ef4444')}

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;margin:16px 0">
      Vous ne pouvez plus cr&eacute;er de trajets ni effectuer de r&eacute;servations pendant cette p&eacute;riode.
      Si vous pensez que cette d&eacute;cision est injuste, vous pouvez contacter notre support.
    </p>

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;margin:0">
      Contact support&nbsp;:
      <a href="mailto:support@tunisride.tn" style="color:#00B894;font-weight:700">support@tunisride.tn</a>
    </p>`;

  return sendEmail(email, 'TunisRide — Votre compte a été suspendu', buildEmail('Suspension de compte', body));
}

// ═══════════════════════════════════════════════════════════════
//  10. BLOCAGE DÉFINITIF COMPTE
// ═══════════════════════════════════════════════════════════════

async function sendBlocageConducteurEmail(email, prenom) {
  const body = `
    <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px">
      <tr>
        <td style="background:#1A2E4A;border-radius:10px;padding:18px 22px">
          <span style="background:#ef4444;color:#fff;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;padding:3px 10px;border-radius:12px">
            Compte bloqué définitivement
          </span>
          <p style="color:#ffffff;font-family:Arial,sans-serif;font-size:16px;font-weight:700;margin:10px 0 0">
            Bonjour ${prenom}, votre acc&egrave;s &agrave; TunisRide a &eacute;t&eacute; r&eacute;voqu&eacute;.
          </p>
        </td>
      </tr>
    </table>

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 16px">
      Apr&egrave;s examen de votre dossier, l'&eacute;quipe TunisRide a pris la d&eacute;cision de
      <strong style="color:#ef4444">bloquer d&eacute;finitivement</strong> votre compte suite &agrave; des violations
      r&eacute;p&eacute;t&eacute;es des conditions d'utilisation de la plateforme.
    </p>

    <div style="background:#fef2f2;border:2px solid #ef4444;border-radius:12px;padding:20px;margin:0 0 20px">
      <p style="color:#dc2626;font-family:Arial,sans-serif;font-size:14px;margin:0;font-weight:700">
        Cette d&eacute;cision est d&eacute;finitive et irr&eacute;versible.
      </p>
      <p style="color:#ef4444;font-family:Arial,sans-serif;font-size:13px;margin:8px 0 0;line-height:1.6">
        Votre compte ne peut plus &ecirc;tre r&eacute;activ&eacute;. Toute tentative de cr&eacute;ation d'un nouveau compte
        avec les m&ecirc;mes informations sera automatiquement refus&eacute;e.
      </p>
    </div>

    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;margin:0">
      Pour toute r&eacute;clamation&nbsp;:
      <a href="mailto:support@tunisride.tn" style="color:#00B894;font-weight:700">support@tunisride.tn</a>
    </p>`;

  return sendEmail(email, 'TunisRide — Votre compte a été bloqué définitivement', buildEmail('Blocage définitif de compte', body));
}

// ═══════════════════════════════════════════════════════════════
//  SUPPRESSION COMPTE
// ═══════════════════════════════════════════════════════════════

async function sendAccountDeletedEmail(email, prenom) {
  const body = `
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Bonjour <strong style="color:#1A2E4A">${prenom}</strong>,
    </p>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 16px">
      Nous vous informons que votre compte TunisRide a &eacute;t&eacute; <strong style="color:#ef4444">supprim&eacute; d&eacute;finitivement</strong> par l'administrateur de la plateforme.
    </p>
    <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:20px;margin:0 0 24px">
      <p style="color:#dc2626;font-family:Arial,sans-serif;font-size:14px;margin:0;font-weight:600">
        ⚠️ Toutes vos données ont été supprimées
      </p>
      <p style="color:#ef4444;font-family:Arial,sans-serif;font-size:13px;margin:8px 0 0;line-height:1.6">
        Vos informations personnelles, vos trajets, vos r&eacute;servations et votre historique ont &eacute;t&eacute; effac&eacute;s de nos serveurs. Cette action est irr&eacute;versible.
      </p>
    </div>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Si vous souhaitez &agrave; nouveau utiliser TunisRide, vous pouvez cr&eacute;er un nouveau compte &agrave; tout moment.
    </p>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;margin:0 0 20px">
      Pour toute r&eacute;clamation ou question, contactez notre &eacute;quipe support&nbsp;:
      <a href="mailto:support@tunisride.tn" style="color:#00B894;font-weight:700">support@tunisride.tn</a>
    </p>`;

  return sendEmail(email, 'TunisRide — Votre compte a été supprimé', buildEmail('Notification de suppression de compte', body));
}

// ═══════════════════════════════════════════════════════════════
//  EMAIL RÉSERVATION ACCEPTÉE (passager)
// ═══════════════════════════════════════════════════════════════

async function sendReservationAcceptedEmail(email, prenom, conducteurInfo, trajetInfo, qrBase64) {
  const whatsapp = conducteurInfo.telephone
    ? `https://wa.me/${conducteurInfo.telephone.replace(/\D/g, '')}?text=Bonjour%20${encodeURIComponent(conducteurInfo.prenom)}%20!%20Je%20suis%20votre%20passager%20pour%20le%20trajet%20${encodeURIComponent(trajetInfo.depart)}%20→%20${encodeURIComponent(trajetInfo.arrivee)}.`
    : null;

  const body = `
    <h2 style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:22px;margin:0 0 8px">
      Réservation confirmée ! ✅
    </h2>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Bonjour <strong>${prenom}</strong>, votre réservation a été <strong style="color:#00B894">acceptée</strong> par le conducteur.
    </p>
    ${infoBox([
      ['Trajet', `${trajetInfo.depart} → ${trajetInfo.arrivee}`],
      ['Date', `${trajetInfo.date} à ${trajetInfo.heure}`],
      ['Prix', `${trajetInfo.prix} TND`],
      ['Conducteur', `${conducteurInfo.prenom} ${conducteurInfo.nom}`],
      ['Voiture', `${conducteurInfo.marque || ''} ${conducteurInfo.couleur || ''} · ${conducteurInfo.plaque || ''}`],
      ['Téléphone', conducteurInfo.telephone || 'Non renseigné']
    ])}
    ${whatsapp ? btn(whatsapp, '💬 Contacter sur WhatsApp', '#25D366') : ''}
    ${qrBase64 ? `
    <div style="text-align:center;margin:24px 0">
      <p style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:14px;font-weight:700;margin:0 0 12px">Votre QR Code de réservation</p>
      <img src="${qrBase64}" alt="QR Code" style="width:160px;height:160px;border:1px solid #e2e8f0;border-radius:12px;padding:8px" />
      <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:12px;margin:8px 0 0">Présentez ce code au conducteur lors du départ</p>
    </div>` : ''}`;

  return sendEmail(email, 'TunisRide — Réservation confirmée !', buildEmail('Votre réservation est confirmée', body));
}

// ═══════════════════════════════════════════════════════════════
//  EMAIL RÉSERVATION REFUSÉE (passager)
// ═══════════════════════════════════════════════════════════════

async function sendReservationRefusedEmail(email, prenom, trajetInfo, raison) {
  const body = `
    <h2 style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:22px;margin:0 0 8px">
      Demande refusée
    </h2>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Bonjour <strong>${prenom}</strong>, votre demande de réservation pour le trajet <strong>${trajetInfo.depart} → ${trajetInfo.arrivee}</strong>
      le <strong>${trajetInfo.date} à ${trajetInfo.heure}</strong> n'a pas été acceptée.
    </p>
    ${raison ? `
    <div style="background:#fef2f2;border-left:4px solid #ef4444;border-radius:0 10px 10px 0;padding:16px 20px;margin:0 0 20px">
      <p style="color:#dc2626;font-family:Arial,sans-serif;font-size:14px;margin:0;font-weight:700">Raison communiquée</p>
      <p style="color:#ef4444;font-family:Arial,sans-serif;font-size:14px;margin:6px 0 0">${raison}</p>
    </div>` : ''}
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 16px">
      Ne vous découragez pas ! D'autres conducteurs proposent des trajets similaires.
    </p>
    ${btn(`${FRONTEND}/trajets`, 'Chercher un autre trajet')}`;

  return sendEmail(email, 'TunisRide — Demande de réservation refusée', buildEmail('Réservation non acceptée', body));
}

// ═══════════════════════════════════════════════════════════════
//  CODE VÉRIFICATION EMAIL (OTP 6 chiffres)
// ═══════════════════════════════════════════════════════════════

async function sendCodeVerificationEmail(email, prenom, code) {
  const body = `
    <h2 style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:22px;margin:0 0 16px">
      Bienvenue sur TunisRide, ${prenom}&nbsp;!
    </h2>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Pour activer votre compte, entrez le code de v&eacute;rification ci-dessous&nbsp;:
    </p>
    <table cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 24px">
      <tr>
        <td style="background:#1A2E4A;border-radius:12px;padding:20px 40px;text-align:center">
          <span style="font-family:monospace,Arial;font-size:36px;font-weight:900;letter-spacing:10px;color:#00B894">
            ${code}
          </span>
        </td>
      </tr>
    </table>
    <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:13px;text-align:center;margin:0">
      Ce code est valable pendant <strong>10 minutes</strong>.<br>
      Si vous n'avez pas cr&eacute;&eacute; de compte, ignorez cet email.
    </p>`;

  return sendEmail(email, 'Votre code de vérification TunisRide', buildEmail('Confirmation de votre compte', body));
}

// ═══════════════════════════════════════════════════════════════
//  CODE RESET MOT DE PASSE (OTP 6 chiffres)
// ═══════════════════════════════════════════════════════════════

async function sendPasswordResetCodeEmail(email, prenom, code) {
  const body = `
    <h2 style="color:#1A2E4A;font-family:Arial,sans-serif;font-size:22px;margin:0 0 16px">
      R&eacute;initialisation du mot de passe
    </h2>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 8px">
      Bonjour <strong>${prenom}</strong>,
    </p>
    <p style="color:#64748b;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;margin:0 0 20px">
      Utilisez ce code pour r&eacute;initialiser votre mot de passe&nbsp;:
    </p>
    <table cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 24px">
      <tr>
        <td style="background:#1A2E4A;border-radius:12px;padding:20px 40px;text-align:center">
          <span style="font-family:monospace,Arial;font-size:36px;font-weight:900;letter-spacing:10px;color:#00B894">
            ${code}
          </span>
        </td>
      </tr>
    </table>
    <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:16px">
      <tr>
        <td style="background:#fff8f0;border-left:4px solid #f59e0b;border-radius:0 10px 10px 0;padding:16px 20px">
          <p style="color:#92400e;font-family:Arial,sans-serif;font-size:13px;margin:0;font-weight:700">
            Ce code expire dans 10 minutes.
          </p>
        </td>
      </tr>
    </table>
    <p style="color:#94a3b8;font-family:Arial,sans-serif;font-size:12px;text-align:center;margin:0">
      Si vous n'avez pas demand&eacute; &agrave; r&eacute;initialiser votre mot de passe, ignorez cet email.
    </p>`;

  return sendEmail(email, 'TunisRide — Code de réinitialisation', buildEmail('Sécurité de votre compte', body));
}

// ═══════════════════════════════════════════════════════════════

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendCodeVerificationEmail,
  sendPasswordResetCodeEmail,
  sendReservationEmailPassager,
  sendReservationEmailConducteur,
  sendRappelEmail,
  sendSOSEmailAdmin,
  sendPartageTrajetEmail,
  sendAccountDeletedEmail,
  sendAvertissementConducteurEmail,
  sendSuspensionConducteurEmail,
  sendBlocageConducteurEmail,
  sendReservationAcceptedEmail,
  sendReservationRefusedEmail
};
