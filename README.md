# TunisRide - Plateforme de Covoiturage Tunisie

Stack : React 18 + Node.js/Express + MySQL + Socket.io

## Prérequis

- Node.js >= 18
- MySQL >= 8.0
- npm >= 9

## Installation

### 1. Base de données MySQL

```bash
mysql -u root -p -e "CREATE DATABASE tunisride CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p tunisride < backend/database.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # puis éditer .env
npm install
npm run dev
```

### 3. Frontend

```bash
cd frontend
npm install
npm start
```

## Configuration backend/.env

| Variable | Description |
|---|---|
| `DB_HOST` | Hôte MySQL (défaut: localhost) |
| `DB_USER` | Utilisateur MySQL |
| `DB_PASSWORD` | Mot de passe MySQL |
| `DB_NAME` | Nom de la base (défaut: tunisride) |
| `JWT_SECRET` | Secret JWT access token (≥32 chars) |
| `JWT_REFRESH_SECRET` | Secret JWT refresh token (≥32 chars) |
| `SMTP_HOST` | Serveur SMTP (ex: smtp.gmail.com) |
| `SMTP_PORT` | Port SMTP (ex: 587) |
| `SMTP_USER` | Email expéditeur |
| `SMTP_PASS` | Mot de passe app Gmail |
| `ADMIN_EMAIL` | Email admin pour alertes SOS |
| `FRONTEND_URL` | URL frontend (défaut: http://localhost:3000) |

## Données de test

```bash
cd backend
node seed.js
```

Crée 5 passagers + 3 conducteurs validés + 6 trajets futurs.

## Compte Admin

- Email : `admin@tunisride.tn`
- Mot de passe : `Admin@1234`

## Tests automatisés

```bash
cd backend
npm test
```

> Requiert une connexion MySQL active.

## URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| Health check | http://localhost:5000/api/health |
| Admin | http://localhost:3000/admin |

## Architecture

```
TunisRide/
├── backend/
│   ├── controllers/     # Logique métier (MVC)
│   ├── routes/          # Définition des endpoints
│   ├── middleware/      # Auth, rate limit, upload, erreurs
│   ├── services/        # Email, QR, PDF, fidélité, cron
│   ├── config/          # Database, Socket.io
│   ├── utils/           # Constants, helpers
│   └── tests/           # Jest tests
└── frontend/
    ├── src/
    │   ├── pages/       # Home, Trajets, Profil, Chat, Admin/
    │   ├── components/  # Navbar, Footer, SOSButton
    │   └── context/     # Auth, Socket, Theme
    └── build/           # Production build (prêt au déploiement)
```
