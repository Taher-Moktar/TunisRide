-- Migration 003 - Nombre de places par réservation + raison refus + reservation_id dans notifications
-- Compatible MySQL 5.7+ (pas de IF NOT EXISTS sur ADD COLUMN pour MySQL < 8.0)
-- Exécuter après 002_improvements.sql

USE tunisride;

-- 1. Ajouter nombre_places dans reservations (ignorer si existe déjà)
SET @col_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'reservations'
  AND COLUMN_NAME = 'nombre_places'
);
SET @sql = IF(@col_exists = 0,
  'ALTER TABLE reservations ADD COLUMN nombre_places INT NOT NULL DEFAULT 1',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. Ajouter raison_refus dans reservations (ignorer si existe déjà)
SET @col_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'reservations'
  AND COLUMN_NAME = 'raison_refus'
);
SET @sql = IF(@col_exists = 0,
  'ALTER TABLE reservations ADD COLUMN raison_refus TEXT NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 3. Ajouter reservation_id dans notifications (ignorer si existe déjà)
SET @col_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'notifications'
  AND COLUMN_NAME = 'reservation_id'
);
SET @sql = IF(@col_exists = 0,
  'ALTER TABLE notifications ADD COLUMN reservation_id CHAR(36) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
