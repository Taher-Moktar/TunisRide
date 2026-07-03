const express = require('express');
const router = express.Router();
const { verifyToken, isAdmin } = require('../middleware/auth');
const {
  getDashboard, getStatistiques, getUsers, bloquerUser, debloquerUser, deleteUser,
  suspendreUser, annulerSuspension, getConducteursSuspendus,
  getConducteursPending, validerConducteur, refuserConducteur, validerDocument,
  getConducteurDetails, getUserDetails,
  getTrajets, getAdminSignalements, traiterSignalement, actionSignalement,
  getAdminSOS, resoudreSOS, updateSOSStatut,
  getChatStats,
  getAdminReservations, adminAnnulerReservation,
  getPublicStats,
  getBlacklist, retirerBlacklist,
  getTrackingTrajets
} = require('../controllers/adminController');

// Route publique (pas d'auth)
router.get('/stats/public', getPublicStats);

// Routes admin protégées
router.use(verifyToken, isAdmin);

router.get('/dashboard', getDashboard);
router.get('/statistiques', getStatistiques);
router.get('/users', getUsers);
router.get('/users/:id', getUserDetails);
router.put('/users/:id/bloquer', bloquerUser);
router.put('/users/:id/debloquer', debloquerUser);
router.put('/users/:id/suspendre', suspendreUser);
router.put('/users/:id/annuler-suspension', annulerSuspension);
router.get('/conducteurs/suspendus', getConducteursSuspendus);
router.delete('/users/:id', deleteUser);
router.get('/conducteurs/pending', getConducteursPending);
router.get('/conducteurs/:id/details', getConducteurDetails);
router.put('/conducteurs/:id/valider', validerConducteur);
router.put('/conducteurs/:id/refuser', refuserConducteur);
router.put('/conducteurs/:id/valider-document', validerDocument);
router.get('/trajets', getTrajets);
router.get('/reservations', getAdminReservations);
router.put('/reservations/:id/annuler', adminAnnulerReservation);
router.get('/signalements', getAdminSignalements);
router.put('/signalements/:id/traiter', traiterSignalement);
router.put('/signalements/:id/action', actionSignalement);
router.put('/signalements/:id/traiter-chat', traiterSignalement);
router.get('/sos', getAdminSOS);
router.put('/sos/:id/resoudre', resoudreSOS);
router.put('/sos/:id/statut', updateSOSStatut);
router.get('/chat/stats', getChatStats);
router.get('/blacklist', getBlacklist);
router.delete('/blacklist/:id', retirerBlacklist);
router.get('/tracking', getTrackingTrajets);

module.exports = router;
