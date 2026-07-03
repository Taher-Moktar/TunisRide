const { Server } = require('socket.io');

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.io] Client connecté: ${socket.id}`);

    // Rejoindre une room utilisateur
    socket.on('join_user', (userId) => {
      socket.join(`user_${userId}`);
      console.log(`[Socket.io] User ${userId} rejoint sa room`);
    });

    // Rejoindre la room admin (tracking)
    socket.on('join_admin', () => {
      socket.join('admins');
      console.log(`[Socket.io] Admin rejoint room admins`);
    });

    // Rejoindre la room d'un trajet
    socket.on('join_trajet', (trajetId) => {
      socket.join(`trajet_${trajetId}`);
    });

    // Quitter la room d'un trajet
    socket.on('leave_trajet', (trajetId) => {
      socket.leave(`trajet_${trajetId}`);
    });

    // Message de chat (trajet public)
    socket.on('send_message', (data) => {
      io.to(`trajet_${data.trajet_id}`).emit('new_message', data);
    });

    // Rejoindre une conversation privée
    socket.on('join_conversation', (conversationId) => {
      socket.join(`conv_${conversationId}`);
      console.log(`[Socket.io] ${socket.id} rejoint conv_${conversationId}`);
    });

    // Quitter une conversation privée
    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conv_${conversationId}`);
    });

    // Indicateur "en train d'écrire"
    socket.on('typing', (data) => {
      socket.to(`conv_${data.conversation_id}`).emit('user_typing', {
        conversation_id: data.conversation_id,
        user_id: data.user_id
      });
    });

    socket.on('stop_typing', (data) => {
      socket.to(`conv_${data.conversation_id}`).emit('user_stop_typing', {
        conversation_id: data.conversation_id
      });
    });

    // Position GPS conducteur
    socket.on('update_position', (data) => {
      io.to(`trajet_${data.trajet_id}`).emit('position_updated', data);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.io] Client déconnecté: ${socket.id}`);
    });
  });

  return io;
}

function getIO() {
  if (!io) throw new Error('Socket.io non initialisé');
  return io;
}

module.exports = { initSocket, getIO };
