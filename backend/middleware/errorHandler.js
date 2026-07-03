function errorHandler(err, req, res, next) {
  console.error('Erreur:', err.message);
  console.error(err.stack);

  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: err.message });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Cette entrée existe déjà.' });
  }

  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Fichier trop volumineux (max 5MB).' });
    }
    return res.status(400).json({ message: 'Erreur upload: ' + err.message });
  }

  res.status(err.status || 500).json({
    message: err.message || 'Erreur interne du serveur'
  });
}

module.exports = errorHandler;
