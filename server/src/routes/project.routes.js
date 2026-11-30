import express from 'express';
import { z } from 'zod';
import { Room } from '../models/Room.js';
import { Project } from '../models/Project.js';
import { File } from '../models/File.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { SUPPORTED_LANGUAGES } from '../services/judge0.service.js';
import { yjsManager } from '../services/yjs.service.js';

const router = express.Router();

const createFileSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'File name is required').max(100),
    language: z.string().optional(),
    content: z.string().optional(),
  }),
});

const updateFileSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    language: z.string().optional(),
    content: z.string().optional(),
  }),
});

// Helper to determine language by file extension
function inferLanguage(fileName) {
  const ext = fileName.split('.').pop()?.toLowerCase();
  const match = SUPPORTED_LANGUAGES.find((l) => l.extension === ext);
  return match ? match.id : 'javascript';
}

// GET /api/rooms/:roomId/projects
router.get('/rooms/:roomId/projects', authenticate, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const project = await Project.findOne({ roomId });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const files = await File.find({ roomId, projectId: project._id }).sort({ isDefault: -1, name: 1 });
    res.json({ success: true, project, files });
  } catch (err) {
    next(err);
  }
});

// POST /api/rooms/:roomId/files - Create a file
router.post('/rooms/:roomId/files', authenticate, validate(createFileSchema), async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { name, language, content } = req.validated.body;

    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    // Check editor permission
    const currentUserId = req.user._id.toString();
    const ownerIdStr = (room.ownerId?._id || room.ownerId)?.toString();
    const isOwner = ownerIdStr === currentUserId;
    let participant = room.participants.find((p) => (p.user?._id || p.user)?.toString() === currentUserId);

    if (!isOwner && !participant && room.accessType !== 'private') {
      room.participants.push({ user: req.user._id, role: 'editor', joinedAt: new Date() });
      await room.save().catch(console.error);
      participant = { user: req.user._id, role: 'editor' };
    }

    const canEdit = isOwner || (participant && participant.role !== 'viewer');

    if (!canEdit) {
      return res.status(403).json({ success: false, message: 'Viewer role cannot create files.' });
    }

    let project = await Project.findOne({ roomId });
    if (!project) {
      project = await Project.create({ name: 'Main Project', roomId, ownerId: req.user._id });
    }

    // Check duplicate file name
    const existing = await File.findOne({ roomId, name });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A file with this name already exists in this room.' });
    }

    const resolvedLanguage = language || inferLanguage(name);
    const langConfig = SUPPORTED_LANGUAGES.find((l) => l.id === resolvedLanguage);
    const initialContent = content !== undefined ? content : (langConfig?.defaultCode || '');

    const newFile = await File.create({
      name,
      path: `/${name}`,
      language: resolvedLanguage,
      content: initialContent,
      roomId,
      projectId: project._id,
      isDefault: false,
      lastModifiedBy: req.user._id,
    });

    // Initialize in Yjs cache
    await yjsManager.getOrCreateDoc(roomId, newFile._id.toString());

    // Broadcast file creation to room sockets
    const io = req.app.get('io');
    if (io) {
      io.to(roomId).emit('file:created', newFile);
    }

    res.status(201).json({
      success: true,
      message: 'File created successfully.',
      file: newFile,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/files/:fileId - Update file
router.patch('/files/:fileId', authenticate, validate(updateFileSchema), async (req, res, next) => {
  try {
    const { fileId } = req.params;
    const { name, language, content } = req.validated.body;

    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found.' });
    }

    const room = await Room.findOne({ roomId: file.roomId });
    const isOwner = room && room.ownerId.toString() === req.user._id.toString();
    const participant = room?.participants.find((p) => p.user.toString() === req.user._id.toString());
    const canEdit = isOwner || (participant && participant.role === 'editor');

    if (!canEdit) {
      return res.status(403).json({ success: false, message: 'Viewer role cannot edit files.' });
    }

    if (name && name !== file.name) {
      const duplicate = await File.findOne({ roomId: file.roomId, name, _id: { $ne: file._id } });
      if (duplicate) {
        return res.status(400).json({ success: false, message: 'A file with this name already exists.' });
      }
      file.name = name;
      file.path = `/${name}`;
      if (!language) {
        file.language = inferLanguage(name);
      }
    }

    if (language) file.language = language;
    if (content !== undefined) file.content = content;
    file.lastModifiedBy = req.user._id;

    await file.save();

    const io = req.app.get('io');
    if (io) {
      io.to(file.roomId).emit('file:updated', file);
    }

    res.json({
      success: true,
      message: 'File updated successfully.',
      file,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/files/:fileId - Delete file
router.delete('/files/:fileId', authenticate, async (req, res, next) => {
  try {
    const { fileId } = req.params;

    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found.' });
    }

    // Check count of files in room
    const fileCount = await File.countDocuments({ roomId: file.roomId });
    if (fileCount <= 1) {
      return res.status(400).json({ success: false, message: 'Cannot delete the only remaining file in the room.' });
    }

    const room = await Room.findOne({ roomId: file.roomId });
    const isOwner = room && room.ownerId.toString() === req.user._id.toString();
    const participant = room?.participants.find((p) => p.user.toString() === req.user._id.toString());
    const canEdit = isOwner || (participant && participant.role === 'editor');

    if (!canEdit) {
      return res.status(403).json({ success: false, message: 'Viewer role cannot delete files.' });
    }

    // Cleanup file in Yjs
    const key = yjsManager.getDocKey(file.roomId, file._id.toString());
    const docState = yjsManager.docs.get(key);
    if (docState) {
      docState.doc.destroy();
      yjsManager.docs.delete(key);
    }

    await File.deleteOne({ _id: file._id });

    const io = req.app.get('io');
    if (io) {
      io.to(file.roomId).emit('file:deleted', { fileId: file._id.toString() });
    }

    // If deleted file was default, make another file default
    if (file.isDefault) {
      await File.findOneAndUpdate({ roomId: file.roomId }, { isDefault: true });
    }

    res.json({ success: true, message: 'File deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;

