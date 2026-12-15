import { Server } from 'socket.io';

let io = null;
const onlineUsers = new Map(); // userId -> socketId

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    // console.log(`[Socket] Client connected: ${socket.id}`);

    socket.on('register_user', (userId) => {
      if (userId) {
        onlineUsers.set(userId.toString(), socket.id);
        io.emit('online_users', Array.from(onlineUsers.keys()));
      }
    });

    socket.on('join_conversation', (conversationId) => {
      socket.join(conversationId);
    });

    socket.on('leave_conversation', (conversationId) => {
      socket.leave(conversationId);
    });

    socket.on('send_message', (data) => {
      const { conversationId, message } = data;
      socket.to(conversationId).emit('receive_message', message);
    });

    socket.on('typing', ({ conversationId, userId, userName }) => {
      socket.to(conversationId).emit('user_typing', { userId, userName });
    });

    socket.on('stop_typing', ({ conversationId, userId }) => {
      socket.to(conversationId).emit('user_stop_typing', { userId });
    });

    socket.on('disconnect', () => {
      for (const [userId, sId] of onlineUsers.entries()) {
        if (sId === socket.id) {
          onlineUsers.delete(userId);
          break;
        }
      }
      io.emit('online_users', Array.from(onlineUsers.keys()));
      // console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => io;

export const sendNotificationToUser = (userId, notification) => {
  if (!io || !userId) return;
  const socketId = onlineUsers.get(userId.toString());
  if (socketId) {
    io.to(socketId).emit('new_notification', notification);
  }
};
