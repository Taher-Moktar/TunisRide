-- Migration 005 : Correction ENUM statut sos_alerts
USE tunisride;

ALTER TABLE sos_alerts
  MODIFY COLUMN statut ENUM('actif','en_cours','résolu') DEFAULT 'actif';

-- Vérification
SHOW COLUMNS FROM sos_alerts LIKE 'statut';
