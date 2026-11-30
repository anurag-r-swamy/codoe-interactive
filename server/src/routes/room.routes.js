import express from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { Room } from '../models/Room.js';
import { Project } from '../models/Project.js';
import { File } from '../models/File.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { SUPPORTED_LANGUAGES } from '../services/judge0.service.js';
import { yjsManager } from '../services/yjs.service.js';

const router = express.Router();

function generateRoomId() {
  const bytes = crypto.randomBytes(4).toString('hex');
  return `room-${bytes.slice(0, 4)}-${bytes.slice(4, 8)}`;
}

const createRoomSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Room name is required').max(100),
    description: z.string().max(500).optional(),
    language: z.string().default('javascript'),
    accessType: z.enum(['public', 'private', 'invite']).default('public'),
    passcode: z.string().max(50).optional(),
  }),
});

const updateRoomSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    language: z.string().optional(),
    accessType: z.enum(['public', 'private', 'invite']).optional(),
  }),
});

// GET /api/rooms - List accessible rooms
router.get('/', authenticate, async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { filter = 'all', search = '' } = req.query;

    const query = { isArchived: false };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { roomId: { $regex: search, $options: 'i' } },
      ];
    }

    if (filter === 'owned') {
      query.ownerId = userId;
    } else if (filter === 'joined') {
      query['participants.user'] = userId;
      query.ownerId = { $ne: userId };
    } else {
      // 'all' includes rooms owned, rooms joined, and public rooms
      query.$or = [
        { ownerId: userId },
        { 'participants.user': userId },
        { accessType: 'public' },
      ];
      if (search) {
        query.$and = [
          {
            $or: [
              { name: { $regex: search, $options: 'i' } },
              { description: { $regex: search, $options: 'i' } },
              { roomId: { $regex: search, $options: 'i' } },
            ],
          },
        ];
      }
    }

    const rooms = await Room.find(query)
      .populate('ownerId', 'username displayName avatar color')
      .populate('participants.user', 'username displayName avatar color')
      .sort({ updatedAt: -1 })
      .limit(50);

    res.json({
      success: true,
      count: rooms.length,
      rooms,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/rooms - Create a new room
router.post('/', authenticate, validate(createRoomSchema), async (req, res, next) => {
  try {
    const { name, description = '', language, accessType, passcode = '' } = req.validated.body;
    const roomId = generateRoomId();

    const selectedLang = SUPPORTED_LANGUAGES.find((l) => l.id === language) || SUPPORTED_LANGUAGES[0];

    // Create Room document
    const room = await Room.create({
      name,
      description,
      roomId,
      ownerId: req.user._id,
      language: selectedLang.id,
      accessType,
      passcode,
      participants: [
        {
          user: req.user._id,
          role: 'owner',
          joinedAt: new Date(),
        },
      ],
    });

    // Create Main Project
    const project = await Project.create({
      name: `${name} Project`,
      roomId: room.roomId,
      ownerId: req.user._id,
    });

    // Create Initial Starter File
    const defaultFileName = `main.${selectedLang.extension}`;
    const initialFile = await File.create({
      name: defaultFileName,
      path: `/${defaultFileName}`,
      language: selectedLang.id,
      content: selectedLang.defaultCode,
      roomId: room.roomId,
      projectId: project._id,
      isDefault: true,
      lastModifiedBy: req.user._id,
    });

    // Pre-seed Yjs doc
    await yjsManager.getOrCreateDoc(room.roomId, initialFile._id.toString());

    const populatedRoom = await Room.findById(room._id)
      .populate('ownerId', 'username displayName avatar color')
      .populate('participants.user', 'username displayName avatar color');

    res.status(201).json({
      success: true,
      message: 'Room created successfully!',
      room: populatedRoom,
      project,
      initialFile,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/rooms/:roomId - Get room details
router.get('/:roomId', optionalAuthenticate, async (req, res, next) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findOne({ roomId, isArchived: false })
      .populate('ownerId', 'username displayName avatar color')
      .populate('participants.user', 'username displayName avatar color');

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Coding room not found.',
      });
    }

    const currentUserId = req.user?._id?.toString();
    const ownerIdStr = (room.ownerId?._id || room.ownerId)?.toString();
    const isOwner = Boolean(currentUserId && ownerIdStr === currentUserId);
    let participant = currentUserId
      ? room.participants.find((p) => (p.user?._id || p.user)?.toString() === currentUserId)
      : null;

    // Check private room access
    if (room.accessType === 'private' && !isOwner && !participant) {
      return res.status(403).json({
        success: false,
        message: 'This room is private. You need an invitation from the owner to enter.',
        requiresPasscode: !!room.passcode,
      });
    }

    // Auto-enroll authenticated user as editor if not already in participants list
    if (currentUserId && !isOwner && !participant) {
      room.participants.push({
        user: req.user._id,
        role: 'editor',
        joinedAt: new Date(),
      });
      await room.save().catch((e) => console.warn('[Auto-enroll error]:', e.message));
      participant = { user: req.user, role: 'editor', joinedAt: new Date() };
    }

    const role = isOwner ? 'owner' : participant ? participant.role : 'editor';

    // Fetch room files and project
    const project = await Project.findOne({ roomId });
    const files = project ? await File.find({ roomId, projectId: project._id }).sort({ isDefault: -1, name: 1 }) : [];

    res.json({
      success: true,
      room,
      project,
      files,
      userRole: role,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/rooms/:roomId/join - Join room
router.post('/:roomId/join', authenticate, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { passcode = '' } = req.body;
    const userId = req.user._id;

    const room = await Room.findOne({ roomId, isArchived: false });
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Coding room not found.',
      });
    }

    const isOwner = room.ownerId.toString() === userId.toString();
    const existingIndex = room.participants.findIndex(
      (p) => p.user.toString() === userId.toString()
    );

    // If private or requires passcode
    if (!isOwner && room.passcode && room.passcode !== passcode && existingIndex === -1) {
      return res.status(401).json({
        success: false,
        message: 'Invalid room passcode.',
        requiresPasscode: true,
      });
    }

    if (existingIndex === -1) {
      room.participants.push({
        user: userId,
        role: isOwner ? 'owner' : 'editor',
        joinedAt: new Date(),
      });
      await room.save();
    }

    const populated = await Room.findById(room._id)
      .populate('ownerId', 'username displayName avatar color')
      .populate('participants.user', 'username displayName avatar color');

    res.json({
      success: true,
      message: 'Joined room successfully.',
      room: populated,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/rooms/:roomId/leave - Leave room
router.post('/:roomId/leave', authenticate, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const userId = req.user._id;

    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    // Owner cannot leave, they can archive or delete
    if (room.ownerId.toString() === userId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Owner cannot leave room. You may delete or archive the room instead.',
      });
    }

    room.participants = room.participants.filter(
      (p) => p.user.toString() !== userId.toString()
    );
    await room.save();

    res.json({ success: true, message: 'Left room successfully.' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/rooms/:roomId - Update room details (owner only)
router.patch('/:roomId', authenticate, validate(updateRoomSchema), async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const room = await Room.findOne({ roomId });

    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    if (room.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the room owner can modify room settings.' });
    }

    const { name, description, language, accessType } = req.validated.body;
    if (name) room.name = name;
    if (description !== undefined) room.description = description;
    if (language) room.language = language;
    if (accessType) room.accessType = accessType;

    await room.save();

    const populated = await Room.findById(room._id)
      .populate('ownerId', 'username displayName avatar color')
      .populate('participants.user', 'username displayName avatar color');

    res.json({ success: true, message: 'Room updated.', room: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/rooms/:roomId/role - Update user role in room (owner only)
router.patch('/:roomId/role', authenticate, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { targetUserId, role } = req.body;

    if (!['editor', 'viewer'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Role must be editor or viewer.' });
    }

    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    if (room.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only room owner can change roles.' });
    }

    const p = room.participants.find((item) => item.user.toString() === targetUserId);
    if (!p) {
      return res.status(404).json({ success: false, message: 'Participant not found in this room.' });
    }

    p.role = role;
    await room.save();

    res.json({ success: true, message: `Role updated to ${role}.`, participants: room.participants });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/rooms/:roomId - Delete room (owner only)
router.delete('/:roomId', authenticate, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const room = await Room.findOne({ roomId });

    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    if (room.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the room owner can delete this room.' });
    }

    // Clean up Yjs docs
    await yjsManager.cleanupRoom(roomId);

    // Delete DB records
    await File.deleteMany({ roomId });
    await Project.deleteMany({ roomId });
    await Room.deleteOne({ _id: room._id });

    res.json({ success: true, message: 'Room deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;

