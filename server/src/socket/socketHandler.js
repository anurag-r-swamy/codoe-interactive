import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { Room } from '../models/Room.js';
import { Message } from '../models/Message.js';
import { yjsManager } from '../services/yjs.service.js';

// Active room users: roomId => Map<socketId, { user, role, activeFileId, lastActivity }>
const roomPresence = new Map();

export function setupSocketIO(io) {
  // Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token;

      if (!token && socket.handshake.headers?.cookie) {
        const cookies = socket.handshake.headers.cookie.split(';').reduce((acc, cookie) => {
          const [key, val] = cookie.trim().split('=');
          acc[key] = val;
          return acc;
        }, {});
        token = cookies.token;
      }

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(decoded.id).select('-passwordHash');

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid authentication token: ' + err.message));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    let currentRoomId = null;

    // Helper to get active participants list for a room
    const getRoomParticipants = (roomId) => {
      const roomMap = roomPresence.get(roomId);
      if (!roomMap) return [];
      const uniqueUsers = new Map();
      for (const presence of roomMap.values()) {
        const uid = presence.user._id?.toString() || presence.user.id?.toString();
        uniqueUsers.set(uid, {
          user: presence.user,
          role: presence.role,
          activeFileId: presence.activeFileId,
          lastActivity: presence.lastActivity,
        });
      }
      return Array.from(uniqueUsers.values());
    };

    // Client requests to join a room
    socket.on('room:join', async ({ roomId, passcode = '' }, callback) => {
      try {
        if (!roomId) {
          if (callback) callback({ success: false, message: 'Room ID required' });
          socket.emit('room:error', { message: 'Room ID required' });
          return;
        }

        const room = await Room.findOne({ roomId, isArchived: false });
        if (!room) {
          if (callback) callback({ success: false, message: 'Room not found' });
          socket.emit('room:error', { message: 'Room not found' });
          return;
        }

        const isOwner = room.ownerId.toString() === user._id.toString();
        let participant = room.participants.find(
          (p) => (p.user?._id || p.user)?.toString() === user._id.toString()
        );

        if (room.accessType === 'private' && !isOwner && !participant) {
          if (callback) callback({ success: false, message: 'Access denied. Private room.' });
          socket.emit('room:error', { message: 'Access denied. Private room.' });
          return;
        }

        if (room.passcode && !isOwner && !participant && room.passcode !== passcode) {
          if (callback) callback({ success: false, message: 'Invalid room passcode' });
          socket.emit('room:error', { message: 'Invalid room passcode' });
          return;
        }

        if (!isOwner && !participant) {
          room.participants.push({
            user: user._id,
            role: 'editor',
            joinedAt: new Date(),
          });
          await room.save().catch(console.error);
          participant = { user: user._id, role: 'editor' };
        }

        const role = isOwner ? 'owner' : participant ? participant.role : 'editor';

        // Leave previous room if any
        if (currentRoomId && currentRoomId !== roomId) {
          socket.leave(currentRoomId);
          const oldRoomMap = roomPresence.get(currentRoomId);
          if (oldRoomMap) {
            oldRoomMap.delete(socket.id);
            if (oldRoomMap.size === 0) roomPresence.delete(currentRoomId);
            io.to(currentRoomId).emit('presence:update', getRoomParticipants(currentRoomId));
            io.to(currentRoomId).emit('user:left', { user: user.toJSON(), socketId: socket.id });
          }
        }

        currentRoomId = roomId;
        socket.join(roomId);

        // Update presence map
        if (!roomPresence.has(roomId)) {
          roomPresence.set(roomId, new Map());
        }
        roomPresence.get(roomId).set(socket.id, {
          user: user.toJSON(),
          role,
          activeFileId: null,
          lastActivity: Date.now(),
        });

        const activeParticipants = getRoomParticipants(roomId);

        // Emit success to joiner
        socket.emit('room:joined', {
          roomId,
          role,
          participants: activeParticipants,
        });

        // Broadcast user joined to other peers
        socket.to(roomId).emit('user:joined', {
          user: user.toJSON(),
          role,
          socketId: socket.id,
        });

        io.to(roomId).emit('presence:update', activeParticipants);

        if (callback) {
          callback({ success: true, role, participants: activeParticipants });
        }
      } catch (err) {
        console.error('[Socket Join Error]:', err.message);
        if (callback) callback({ success: false, message: 'Internal socket error' });
        socket.emit('room:error', { message: err.message });
      }
    });

    // Client requests initial Yjs document state
    socket.on('document:sync', async ({ roomId, fileId }, callback) => {
      try {
        if (!roomId || !fileId) return;

        const stateUpdate = await yjsManager.getDocumentState(roomId, fileId);
        const base64Update = Buffer.from(stateUpdate).toString('base64');

        socket.emit('document:sync', {
          roomId,
          fileId,
          update: base64Update,
        });

        if (callback) {
          callback({ success: true, update: base64Update });
        }
      } catch (err) {
        console.error('[Document Sync Error]:', err.message);
        socket.emit('room:error', { message: 'Document synchronization error' });
      }
    });

    // Client sends Yjs document update
    socket.on('document:update', async ({ roomId, fileId, update }) => {
      try {
        if (!roomId || !fileId || !update) return;

        // Apply update to server Yjs document (debounced DB save happens in background)
        await yjsManager.applyUpdate(roomId, fileId, update, socket.id);

        // Broadcast delta immediately to all other collaborators in this room
        socket.to(roomId).emit('document:update', {
          roomId,
          fileId,
          update,
          senderSocketId: socket.id,
        });
      } catch (err) {
        console.error('[Document Update Error]:', err.message);
      }
    });

    // Ultra-lightweight real-time cursor movement (Google Sheets style, 0 database overhead)
    socket.on('cursor:move', ({ roomId, fileId, cursor, selection }) => {
      if (!roomId) return;
      socket.to(roomId).emit('cursor:move', {
        userId: user._id.toString(),
        displayName: user.displayName || user.username || 'Collaborator',
        color: user.color || '#6366f1',
        fileId,
        cursor,
        selection,
      });
    });

    // Real-time chat message
    socket.on('chat:send', async ({ roomId, content }, callback) => {
      try {
        if (!roomId || !content || !content.trim()) return;

        const newMsg = await Message.create({
          roomId,
          senderId: user._id,
          content: content.trim(),
        });

        const populated = await Message.findById(newMsg._id).populate(
          'senderId',
          'username displayName avatar color'
        );

        io.to(roomId).emit('chat:message', populated);

        if (callback) callback({ success: true, message: populated });
      } catch (err) {
        console.error('[Chat Socket Error]:', err.message);
        if (callback) callback({ success: false, message: 'Failed to send message' });
      }
    });

    // Code execution status announcement
    socket.on('execution:status', ({ roomId, status, language }) => {
      if (!roomId) return;
      socket.to(roomId).emit('execution:status', {
        user: {
          id: user._id,
          displayName: user.displayName,
          username: user.username,
        },
        status,
        language,
        timestamp: Date.now(),
      });
    });

    // Client leaves room
    socket.on('room:leave', ({ roomId }) => {
      if (roomId && roomPresence.has(roomId)) {
        socket.leave(roomId);
        const roomMap = roomPresence.get(roomId);
        roomMap.delete(socket.id);
        if (roomMap.size === 0) roomPresence.delete(roomId);

        io.to(roomId).emit('presence:update', getRoomParticipants(roomId));
        io.to(roomId).emit('user:left', { user: user.toJSON(), socketId: socket.id });
      }
      currentRoomId = null;
    });

    // On disconnect
    socket.on('disconnect', () => {
      if (currentRoomId && roomPresence.has(currentRoomId)) {
        const roomMap = roomPresence.get(currentRoomId);
        roomMap.delete(socket.id);
        if (roomMap.size === 0) roomPresence.delete(currentRoomId);

        io.to(currentRoomId).emit('presence:update', getRoomParticipants(currentRoomId));
        io.to(currentRoomId).emit('user:left', { user: user.toJSON(), socketId: socket.id });
      }
    });
  });
}
