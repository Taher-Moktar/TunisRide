const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token manquant' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Vérifier statut en base à chaque requête
    const [rows] = await pool.execute(
      'SELECT statut, suspension_fin, suspension_raison FROM users WHERE id = ?',
      [decoded.id]
    );

    if (!rows.length) {
      return res.status(401).json({ message: 'Compte introuvable.', code: 'ACCOUNT_NOT_FOUND' });
    }

    const { statut, suspension_fin, suspension_raison } = rows[0];

    // Bloqué -> déconnexion forcée
    if (statut === 'bloqué') {
      return res.status(401).json({
        message: 'Votre compte a été bloqué. Contactez le support.',
        code: 'ACCOUNT_BLOCKED'
      });
    }

    // Suspendu -> vérifier si la suspension est encore active
    if (statut === 'suspendu') {
      const maintenant = new Date();
      const fin = suspension_fin ? new Date(suspension_fin) : null;

      if (fin && fin > maintenant) {
        // Suspension active : on laisse passer avec l'info attachée
        req.user = { ...decoded, statut: 'suspendu', suspension_fin, suspension_raison };
        return next();
      }

      // Suspension expirée -> reset automatique
      await pool.execute(
        "UPDATE users SET statut = 'actif', suspension_fin = NULL, suspension_raison = NULL WHERE id = ?",
        [decoded.id]
      );
      console.log(`[Auth] Suspension expirée auto-levée pour user ${decoded.id}`);
    }

    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token invalide ou expiré' });
  }
};

const isAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Accès refusé - Administrateur requis' });
  }
  next();
};

// Conducteur validé ou admin - vérification du rôle uniquement
// La vérification du statut conducteur (DB) est faite dans le controller
const isConducteurValide = (req, res, next) => {
  const role = req.user?.role;
  if (role !== 'conducteur' && role !== 'les_deux' && role !== 'admin') {
    return res.status(403).json({ message: 'Accès refusé - Conducteur validé requis' });
  }
  next();
};

// Bloque les actions de création pour les comptes suspendus
const checkNotSuspendu = (req, res, next) => {
  if (req.user?.statut === 'suspendu') {
    const fin = req.user.suspension_fin
      ? new Date(req.user.suspension_fin).toLocaleDateString('fr-TN')
      : '?';
    return res.status(403).json({
      message: `Votre compte est suspendu jusqu'au ${fin}. Raison : ${req.user.suspension_raison || 'non précisée'}.`,
      code: 'ACCOUNT_SUSPENDED',
      suspension_fin: req.user.suspension_fin
    });
  }
  next();
};

module.exports = { verifyToken, isAdmin, isConducteurValide, checkNotSuspendu };
