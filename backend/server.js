require('dotenv').config();
const http = require('http');
const app = require('./app');
const { initSocket } = require('./config/socket');
const { startCronJobs } = require('./services/cronService');
const pool = require('./config/database');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Auto-migration : ajouter les colonnes manquantes si elles n'existent pas
async function runMigrations() {
  const migrations = [
    // reservations.nombre_places
    {
      check: `SELECT COUNT(*) as c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='reservations' AND COLUMN_NAME='nombre_places'`,
      sql: `ALTER TABLE reservations ADD COLUMN nombre_places INT NOT NULL DEFAULT 1`
    },
    // reservations.raison_refus
    {
      check: `SELECT COUNT(*) as c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='reservations' AND COLUMN_NAME='raison_refus'`,
      sql: `ALTER TABLE reservations ADD COLUMN raison_refus TEXT NULL`
    },
    // notifications.reservation_id
    {
      check: `SELECT COUNT(*) as c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='notifications' AND COLUMN_NAME='reservation_id'`,
      sql: `ALTER TABLE notifications ADD COLUMN reservation_id CHAR(36) NULL`
    }
  ];

  for (const m of migrations) {
    try {
      const [[row]] = await pool.execute(m.check);
      if (row.c === 0) {
        await pool.execute(m.sql);
        console.log(`[Migration] Colonne ajoutée : ${m.sql.split('ADD COLUMN')[1]?.trim().split(' ')[0]}`);
      }
    } catch (e) {
      console.error('[Migration] Erreur :', e.message);
    }
  }
}

// Initialiser Socket.io
initSocket(server);

// Démarrer les cron jobs
startCronJobs();

server.listen(PORT, async () => {
  console.log(`TunisRide API running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  await runMigrations();
});

module.exports = server;
