import express from 'express';
import { z } from 'zod';
import { Message } from '../models/Message.js';
import { Room } from '../models/Room.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const sendMessageSchema = z.object({
  body: z.object({
    content: z.string().min(1, 'Message cannot be empty').max(2000),
  }),
});

// GET /api/rooms/:roomId/messages
router.get('/:roomId/messages', authenticate, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { limit = 100, before } = req.query;

    const query = { roomId };
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    const messages = await Message.find(query)
      .populate('senderId', 'username displayName avatar color')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit, 10));

    res.json({
      success: true,
      messages: messages.reverse(),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/rooms/:roomId/messages
router.post('/:roomId/messages', authenticate, validate(sendMessageSchema), async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { content } = req.validated.body;

    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    const newMessage = await Message.create({
      roomId,
      senderId: req.user._id,
      content,
    });

    const populated = await Message.findById(newMessage._id).populate(
      'senderId',
      'username displayName avatar color'
    );

    const io = req.app.get('io');
    if (io) {
      io.to(roomId).emit('chat:message', populated);
    }

    res.status(201).json({
      success: true,
      message: populated,
    });
  } catch (err) {
    next(err);
  }
});

export default router;

