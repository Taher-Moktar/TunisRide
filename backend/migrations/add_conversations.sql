-- Migration: Système de messagerie avec conversations
-- À exécuter si la base existe déjà sans la table conversations

CREATE TABLE IF NOT EXISTS conversations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  trajet_id CHAR(36),
  user1_id CHAR(36) NOT NULL,
  user2_id CHAR(36) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (trajet_id) REFERENCES trajets(id) ON DELETE SET NULL,
  FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_conv (trajet_id, user1_id, user2_id)
);

-- Si la table messages existe déjà sans conversation_id, la recréer
-- Option 1: Ajouter la colonne (si messages existants à conserver)
ALTER TABLE messages ADD COLUMN IF NOT EXISTS conversation_id INT AFTER id;

-- Option 2: Drop et recréer (si base vierge)
-- DROP TABLE IF EXISTS messages;
-- CREATE TABLE messages ( ... ) -- voir database.sql

-- Ajouter colonnes sender_id et trajet_id à notifications
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS sender_id CHAR(36) NULL AFTER user_id;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS trajet_id CHAR(36) NULL AFTER sender_id;
ALTER TABLE notifications ADD CONSTRAINT IF NOT EXISTS fk_notif_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL;
