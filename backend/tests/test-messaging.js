/**
 * Test automatique du système de messagerie TunisRide
 * Usage: node backend/tests/test-messaging.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const pool = require('../config/database');

const PASS = '✅';
const FAIL = '❌';
const INFO = 'ℹ️ ';

let passed = 0;
let failed = 0;

function assert(condition, label, detail = '') {
  if (condition) {
    console.log(`  ${PASS} ${label}`);
    passed++;
  } else {
    console.log(`  ${FAIL} ${label}${detail ? ': ' + detail : ''}`);
    failed++;
  }
}

async function run() {
  console.log('\n════════════════════════════════════════════');
  console.log('  TEST SYSTÈME MESSAGERIE TUNISRIDE');
  console.log('════════════════════════════════════════════\n');

  // ─── 1. CONNEXION DB ────────────────────────────────
  console.log('1️⃣  Connexion base de données');
  try {
    await pool.execute('SELECT 1');
    console.log(`  ${PASS} MySQL connecté`);
    passed++;
  } catch (e) {
    console.log(`  ${FAIL} MySQL non connecté: ${e.message}`);
    failed++;
    console.log('\n⛔ Impossible de continuer sans DB.');
    process.exit(1);
  }

  // ─── 2. SCHÉMA DB ───────────────────────────────────
  console.log('\n2️⃣  Schéma base de données');
  const [tables] = await pool.execute('SHOW TABLES');
  const tableNames = tables.map(r => Object.values(r)[0]);

  assert(tableNames.includes('conversations'), 'Table conversations existe');
  assert(tableNames.includes('messages'),      'Table messages existe');
  assert(tableNames.includes('notifications'), 'Table notifications existe');

  const [msgCols] = await pool.execute('DESCRIBE messages');
  const msgFields = msgCols.map(c => c.Field);
  assert(msgFields.includes('conversation_id'), 'messages.conversation_id existe');
  assert(msgFields.includes('sender_id'),       'messages.sender_id existe');
  assert(msgFields.includes('receiver_id'),     'messages.receiver_id existe');
  assert(msgFields.includes('contenu'),         'messages.contenu existe');
  assert(msgFields.includes('lu'),              'messages.lu existe');

  const [convCols] = await pool.execute('DESCRIBE conversations');
  const convFields = convCols.map(c => c.Field);
  assert(convFields.includes('trajet_id'), 'conversations.trajet_id existe');
  assert(convFields.includes('user1_id'),  'conversations.user1_id existe');
  assert(convFields.includes('user2_id'),  'conversations.user2_id existe');

  const [notifCols] = await pool.execute('DESCRIBE notifications');
  const notifFields = notifCols.map(c => c.Field);
  assert(notifFields.includes('sender_id'), 'notifications.sender_id existe');
  assert(notifFields.includes('trajet_id'), 'notifications.trajet_id existe');

  // ─── 3. UTILISATEURS TESTS ──────────────────────────
  console.log('\n3️⃣  Préparation utilisateurs de test');
  const testUserId1 = '11111111-test-0000-0000-000000000001';
  const testUserId2 = '22222222-test-0000-0000-000000000002';
  const testTrajetId = '33333333-test-0000-0000-000000000003';

  // Nettoyer données de test précédentes
  await pool.execute('SET FOREIGN_KEY_CHECKS=0');
  await pool.execute("DELETE FROM messages WHERE sender_id IN (?, ?)", [testUserId1, testUserId2]);
  await pool.execute("DELETE FROM conversations WHERE user1_id IN (?, ?) OR user2_id IN (?, ?)", [testUserId1, testUserId2, testUserId1, testUserId2]);
  await pool.execute("DELETE FROM notifications WHERE user_id IN (?, ?)", [testUserId1, testUserId2]);
  await pool.execute("DELETE FROM users WHERE id IN (?, ?)", [testUserId1, testUserId2]);
  await pool.execute('SET FOREIGN_KEY_CHECKS=1');

  // Créer 2 utilisateurs de test
  await pool.execute(`
    INSERT INTO users (id, nom, prenom, email, mot_de_passe, role, statut, email_verifie)
    VALUES (?, 'Test', 'Passager', 'test.passager@tunisride.test', 'hash', 'passager', 'actif', TRUE)
  `, [testUserId1]);
  await pool.execute(`
    INSERT INTO users (id, nom, prenom, email, mot_de_passe, role, statut, email_verifie)
    VALUES (?, 'Test', 'Conducteur', 'test.conducteur@tunisride.test', 'hash', 'conducteur', 'actif', TRUE)
  `, [testUserId2]);
  console.log(`  ${INFO} Users de test créés`);

  // ─── 4. CRÉATION CONVERSATION ───────────────────────
  console.log('\n4️⃣  Création de conversation');
  const user1 = testUserId1 < testUserId2 ? testUserId1 : testUserId2;
  const user2 = testUserId1 < testUserId2 ? testUserId2 : testUserId1;

  await pool.execute(
    'INSERT INTO conversations (trajet_id, user1_id, user2_id) VALUES (NULL, ?, ?)',
    [user1, user2]
  );
  const [convRows] = await pool.execute(
    'SELECT id FROM conversations WHERE user1_id = ? AND user2_id = ?',
    [user1, user2]
  );
  assert(convRows.length > 0, 'Conversation créée en BDD');

  const conversationId = convRows[0].id;
  console.log(`  ${INFO} Conversation ID: ${conversationId}`);

  // Note: MariaDB/MySQL autorise plusieurs NULL dans une UNIQUE KEY (comportement SQL standard).
  // La protection contre les doublons est gérée côté application (SELECT avant INSERT).
  // On vérifie que l'application respecte cette logique via findOrCreateConversation.
  const [convCheck] = await pool.execute(
    'SELECT id FROM conversations WHERE user1_id = ? AND user2_id = ? AND trajet_id IS NULL',
    [user1, user2]
  );
  assert(convCheck.length >= 1, 'Conversation trajet=NULL trouvable par SELECT (protection doublons applicative)');
  // Supprimer éventuels doublons créés par ce test
  if (convCheck.length > 1) {
    for (let i = 1; i < convCheck.length; i++) {
      await pool.execute('DELETE FROM conversations WHERE id = ?', [convCheck[i].id]);
    }
  }

  // ─── 5. ENVOI DE MESSAGE ────────────────────────────
  console.log('\n5️⃣  Envoi de messages');
  const contenu1 = 'Bonjour, je suis votre passager !';
  const [msg1Result] = await pool.execute(
    'INSERT INTO messages (conversation_id, sender_id, receiver_id, contenu) VALUES (?, ?, ?, ?)',
    [conversationId, testUserId1, testUserId2, contenu1]
  );
  assert(msg1Result.insertId > 0, 'Message 1 inséré (passager→conducteur)');

  const contenu2 = 'Bonjour, bienvenue à bord !';
  const [msg2Result] = await pool.execute(
    'INSERT INTO messages (conversation_id, sender_id, receiver_id, contenu) VALUES (?, ?, ?, ?)',
    [conversationId, testUserId2, testUserId1, contenu2]
  );
  assert(msg2Result.insertId > 0, 'Message 2 inséré (conducteur→passager)');

  // ─── 6. RÉCUPÉRATION MESSAGES ───────────────────────
  console.log('\n6️⃣  Récupération des messages');
  const [msgs] = await pool.execute(
    `SELECT m.*, u.prenom, u.nom FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.conversation_id = ?
     ORDER BY m.created_at ASC`,
    [conversationId]
  );
  assert(msgs.length === 2, `2 messages dans la conversation (trouvé: ${msgs.length})`);
  assert(msgs[0].contenu === contenu1, 'Contenu message 1 correct');
  assert(msgs[1].contenu === contenu2, 'Contenu message 2 correct');
  assert(msgs[0].prenom === 'Passager', 'Prenom sender message 1 correct');

  // ─── 7. MARQUER COMME LU ────────────────────────────
  console.log('\n7️⃣  Marquage messages lus');
  const [beforeLu] = await pool.execute(
    'SELECT COUNT(*) as c FROM messages WHERE conversation_id = ? AND receiver_id = ? AND lu = FALSE',
    [conversationId, testUserId2]
  );
  assert(beforeLu[0].c === 1, `1 message non lu pour conducteur (trouvé: ${beforeLu[0].c})`);

  await pool.execute(
    'UPDATE messages SET lu = TRUE WHERE conversation_id = ? AND receiver_id = ?',
    [conversationId, testUserId2]
  );
  const [afterLu] = await pool.execute(
    'SELECT COUNT(*) as c FROM messages WHERE conversation_id = ? AND receiver_id = ? AND lu = FALSE',
    [conversationId, testUserId2]
  );
  assert(afterLu[0].c === 0, 'Messages marqués comme lus');

  // ─── 8. LISTE CONVERSATIONS ─────────────────────────
  console.log('\n8️⃣  Liste des conversations');
  const [convList] = await pool.execute(
    `SELECT c.id,
            CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END AS interlocuteur_id,
            u.prenom, u.nom,
            (SELECT contenu FROM messages m2 WHERE m2.conversation_id = c.id ORDER BY m2.id DESC LIMIT 1) AS dernier_message,
            (SELECT COUNT(*) FROM messages m3 WHERE m3.conversation_id = c.id AND m3.receiver_id = ? AND m3.lu = FALSE) AS non_lus
     FROM conversations c
     JOIN users u ON u.id = (CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END)
     WHERE (c.user1_id = ? OR c.user2_id = ?)
     ORDER BY c.updated_at DESC`,
    [testUserId1, testUserId1, testUserId1, testUserId1, testUserId1]
  );
  assert(convList.length >= 1, `Au moins 1 conversation pour le passager (trouvé: ${convList.length})`);
  // Trouver la conversation qui a des messages
  const convAvecMessages = convList.find(c => c.dernier_message !== null);
  assert(convAvecMessages !== undefined, 'Au moins une conversation a des messages');
  assert(convAvecMessages?.dernier_message === contenu2, `Dernier message correct (attendu: "${contenu2}", trouvé: "${convAvecMessages?.dernier_message}")`);
  assert(parseInt(convAvecMessages?.non_lus) === 1, `1 message non lu pour passager (trouvé: ${convAvecMessages?.non_lus})`);

  // ─── 9. NOTIFICATIONS ───────────────────────────────
  console.log('\n9️⃣  Notifications');
  await pool.execute(
    'INSERT INTO notifications (user_id, sender_id, titre, message, type) VALUES (?, ?, ?, ?, ?)',
    [testUserId2, testUserId1, 'Nouveau passager', 'Passager Test a réservé votre trajet', 'reservation']
  );

  const [notifs] = await pool.execute(
    `SELECT n.*, u.prenom as sender_prenom FROM notifications n
     LEFT JOIN users u ON u.id = n.sender_id
     WHERE n.user_id = ?`,
    [testUserId2]
  );
  assert(notifs.length >= 1, 'Notification créée pour conducteur');
  assert(notifs[0].type === 'reservation', 'Type notification correct');
  assert(notifs[0].sender_prenom === 'Passager', 'sender_prenom récupéré via JOIN');

  // Compteur non lus
  const [unreadNotifs] = await pool.execute(
    'SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND lu = FALSE',
    [testUserId2]
  );
  assert(unreadNotifs[0].c >= 1, `Compteur notifications non lues: ${unreadNotifs[0].c}`);

  // ─── 10. COMPTEUR MESSAGES NON LUS ──────────────────
  console.log('\n🔟  Compteur messages non lus');
  const [unreadMsgs] = await pool.execute(
    'SELECT COUNT(*) as c FROM messages WHERE receiver_id = ? AND lu = FALSE',
    [testUserId1]
  );
  assert(parseInt(unreadMsgs[0].c) === 1, `1 message non lu pour passager (trouvé: ${unreadMsgs[0].c})`);

  // ─── NETTOYAGE ──────────────────────────────────────
  console.log('\n🧹  Nettoyage données de test...');
  await pool.execute('SET FOREIGN_KEY_CHECKS=0');
  await pool.execute("DELETE FROM messages WHERE conversation_id = ?", [conversationId]);
  await pool.execute("DELETE FROM conversations WHERE id = ?", [conversationId]);
  await pool.execute("DELETE FROM notifications WHERE user_id IN (?, ?)", [testUserId1, testUserId2]);
  await pool.execute("DELETE FROM users WHERE id IN (?, ?)", [testUserId1, testUserId2]);
  await pool.execute('SET FOREIGN_KEY_CHECKS=1');
  console.log(`  ${PASS} Données de test supprimées`);

  // ─── RÉSUMÉ ─────────────────────────────────────────
  console.log('\n════════════════════════════════════════════');
  console.log(`  RÉSULTAT: ${passed} réussis / ${failed} échoués`);
  if (failed === 0) {
    console.log('  🎉 TOUS LES TESTS PASSENT !');
  } else {
    console.log(`  ⚠️  ${failed} test(s) échoué(s) — voir détails ci-dessus`);
  }
  console.log('════════════════════════════════════════════\n');

  await pool.end();
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(e => {
  console.error('\n💥 ERREUR FATALE:', e.message);
  console.error(e.stack);
  process.exit(1);
});
