/**
 * Lab Backend — API Router
 * Mounts all sub-routers under /api
 */

import express from 'express';
import authRouter from './auth.js';
import analyticsRouter from './analytics.js';
import labExperimentsRouter from './lab-experiments.js';
import emotionVisualizerRouter from './lab-emotion-visualizer.js';
import storyWeaverRouter from './lab-story-weaver.js';
import battleArenaRouter from './lab-battle-arena.js';
import { rateLimiters } from '../lib/cache.js';

const router = express.Router();

// Health
router.get('/health', (_req, res) => res.json({ status: 'ok', service: 'lab-backend', timestamp: new Date().toISOString() }));

// Auth (login / register / me)
router.use('/auth', authRouter);

// Analytics
router.use('/analytics', rateLimiters.apiLimiter, analyticsRouter);

// Lab — experiments (simple endpoints)
router.use('/lab', rateLimiters.apiLimiter, labExperimentsRouter);

// Lab — emotion visualizer
router.use('/lab/emotion-visualizer', rateLimiters.apiLimiter, emotionVisualizerRouter);

// Lab — story weaver
router.use('/lab/story-weaver', rateLimiters.apiLimiter, storyWeaverRouter);

// Lab — battle arena
router.use('/lab/battle-arena', rateLimiters.apiLimiter, battleArenaRouter);

export default router;
