/**
 * LIVE SUPPORT BACKEND — API ROUTER (port 3012)
 * Mounts: auth, support, live-support, contact
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

import authRouter from './auth.js';
import supportRouter from './support.js';
import liveSupportRouter from './live-support-routes.js';
import { requireAuth } from '../lib/auth-middleware.js';

const router = express.Router();

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { success: false, message: 'API rate limit exceeded, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ── Health ──────────────────────────────────────────────────────

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Live Support API is healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
});

// ── Auth ────────────────────────────────────────────────────────

router.use('/auth', apiLimiter);
router.use('/auth', authRouter);

// ── Support (legacy ticket routes from backend) ────────────────

router.use('/support', apiLimiter);
router.use('/support', supportRouter);

// ── Live Support (AI chat + ticket management) ─────────────────

router.use('/live-support', apiLimiter);
router.use('/live-support', liveSupportRouter);

// ── 404 ─────────────────────────────────────────────────────────

router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Live Support API endpoint not found',
    path: req.originalUrl,
    method: req.method,
  });
});

// ── Error Handling ──────────────────────────────────────────────

router.use((error, req, res, _next) => {
  console.error('Live Support API Error:', error);

  if (error.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: 'Validation error', errors: Object.values(error.errors).map(e => e.message) });
  }
  if (error.name === 'JsonWebTokenError') return res.status(401).json({ success: false, message: 'Invalid token' });
  if (error.name === 'TokenExpiredError') return res.status(401).json({ success: false, message: 'Token expired' });
  if (error.name?.startsWith('PrismaClient')) return res.status(500).json({ success: false, message: 'Database error' });

  res.status(500).json({ success: false, message: 'Internal server error' });
});

export default router;
