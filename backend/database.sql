-- TunisRide - Schéma complet de la base de données v2.0
CREATE DATABASE IF NOT EXISTS tunisride CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tunisride;

CREATE TABLE IF NOT EXISTS gouvernorats (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  region VARCHAR(50)
);

INSERT IGNORE INTO gouvernorats (id, nom, latitude, longitude, region) VALUES
(1,'Tunis',36.8065,10.1815,'Nord'),
(2,'Ariana',36.8663,10.1647,'Nord'),
(3,'Ben Arous',36.7533,10.2282,'Nord'),
(4,'Manouba',36.8078,10.0961,'Nord'),
(5,'Nabeul',36.4561,10.7376,'Nord-Est'),
(6,'Zaghouan',36.4029,10.1422,'Nord'),
(7,'Bizerte',37.2744,9.8739,'Nord'),
(8,'Béja',36.7256,9.1817,'Nord-Ouest'),
(9,'Jendouba',36.5012,8.7757,'Nord-Ouest'),
(10,'Le Kef',36.1675,8.7147,'Nord-Ouest'),
(11,'Siliana',36.0844,9.3708,'Nord-Ouest'),
(12,'Sousse',35.8245,10.6346,'Centre-Est'),
(13,'Monastir',35.7643,10.8113,'Centre-Est'),
(14,'Mahdia',35.5047,11.0622,'Centre-Est'),
(15,'Sfax',34.7406,10.7603,'Centre-Est'),
(16,'Kairouan',35.6712,10.1005,'Centre'),
(17,'Kasserine',35.1676,8.8365,'Centre-Ouest'),
(18,'Sidi Bouzid',35.0382,9.4858,'Centre'),
(19,'Gabès',33.8815,10.0982,'Sud-Est'),
(20,'Medenine',33.3549,10.5055,'Sud-Est'),
(21,'Tataouine',32.9211,10.4516,'Sud'),
(22,'Gafsa',34.4311,8.7757,'Sud-Ouest'),
(23,'Tozeur',33.9197,8.1335,'Sud-Ouest'),
(24,'Kébili',33.7042,8.9689,'Sud');

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  mot_de_passe VARCHAR(255) NOT NULL,
  telephone VARCHAR(20),
  telephone_verifie BOOLEAN DEFAULT FALSE,
  date_naissance DATE,
  photo_profil VARCHAR(255),
  numero_cin VARCHAR(20),
  photo_cin VARCHAR(255),
  selfie_photo VARCHAR(255),
  role ENUM('passager','conducteur','les_deux','admin') DEFAULT 'passager',
  statut ENUM('actif','bloqué','en_attente','suspendu') DEFAULT 'en_attente',
  email_verifie BOOLEAN DEFAULT FALSE,
  token_verification VARCHAR(255),
  token_reset_password VARCHAR(255),
  token_reset_expiry DATETIME,
  theme ENUM('light','dark') DEFAULT 'light',
  langue ENUM('fr','en','ar') DEFAULT 'fr',
  points_fidelite INT DEFAULT 0,
  niveau_fidelite ENUM('bronze','argent','or') DEFAULT 'bronze',
  nombre_signalements INT DEFAULT 0,
  telephone_proche VARCHAR(20),
  nom_proche VARCHAR(100),
  derniere_connexion DATETIME,
  google_id VARCHAR(255) NULL,
  auth_provider ENUM('local','google') DEFAULT 'local',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS conducteurs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id CHAR(36) NOT NULL,
  numero_permis VARCHAR(50),
  photo_permis VARCHAR(255),
  marque_voiture VARCHAR(100),
  modele_voiture VARCHAR(100),
  couleur_voiture VARCHAR(50),
  numero_plaque VARCHAR(20),
  photo_voiture VARCHAR(255),
  annee_voiture INT,
  nombre_places_total INT DEFAULT 4,
  statut_verification ENUM('en_attente','vérifié','refusé') DEFAULT 'en_attente',
  note_moyenne DECIMAL(3,2) DEFAULT 0.00,
  nombre_trajets_effectues INT DEFAULT 0,
  documents_valides BOOLEAN DEFAULT FALSE,
  cin_valide TINYINT NULL DEFAULT NULL,
  permis_valide TINYINT NULL DEFAULT NULL,
  voiture_valide TINYINT NULL DEFAULT NULL,
  selfie_valide TINYINT NULL DEFAULT NULL,
  selfie_photo VARCHAR(255) NULL,
  refus_raison TEXT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS arrets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  gouvernorat_id INT NOT NULL,
  nom VARCHAR(200) NOT NULL,
  adresse VARCHAR(500),
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  actif BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (gouvernorat_id) REFERENCES gouvernorats(id)
);

