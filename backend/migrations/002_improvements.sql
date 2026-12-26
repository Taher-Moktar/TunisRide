-- Migration 002 - Améliorations TunisRide
-- Exécuter après database.sql

USE tunisride;

-- 1. Validation par-document pour conducteurs
ALTER TABLE conducteurs
  ADD COLUMN IF NOT EXISTS cin_valide TINYINT NULL DEFAULT NULL COMMENT 'NULL=non-vérifié, 1=valide, 0=refusé',
  ADD COLUMN IF NOT EXISTS permis_valide TINYINT NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS voiture_valide TINYINT NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS selfie_valide TINYINT NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS selfie_photo VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS refus_raison TEXT NULL;

-- 2. Nouveau statut réservation : en_attente + refusé
ALTER TABLE reservations
  MODIFY COLUMN statut ENUM('en_attente','confirmé','refusé','annulé','terminé') DEFAULT 'en_attente';

-- 3. Soft delete conversations
ALTER TABLE conversations
  ADD COLUMN IF NOT EXISTS deleted_by_user1 BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS deleted_by_user2 BOOLEAN DEFAULT FALSE;

-- 4. Index pour performances
ALTER TABLE notifications ADD INDEX IF NOT EXISTS idx_user_lu (user_id, lu);
ALTER TABLE reservations ADD INDEX IF NOT EXISTS idx_trajet_statut (trajet_id, statut);
