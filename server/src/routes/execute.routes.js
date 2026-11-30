import express from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { executeCode, SUPPORTED_LANGUAGES } from '../services/judge0.service.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

// Strict rate limit on code execution requests (max 15 requests per minute per IP)
const executionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  message: {
    success: false,
    message: 'Too many code execution requests. Please wait a minute before running code again.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const executeSchema = z.object({
  body: z.object({
    language: z.string().min(1, 'Language is required'),
    sourceCode: z.string().min(1, 'Source code cannot be empty').max(50000, 'Source code exceeds maximum allowed size (50KB)'),
    stdin: z.string().max(10000).optional().default(''),
  }),
});

// GET /api/execute/languages
router.get('/languages', (req, res) => {
  res.json({
    success: true,
    languages: SUPPORTED_LANGUAGES,
  });
});

// POST /api/execute
router.post('/', authenticate, executionLimiter, validate(executeSchema), async (req, res, next) => {
  try {
    const { language, sourceCode, stdin } = req.validated.body;

    const result = await executeCode({
      language,
      sourceCode,
      stdin,
    });

    res.json({
      success: true,
      result,
    });
  } catch (err) {
    next(err);
  }
});

export default router;