CREATE TABLE IF NOT EXISTS trajets (
  id CHAR(36) PRIMARY KEY,
  conducteur_id CHAR(36) NOT NULL,
  gouvernorat_depart_id INT NOT NULL,
  gouvernorat_arrivee_id INT NOT NULL,
  arret_depart_id INT,
  arret_arrivee_id INT,
  date_depart DATE NOT NULL,
  heure_depart TIME NOT NULL,
  places_disponibles INT NOT NULL,
  places_total INT NOT NULL,
  prix DECIMAL(10,3) NOT NULL,
  description TEXT,
  statut ENUM('planifié','en_cours','terminé','annulé') DEFAULT 'planifié',
  position_lat DECIMAL(10,7),
  position_lng DECIMAL(10,7),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conducteur_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (gouvernorat_depart_id) REFERENCES gouvernorats(id),
  FOREIGN KEY (gouvernorat_arrivee_id) REFERENCES gouvernorats(id),
  FOREIGN KEY (arret_depart_id) REFERENCES arrets(id),
  FOREIGN KEY (arret_arrivee_id) REFERENCES arrets(id)
);

CREATE TABLE IF NOT EXISTS reservations (
  id CHAR(36) PRIMARY KEY,
  trajet_id CHAR(36) NOT NULL,
  passager_id CHAR(36) NOT NULL,
  statut ENUM('en_attente','confirmé','refusé','annulé','terminé') DEFAULT 'en_attente',
  qr_code VARCHAR(255) UNIQUE,
  qr_valide BOOLEAN DEFAULT FALSE,
  nombre_places INT NOT NULL DEFAULT 1,
  raison_refus TEXT NULL,
  date_reservation DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trajet_id) REFERENCES trajets(id) ON DELETE CASCADE,
  FOREIGN KEY (passager_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS conversations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  trajet_id CHAR(36),
  user1_id CHAR(36) NOT NULL,
  user2_id CHAR(36) NOT NULL,
  deleted_by_user1 BOOLEAN DEFAULT FALSE,
  deleted_by_user2 BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (trajet_id) REFERENCES trajets(id) ON DELETE SET NULL,
  FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_conv (trajet_id, user1_id, user2_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  conversation_id INT NOT NULL,
  trajet_id CHAR(36),
  sender_id CHAR(36) NOT NULL,
  receiver_id CHAR(36) NOT NULL,
  contenu TEXT NOT NULL,
  lu BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY (trajet_id) REFERENCES trajets(id) ON DELETE SET NULL,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id CHAR(36) NOT NULL,
  sender_id CHAR(36) NULL,
  trajet_id CHAR(36) NULL,
  reservation_id CHAR(36) NULL,
  titre VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'info',
  lu BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS evaluations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  trajet_id CHAR(36) NOT NULL,
  evaluateur_id CHAR(36) NOT NULL,
  evalue_id CHAR(36) NOT NULL,
  note INT NOT NULL,
  commentaire TEXT,
  type ENUM('conducteur','passager') NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trajet_id) REFERENCES trajets(id) ON DELETE CASCADE,
  FOREIGN KEY (evaluateur_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (evalue_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_eval (trajet_id, evaluateur_id, type)
);

CREATE TABLE IF NOT EXISTS signalements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  reporter_id CHAR(36) NOT NULL,
  reported_id CHAR(36) NOT NULL,
  trajet_id CHAR(36),
  raison ENUM('dangereux','retard','irresponsable','harcelement','prix_different','arnaque') NOT NULL,
  description TEXT,
  statut ENUM('en_attente','averti','suspendu','bloqué','classé','traité') DEFAULT 'en_attente',
  note_admin TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reported_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (trajet_id) REFERENCES trajets(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS sos_alerts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id CHAR(36) NOT NULL,
  trajet_id CHAR(36),
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  message TEXT,
  statut ENUM('actif','en_cours','résolu') DEFAULT 'actif',
  note_admin TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (trajet_id) REFERENCES trajets(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS points_historique (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id CHAR(36) NOT NULL,
  points INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  description VARCHAR(255),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rappels (
  id INT PRIMARY KEY AUTO_INCREMENT,
  trajet_id CHAR(36) NOT NULL,
  type ENUM('2h','30min') NOT NULL,
  envoye BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trajet_id) REFERENCES trajets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS partage_trajet (
  id INT PRIMARY KEY AUTO_INCREMENT,
  reservation_id CHAR(36) NOT NULL,
  token_unique VARCHAR(255) NOT NULL UNIQUE,
  email_proche VARCHAR(255),
  nom_proche VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE
);

-- Blacklist
CREATE TABLE IF NOT EXISTS blacklist (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) NULL,
  numero_cin VARCHAR(20) NULL,
  numero_permis VARCHAR(50) NULL,
  telephone VARCHAR(20) NULL,
  nom VARCHAR(100) NULL,
  prenom VARCHAR(100) NULL,
  raison TEXT NULL,
  bloque_par CHAR(36) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Admin par défaut (mot de passe: Admin@1234)
INSERT IGNORE INTO users (id, nom, prenom, email, mot_de_passe, role, statut, email_verifie)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Admin',
  'TunisRide',
  'admin@tunisride.tn',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'admin',
  'actif',
  TRUE
);

-- Arrêts principaux
INSERT IGNORE INTO arrets (gouvernorat_id, nom, adresse, latitude, longitude) VALUES
(1,'Gare Tunis-Ville','Place de Barcelone, Tunis',36.7992,10.1800),
(1,'Bab El Bhar','Avenue Habib Bourguiba, Tunis',36.7972,10.1802),
(15,'Gare Sfax','Avenue Habib Bourguiba, Sfax',34.7351,10.7605),
(15,'Centre Sfax','Place Hedi Chaker, Sfax',34.7406,10.7603),
(12,'Gare Sousse','Boulevard de la Corniche, Sousse',35.8245,10.6346),
(12,'Centre Sousse','Avenue Léopold Senghor, Sousse',35.8282,10.6390),
(13,'Centre Monastir','Avenue de la République, Monastir',35.7643,10.8113),
(5,'Centre Nabeul','Avenue Habib Bourguiba, Nabeul',36.4561,10.7376),
(16,'Gare Kairouan','Avenue Ibn El Jazzar, Kairouan',35.6712,10.1005),
(19,'Centre Gabès','Avenue Habib Bourguiba, Gabès',33.8815,10.0982),
(20,'Centre Medenine','Avenue Habib Bourguiba, Medenine',33.3549,10.5055),
(22,'Centre Gafsa','Avenue Habib Bourguiba, Gafsa',34.4311,8.7757),
(7,'Gare Bizerte','Rue de la Victoire, Bizerte',37.2744,9.8739),
(8,'Centre Béja','Avenue Habib Bourguiba, Béja',36.7256,9.1817),
(17,'Centre Kasserine','Avenue Habib Bourguiba, Kasserine',35.1676,8.8365);
