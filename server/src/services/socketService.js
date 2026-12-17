import { Server } from 'socket.io';
import { verifyToken } from '../config/jwt.js';
import { Conversation } from '../models/Conversation.js';

let io = null;
// Map<userId, Set<socketId>> so multi-tab sessions don't mark user offline when one tab closes
const onlineUsers = new Map();

const getAllowedOrigins = () => {
  const origins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return origins.length === 1 ? origins[0] : origins;
};

const addOnlineSocket = (userId, socketId) => {
  const key = userId.toString();
  if (!onlineUsers.has(key)) {
    onlineUsers.set(key, new Set());
  }
  onlineUsers.get(key).add(socketId);
};

const removeOnlineSocket = (userId, socketId) => {
  const key = userId.toString();
  const sockets = onlineUsers.get(key);
  if (!sockets) return;
  sockets.delete(socketId);
  if (sockets.size === 0) {
    onlineUsers.delete(key);
  }
};

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: getAllowedOrigins(),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authenticate socket connections via JWT handshake token
  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = verifyToken(token);
      socket.userId = decoded.id?.toString();
      socket.userRole = decoded.role;
      if (!socket.userId) {
        return next(new Error('Invalid token payload'));
      }
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired socket token'));
    }
  });

  io.on('connection', (socket) => {
    addOnlineSocket(socket.userId, socket.id);
    io.emit('online_users', Array.from(onlineUsers.keys()));

    socket.on('register_user', () => {
      addOnlineSocket(socket.userId, socket.id);
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });

    socket.on('join_conversation', async (conversationId) => {
      if (!conversationId) return;
      try {
        const convo = await Conversation.findById(conversationId).select('participants');
        if (convo && convo.participants.some((p) => p.toString() === socket.userId)) {
          socket.join(conversationId.toString());
        }
      } catch {
        // Ignore invalid conversation id
      }
    });

    socket.on('leave_conversation', (conversationId) => {
      if (conversationId) {
        socket.leave(conversationId.toString());
      }
    });

    socket.on('typing', ({ conversationId, userName }) => {
      if (!conversationId) return;
      socket.to(conversationId.toString()).emit('user_typing', {
        userId: socket.userId,
        userName: userName || 'User',
      });
    });

    socket.on('stop_typing', ({ conversationId }) => {
      if (!conversationId) return;
      socket.to(conversationId.toString()).emit('user_stop_typing', {
        userId: socket.userId,
      });
    });

    socket.on('disconnect', () => {
      removeOnlineSocket(socket.userId, socket.id);
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });
  });

  return io;
};

export const getIO = () => io;

export const sendNotificationToUser = (userId, notification) => {
  if (!io || !userId) return;
  const sockets = onlineUsers.get(userId.toString());
  if (sockets) {
    sockets.forEach((socketId) => {
      io.to(socketId).emit('new_notification', notification);
    });
  }
};
