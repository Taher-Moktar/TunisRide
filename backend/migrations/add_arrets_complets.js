/**
 * Migration : Arrêts complets pour les 24 gouvernorats
 * Usage: node backend/migrations/add_arrets_complets.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const pool = require('../config/database');

// gouvernorat_id, nom, adresse, latitude, longitude
const ARRETS = [
  // ── Tunis (1) — compléter les 2 existants ─────────────────────────────
  [1, 'Bab Saadoun', 'Avenue de Madrid, Tunis', 36.8198, 10.1686],
  [1, 'La Goulette', 'Avenue F. Roosevelt, La Goulette', 36.8185, 10.3053],
  [1, 'Ariana Centre', 'Avenue de la République, Ariana', 36.8663, 10.1647],
  [1, 'Bab El Fellah', 'Rue de Marseille, Tunis', 36.8108, 10.1727],

  // ── Ariana (2) ────────────────────────────────────────────────────────
  [2, 'Centre Ariana', 'Avenue de la République, Ariana', 36.8663, 10.1647],
  [2, 'Riadh El Andalous', 'Riadh El Andalous, Ariana', 36.8821, 10.1926],
  [2, 'Ennasr', 'Cité Ennasr, Ariana', 36.8941, 10.1857],

  // ── Ben Arous (3) ─────────────────────────────────────────────────────
  [3, 'Centre Ben Arous', 'Avenue Habib Bourguiba, Ben Arous', 36.7533, 10.2282],
  [3, 'Hammam Lif', 'Avenue de la Gare, Hammam Lif', 36.7218, 10.3339],
  [3, 'Mégrine', 'Route de Tunis, Mégrine', 36.7658, 10.2314],

  // ── Manouba (4) ───────────────────────────────────────────────────────
  [4, 'Centre Manouba', 'Avenue Bourguiba, Manouba', 36.8078, 10.0961],
  [4, 'Denden', 'Route de Manouba, Denden', 36.8254, 10.1412],
  [4, 'Tebourba', 'Avenue H. Bourguiba, Tebourba', 36.8368, 9.8447],

  // ── Nabeul (5) — compléter ────────────────────────────────────────────
  [5, 'Hammamet', 'Avenue de la Paix, Hammamet', 36.4002, 10.6166],
  [5, 'Kelibia', 'Avenue Farhat Hached, Kelibia', 36.8468, 11.0946],

  // ── Zaghouan (6) ─────────────────────────────────────────────────────
  [6, 'Centre Zaghouan', 'Avenue H. Bourguiba, Zaghouan', 36.4029, 10.1422],
  [6, 'El Fahs', 'Avenue de la Gare, El Fahs', 36.3794, 9.9046],

  // ── Bizerte (7) — compléter ───────────────────────────────────────────
  [7, 'Centre Bizerte', 'Avenue Habib Bourguiba, Bizerte', 37.2744, 9.8739],
  [7, 'Menzel Bourguiba', 'Avenue H. Bourguiba, Menzel Bourguiba', 37.1583, 9.7930],

  // ── Béja (8) — compléter ─────────────────────────────────────────────
  [8, 'Gare Béja', 'Avenue de la Gare, Béja', 36.7256, 9.1817],
  [8, 'Testour', 'Avenue H. Bourguiba, Testour', 36.5511, 9.4357],

  // ── Jendouba (9) ─────────────────────────────────────────────────────
  [9, 'Centre Jendouba', 'Avenue H. Bourguiba, Jendouba', 36.5012, 8.7757],
  [9, 'Tabarka', 'Avenue H. Bourguiba, Tabarka', 36.9540, 8.7569],
  [9, 'Gare Jendouba', 'Rue de la Gare, Jendouba', 36.4997, 8.7768],

  // ── Le Kef (10) ──────────────────────────────────────────────────────
  [10, 'Centre Le Kef', 'Place de l\'Indépendance, Le Kef', 36.1675, 8.7147],
  [10, 'Gare Le Kef', 'Avenue de la Gare, Le Kef', 36.1662, 8.7073],

  // ── Siliana (11) ─────────────────────────────────────────────────────
  [11, 'Centre Siliana', 'Avenue H. Bourguiba, Siliana', 36.0844, 9.3708],
  [11, 'Makthar', 'Route Nationale, Makthar', 35.8564, 9.2041],

  // ── Sousse (12) — compléter ───────────────────────────────────────────
  [12, 'Route nationale Sousse', 'Route nationale GP1, Sousse', 35.8456, 10.5876],
  [12, 'Aéroport Enfidha', 'Aéroport Int. Enfidha-Hammamet', 36.0758, 10.4385],

  // ── Monastir (13) — compléter ────────────────────────────────────────
  [13, 'Aéroport Monastir', 'Aéroport Habib Bourguiba, Monastir', 35.7584, 10.7549],
  [13, 'Gare Monastir', 'Avenue de la Gare, Monastir', 35.7643, 10.8113],

  // ── Mahdia (14) ──────────────────────────────────────────────────────
  [14, 'Centre Mahdia', 'Avenue H. Bourguiba, Mahdia', 35.5047, 11.0622],
  [14, 'El Jem', 'Avenue H. Bourguiba, El Jem', 35.2972, 10.7099],

  // ── Sfax (15) — compléter ────────────────────────────────────────────
  [15, 'Route de Tunis Sfax', 'Route nationale GP1, Sfax', 34.7800, 10.7200],
  [15, 'Aéroport Sfax', 'Aéroport Thyna, Sfax', 34.7178, 10.6903],
  [15, 'Sfax Sud', 'Zone Industrielle Sud, Sfax', 34.7000, 10.7400],

  // ── Kairouan (16) — compléter ────────────────────────────────────────
  [16, 'Centre Kairouan', 'Avenue H. Bourguiba, Kairouan', 35.6712, 10.1005],
  [16, 'Sbeitla', 'Avenue H. Bourguiba, Sbeitla', 35.2340, 9.1113],

  // ── Kasserine (17) — compléter ───────────────────────────────────────
  [17, 'Gare Kasserine', 'Avenue de la Gare, Kasserine', 35.1676, 8.8365],
  [17, 'Fériana', 'Route nationale, Fériana', 34.9500, 8.5700],

  // ── Sidi Bouzid (18) ─────────────────────────────────────────────────
  [18, 'Centre Sidi Bouzid', 'Avenue H. Bourguiba, Sidi Bouzid', 35.0382, 9.4858],
  [18, 'Gare Sidi Bouzid', 'Rue de la Gare, Sidi Bouzid', 35.0350, 9.4870],

  // ── Gabès (19) — compléter ───────────────────────────────────────────
  [19, 'Gare Gabès', 'Avenue de la Gare, Gabès', 33.8815, 10.0982],
  [19, 'Aéroport Gabès', 'Aéroport Matmata, Gabès', 33.8769, 10.1033],

  // ── Medenine (20) — compléter ────────────────────────────────────────
  [20, 'Djerba Houmt Souk', 'Place H. Bourguiba, Djerba', 33.8754, 10.8570],
  [20, 'Ben Guerdane', 'Route Nationale, Ben Guerdane', 33.1375, 11.2230],

  // ── Tataouine (21) ───────────────────────────────────────────────────
  [21, 'Centre Tataouine', 'Avenue H. Bourguiba, Tataouine', 32.9211, 10.4516],
  [21, 'Gare Tataouine', 'Rue de la Gare, Tataouine', 32.9200, 10.4500],

  // ── Gafsa (22) — compléter ───────────────────────────────────────────
  [22, 'Gare Gafsa', 'Avenue de la Gare, Gafsa', 34.4311, 8.7757],
  [22, 'Métlaoui', 'Avenue H. Bourguiba, Métlaoui', 34.3296, 8.4036],

  // ── Tozeur (23) ──────────────────────────────────────────────────────
  [23, 'Centre Tozeur', 'Avenue H. Bourguiba, Tozeur', 33.9197, 8.1335],
  [23, 'Aéroport Tozeur', 'Aéroport Nefta, Tozeur', 33.9397, 8.1105],
  [23, 'Nefta', 'Route nationale, Nefta', 33.8728, 7.8772],

  // ── Kébili (24) ──────────────────────────────────────────────────────
  [24, 'Centre Kébili', 'Avenue H. Bourguiba, Kébili', 33.7042, 8.9689],
  [24, 'Douz', 'Place des Caravanes, Douz', 33.4561, 9.0211],
];

async function run() {
  console.log(`\n=== Migration arrêts complets (${ARRETS.length} entrées) ===\n`);
  let inserted = 0;
  let skipped = 0;

  for (const [gouv_id, nom, adresse, lat, lng] of ARRETS) {
    try {
      const [existing] = await pool.execute(
        'SELECT id FROM arrets WHERE gouvernorat_id = ? AND nom = ?',
        [gouv_id, nom]
      );
      if (existing.length > 0) {
        skipped++;
        continue;
      }
      await pool.execute(
        'INSERT INTO arrets (gouvernorat_id, nom, adresse, latitude, longitude, actif) VALUES (?, ?, ?, ?, ?, TRUE)',
        [gouv_id, nom, adresse, lat, lng]
      );
      inserted++;
    } catch (e) {
      console.error(`  ❌ ${nom}: ${e.message}`);
    }
  }

  const [[{ total }]] = await pool.execute('SELECT COUNT(*) as total FROM arrets WHERE actif = TRUE');
  console.log(`  ✅ ${inserted} arrêts insérés, ${skipped} déjà présents`);
  console.log(`  📍 Total arrêts actifs en BDD: ${total}\n`);
  await pool.end();
}

run().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
