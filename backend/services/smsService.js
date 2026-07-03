/**
 * SMS Service — TunisRide
 * Utilise Twilio si les variables d'environnement sont configurées.
 * Sinon, logue le message (dev/test).
 *
 * Variables requises dans .env :
 *   TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
 *   TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
 *   TWILIO_PHONE_NUMBER=+1XXXXXXXXXX
 */

function getTwilio() {
  try {
    return require('twilio');
  } catch {
    return null;
  }
}

async function sendSMS(to, message) {
  const twilio = getTwilio();
  const sid   = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from  = process.env.TWILIO_PHONE_NUMBER;

  if (!twilio || !sid || !token || !from) {
    console.log('[SMS] Service non configuré — message simulé :');
    console.log(`  → To: ${to}`);
    console.log(`  → Message: ${message}`);
    return { simulated: true };
  }

  const client = twilio(sid, token);
  return client.messages.create({ body: message, from, to });
}

/**
 * Envoie un SMS d'alerte SOS au proche de confiance.
 * @param {string} telephoneProche   - numéro local tunisien (ex: "20123456")
 * @param {string} nomProche         - prénom du proche
 * @param {object} user              - { prenom, nom, telephone }
 * @param {object|null} conducteur   - { prenom, nom, telephone, marque_voiture, couleur_voiture, numero_plaque }
 * @param {object|null} position     - { lat, lng }
 */
async function sendSOSSMSProche(telephoneProche, nomProche, user, conducteur, position) {
  const heure = new Date().toLocaleTimeString('fr-TN', { hour: '2-digit', minute: '2-digit' });
  const positionText = position
    ? `Position GPS: https://maps.google.com?q=${position.lat},${position.lng}`
    : 'Position GPS non disponible';

  const conducteurText = conducteur
    ? `Conducteur: ${conducteur.prenom} ${conducteur.nom} (+216${conducteur.telephone}) | Vehicule: ${conducteur.marque_voiture || ''} ${conducteur.couleur_voiture || ''} | Plaque: ${conducteur.numero_plaque || 'N/A'}`
    : 'Informations conducteur non disponibles';

  const message = [
    `[URGENCE TUNISRIDE] ${heure}`,
    `${user.prenom} ${user.nom} a declenche une alerte SOS.`,
    positionText,
    conducteurText,
    `Contact: +216${user.telephone}`,
    'Appelez le 197 (Police) ou 190 (SAMU) si necessaire.'
  ].join('\n');

  // Numéro au format international tunisien
  const toNumber = telephoneProche.startsWith('+') ? telephoneProche : `+216${telephoneProche}`;

  return sendSMS(toNumber, message);
}

module.exports = { sendSMS, sendSOSSMSProche };
