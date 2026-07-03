-- Migration : SOS et Signalements v2 + Contact proche
-- Exécuter sur une base de données existante

-- Champs contact d'urgence sur users
ALTER TABLE users ADD COLUMN IF NOT EXISTS telephone_proche VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS nom_proche VARCHAR(100);

-- sos_alerts : nouveau statut 'en_cours' + note_admin
ALTER TABLE sos_alerts
  MODIFY COLUMN statut ENUM('actif','en_cours','résolu') DEFAULT 'actif';
ALTER TABLE sos_alerts
  ADD COLUMN IF NOT EXISTS note_admin TEXT;

-- signalements : nouvelles raisons + nouveaux statuts + note_admin
ALTER TABLE signalements
  MODIFY COLUMN raison ENUM('dangereux','retard','irresponsable','harcelement','prix_different','arnaque') NOT NULL;
ALTER TABLE signalements
  MODIFY COLUMN statut ENUM('en_attente','averti','suspendu','bloqué','classé','traité') DEFAULT 'en_attente';
ALTER TABLE signalements
  ADD COLUMN IF NOT EXISTS note_admin TEXT;
