import express from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const updateProfileSchema = z.object({
  body: z.object({
    displayName: z.string().min(1).max(50).optional(),
    bio: z.string().max(250).optional(),
    avatar: z.string().url().or(z.literal('')).optional(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  }),
});

// GET /api/users/me
router.get('/me', authenticate, (req, res) => {
  res.json({
    success: true,
    user: req.user.toJSON(),
  });
});

// PATCH /api/users/me
router.patch('/me', authenticate, validate(updateProfileSchema), async (req, res, next) => {
  try {
    const { displayName, bio, avatar, color } = req.validated.body;
    const updates = {};
    if (displayName !== undefined) updates.displayName = displayName;
    if (bio !== undefined) updates.bio = bio;
    if (avatar !== undefined) updates.avatar = avatar;
    if (color !== undefined) updates.color = color;

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: updatedUser.toJSON(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;

