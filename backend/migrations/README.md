# Migrations

`database.sql` contient déjà le schéma complet, y compris `002_improvements.sql`, `add_conversations.sql`, `add_google_oauth.sql` et `sos_signalements_v2.sql`. Je les garde seulement pour mettre à jour une ancienne base.

Pour une base neuve :

```bash
mysql -u root -p < backend/database.sql
for f in 003 004 005 006 007 008; do mysql -u root -p tunisride < backend/migrations/${f}_*.sql; done
```

Les arrêts se remplissent avec `node backend/migrations/add_arrets_complets.js`.

`server.js` vérifie aussi quelques colonnes au démarrage et les ajoute si besoin.
