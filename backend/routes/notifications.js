const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { getNotifications, markAsRead, markAllAsRead, deleteNotification, deleteAllNotifications } = require('../controllers/notificationController');

router.get('/', verifyToken, getNotifications);
router.put('/lu-tout', verifyToken, markAllAsRead);
router.put('/:id/lu', verifyToken, markAsRead);
router.delete('/tout', verifyToken, deleteAllNotifications);
router.delete('/:id', verifyToken, deleteNotification);

module.exports = router;
