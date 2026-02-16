/**
 * USER PREFERENCES ROUTES
 * Stores all client-side preferences in PostgreSQL:
 *   - Per-agent chat settings (temperature, maxTokens, mode, systemPrompt)
 *   - Per-agent chat themes
 *   - Site theme
 *   - Chat history (optional bulk sync)
 *
 * GET  /api/user/preferences         — load all preferences
 * PUT  /api/user/preferences         — save all preferences
 * PUT  /api/user/preferences/agent-settings/:agentId  — save settings for one agent
 * PUT  /api/user/preferences/agent-theme/:agentId     — save theme for one agent
 * PUT  /api/user/preferences/site-theme               — save global site theme
 */

import express from 'express';
import prisma from '../lib/prisma.js';

const router = express.Router();

// ── Auth middleware ──────────────────────────────────────────────
async function authenticateUser(req, res, next) {
  try {
    const sessionId = req.cookies?.session_id || req.cookies?.sessionId;
    if (!sessionId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    const user = await prisma.user.findFirst({
      where: { sessionId, sessionExpiry: { gt: new Date() } },
    });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid or expired session' });
    }
    req.userId = user.id;
    next();
  } catch (error) {
    console.error('[user-preferences] Auth error:', error.message);
    res.status(500).json({ success: false, message: 'Authentication failed' });
  }
}

router.use(authenticateUser);

// Helper to safely parse JSON fields from DB
function safeJsonParse(val, fallback = {}) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

// ── GET /api/user/preferences ───────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const prefs = await prisma.userPreferences.findUnique({
      where: { userId: req.userId },
    });

    if (!prefs) {
      return res.json({
        success: true,
        data: {
          agentSettings: {},
          agentThemes: {},
          siteTheme: 'light',
          chatHistory: {},
        },
      });
    }

    res.json({
      success: true,
      data: {
        agentSettings: safeJsonParse(prefs.agentSettings, {}),
        agentThemes: safeJsonParse(prefs.agentThemes, {}),
        siteTheme: prefs.siteTheme || 'light',
        chatHistory: safeJsonParse(prefs.chatHistory, {}),
      },
    });
  } catch (error) {
    console.error('[user-preferences] GET error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to load preferences' });
  }
});

// ── PUT /api/user/preferences ───────────────────────────────────
// Full save — replaces everything
router.put('/', async (req, res) => {
  try {
    const { agentSettings, agentThemes, siteTheme, chatHistory } = req.body;

    const data = {
      agentSettings: JSON.stringify(agentSettings || {}),
      agentThemes: JSON.stringify(agentThemes || {}),
      siteTheme: String(siteTheme || 'light'),
      chatHistory: JSON.stringify(chatHistory || {}),
    };

    await prisma.userPreferences.upsert({
      where: { userId: req.userId },
      update: data,
      create: { userId: req.userId, ...data },
    });

    res.json({ success: true, message: 'Preferences saved' });
  } catch (error) {
    console.error('[user-preferences] PUT error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to save preferences' });
  }
});

// ── PUT /api/user/preferences/agent-settings/:agentId ───────────
// Partial update — merge settings for a single agent
router.put('/agent-settings/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const settings = req.body; // { temperature, maxTokens, mode, systemPrompt, provider, model }

    // Get existing prefs or create default
    let prefs = await prisma.userPreferences.findUnique({
      where: { userId: req.userId },
    });

    const currentSettings = prefs ? safeJsonParse(prefs.agentSettings, {}) : {};
    currentSettings[agentId] = { ...currentSettings[agentId], ...settings };

    await prisma.userPreferences.upsert({
      where: { userId: req.userId },
      update: { agentSettings: JSON.stringify(currentSettings) },
      create: {
        userId: req.userId,
        agentSettings: JSON.stringify(currentSettings),
      },
    });

    res.json({ success: true, message: 'Agent settings saved' });
  } catch (error) {
    console.error('[user-preferences] agent-settings error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to save agent settings' });
  }
});

// ── PUT /api/user/preferences/agent-theme/:agentId ──────────────
router.put('/agent-theme/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const { theme } = req.body; // "default" | "neural"

    let prefs = await prisma.userPreferences.findUnique({
      where: { userId: req.userId },
    });

    const currentThemes = prefs ? safeJsonParse(prefs.agentThemes, {}) : {};
    currentThemes[agentId] = theme || 'default';

    await prisma.userPreferences.upsert({
      where: { userId: req.userId },
      update: { agentThemes: JSON.stringify(currentThemes) },
      create: {
        userId: req.userId,
        agentThemes: JSON.stringify(currentThemes),
      },
    });

    res.json({ success: true, message: 'Theme saved' });
  } catch (error) {
    console.error('[user-preferences] agent-theme error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to save theme' });
  }
});

// ── PUT /api/user/preferences/site-theme ────────────────────────
router.put('/site-theme', async (req, res) => {
  try {
    const { theme } = req.body; // "light" | "dark"

    await prisma.userPreferences.upsert({
      where: { userId: req.userId },
      update: { siteTheme: theme || 'light' },
      create: { userId: req.userId, siteTheme: theme || 'light' },
    });

    res.json({ success: true, message: 'Site theme saved' });
  } catch (error) {
    console.error('[user-preferences] site-theme error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to save site theme' });
  }
});

export default router;
