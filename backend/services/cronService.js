const cron = require('node-cron');
const pool = require('../config/database');
const { sendRappelEmail } = require('./emailService');

function startCronJobs() {
  // Vérifier les rappels chaque minute
  cron.schedule('* * * * *', async () => {
    try {
      await envoyerRappels();
    } catch (err) {
      console.error('Erreur cron rappels:', err.message);
    }
  });

  console.log('Cron jobs démarrés.');
}

async function envoyerRappels() {
  const now = new Date();

  // Trajets dans 2h (intervalle: 1h55 - 2h05)
  const dans2h = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const dans2hMin = new Date(dans2h.getTime() - 5 * 60 * 1000);
  const dans2hMax = new Date(dans2h.getTime() + 5 * 60 * 1000);

  // Trajets dans 30min (intervalle: 25-35min)
  const dans30min = new Date(now.getTime() + 30 * 60 * 1000);
  const dans30minMin = new Date(dans30min.getTime() - 5 * 60 * 1000);
  const dans30minMax = new Date(dans30min.getTime() + 5 * 60 * 1000);

  await traiterRappels('2h', dans2hMin, dans2hMax);
  await traiterRappels('30min', dans30minMin, dans30minMax);
}

async function traiterRappels(type, dateMin, dateMax) {
  const [trajets] = await pool.execute(`
    SELECT t.*,
      gd.nom as depart, ga.nom as arrivee,
      u.email as conducteur_email, u.nom as conducteur_nom, u.prenom as conducteur_prenom
    FROM trajets t
    JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
    JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
    JOIN users u ON t.conducteur_id = u.id
    LEFT JOIN rappels r ON r.trajet_id = t.id AND r.type = ?
    WHERE t.statut = 'planifié'
      AND TIMESTAMP(t.date_depart, t.heure_depart) BETWEEN ? AND ?
      AND (r.id IS NULL OR r.envoye = FALSE)
  `, [type, dateMin, dateMax]);

  for (const trajet of trajets) {
    try {
      const trajetInfo = {
        depart: trajet.depart,
        arrivee: trajet.arrivee,
        date: new Date(trajet.date_depart).toLocaleDateString('fr-TN'),
        heure: trajet.heure_depart.substring(0, 5)
      };

      // Email au conducteur
      await sendRappelEmail(
        trajet.conducteur_email,
        `${trajet.conducteur_prenom} ${trajet.conducteur_nom}`,
        trajetInfo,
        type
      );

      // Emails aux passagers
      const [reservations] = await pool.execute(`
        SELECT u.email, u.nom, u.prenom
        FROM reservations r
        JOIN users u ON r.passager_id = u.id
        WHERE r.trajet_id = ? AND r.statut = 'confirmé'
      `, [trajet.id]);

      for (const passager of reservations) {
        await sendRappelEmail(
          passager.email,
          `${passager.prenom} ${passager.nom}`,
          trajetInfo,
          type
        );
      }

      // Marquer rappel envoyé
      await pool.execute(
        'INSERT INTO rappels (trajet_id, type, envoye) VALUES (?, ?, TRUE) ON DUPLICATE KEY UPDATE envoye = TRUE',
        [trajet.id, type]
      );

    } catch (err) {
      console.error(`Erreur rappel trajet ${trajet.id}:`, err.message);
    }
  }
}

module.exports = { startCronJobs };
