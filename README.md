# TunisRide

Plateforme de covoiturage pour la Tunisie. C'est mon projet de fin d'année (PFA) à l'ENET'Com Sfax, soutenu en avril 2026.

Un conducteur publie un trajet, les passagers réservent leurs places, et tout se met à jour en direct : places restantes, notifications, chat entre passager et conducteur. Il y a aussi un bouton SOS avec la position GPS, la vérification des documents des conducteurs par un admin, un programme de fidélité et un petit chatbot. Le site est en français, anglais et arabe.

Stack : React 18, Tailwind, Node.js/Express, MySQL, Socket.io, Leaflet (OpenStreetMap), JWT + Google OAuth.

## Lancer avec Docker

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

Le front est sur http://localhost:3000 et l'API sur http://localhost:5000. La base est créée au premier lancement avec le schéma et les migrations.

Pour avoir des données de test : mettre `NODE_ENV=development` dans `backend/.env` puis `docker compose exec backend node seed.js`.

## Lancer sans Docker

Il faut Node.js 18+ et MySQL (j'ai utilisé XAMPP).

```bash
mysql -u root -p < backend/database.sql
```

Ensuite les migrations 003 à 008, voir [backend/migrations/README.md](backend/migrations/README.md).

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

Sur Windows, `start.bat` lance tout d'un coup.

## Variables du .env

| Variable | Rôle |
|---|---|
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | connexion MySQL |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | secrets des tokens (32 caractères minimum) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | envoi des mails (mot de passe d'application Gmail) |
| `ADMIN_EMAIL` | reçoit les alertes SOS |
| `ADMIN_DEFAULT_PASSWORD` | mot de passe du compte admin créé par `reset-admin.js` |
| `FRONTEND_URL` | par défaut http://localhost:3000 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optionnel, pour la connexion Google |

## Données et compte de test

`node seed.js` (dans `backend/`) ajoute 5 passagers, 3 conducteurs validés et 6 trajets. Il refuse de tourner si `NODE_ENV=production`.

Compte admin de test : `admin@tunisride.tn` / `Admin@1234`. En vrai déploiement, le compte admin est créé avec `node reset-admin.js` et le mot de passe du `.env`.

## Tests

```bash
cd backend
npm test
```

Les tests ont besoin d'une base MySQL qui tourne. Ils sont aussi lancés par GitHub Actions à chaque push.

## Organisation du code

```
backend/
  controllers/   logique métier (admin/ découpé par partie)
  routes/
  middleware/    auth, rate limit, upload, erreurs
  services/      mails, QR code, PDF, fidélité, tâches cron
  config/        base de données, socket.io
  tests/
frontend/src/
  pages/
  components/
  context/       auth, socket, thème
  config.js      URL de l'API
```
