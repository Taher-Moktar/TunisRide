CREATE TABLE IF NOT EXISTS temoignages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  commentaire TEXT NOT NULL,
  note INT DEFAULT 5,
  statut ENUM('en_attente','publié','refusé') DEFAULT 'en_attente',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
