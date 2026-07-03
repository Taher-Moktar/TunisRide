-- Migration 004 : Système suspension/blocage conducteurs
-- Exécuter : mysql -u root -p tunisride < migrations/004_suspension_blocage.sql

USE tunisride;

-- Colonnes de suspension
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS suspension_fin DATETIME NULL,
  ADD COLUMN IF NOT EXISTS suspension_raison TEXT NULL;

-- jwt_version pour invalider les tokens lors d'un blocage
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS jwt_version INT NOT NULL DEFAULT 0;

-- Vérification
SHOW COLUMNS FROM users LIKE 'suspension%';
SHOW COLUMNS FROM users LIKE 'jwt_version';
