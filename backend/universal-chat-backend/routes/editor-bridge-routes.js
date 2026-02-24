/**
 * ============================================================================
 * EDITOR BRIDGE ROUTES — universal-chat-backend (port 3008)
 * ============================================================================
 *
 * REST API + SSE for real-time editor state management.
 * Auth:  requireAuth on all routes.
 *        requireSubscription on write operations (create, update, diff, delete, rename, bulk, undo, redo).
 *        Read-only operations (state, read, list, history, search, tree, events) are subscription-free.
 */

import { Router } from 'express';
import editorBridge from '../services/editor-bridge.js';
import { requireAuth } from '../lib/auth-middleware.js';
import { requireSubscription } from '../lib/plan-middleware.js';

const router = Router();

// All routes require authentication
router.use(requireAuth);

// ═══════════════════════════════════════════════════════════════════
// SESSION MANAGEMENT
// ═══════════════════════════════════════════════════════════════════

router.post('/session/open', async (req, res) => {
  try {
    const { projectId } = req.body;
    if (!projectId) {
      return res.status(400).json({ success: false, error: 'projectId is required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const state = editorBridge.getEditorState(session);

    res.json({ success: true, ...state });
  } catch (err) {
    const status = err.message.includes('not found') ? 404
      : err.message.includes('Access denied') ? 403 : 500;
    res.status(status).json({ success: false, error: err.message });
  }
});

router.post('/session/close', async (req, res) => {
  try {
    const { projectId } = req.body;
    if (!projectId) {
      return res.status(400).json({ success: false, error: 'projectId is required' });
    }

    await editorBridge.closeSession(req.user.id, projectId);
    res.json({ success: true, message: 'Session closed and saved' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/session/save', async (req, res) => {
  try {
    const { projectId } = req.body;
    if (!projectId) {
      return res.status(400).json({ success: false, error: 'projectId is required' });
    }

    const result = await editorBridge.saveSession(req.user.id, projectId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/state', async (req, res) => {
  try {
    const { projectId } = req.query;
    if (!projectId) {
      return res.status(400).json({ success: false, error: 'projectId query param is required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const state = editorBridge.getEditorState(session);

    res.json({ success: true, ...state });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// FILE CRUD (subscription required for write ops)
// ═══════════════════════════════════════════════════════════════════

router.post('/file/create', requireSubscription, async (req, res) => {
  try {
    const { projectId, path: filePath, content, source } = req.body;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.createFile(session, filePath, content || '', source || 'user');

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/file/update', requireSubscription, async (req, res) => {
  try {
    const { projectId, path: filePath, content, source } = req.body;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.updateFile(session, filePath, content || '', source || 'user');

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/file/diff', requireSubscription, async (req, res) => {
  try {
    const { projectId, path: filePath, diff, source } = req.body;
    if (!projectId || !filePath || !diff) {
      return res.status(400).json({ success: false, error: 'projectId, path, and diff are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.applyDiff(session, filePath, diff, source || 'agent');

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/file/delete', requireSubscription, async (req, res) => {
  try {
    const { projectId, path: filePath, source } = req.body;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.deleteFile(session, filePath, source || 'user');

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/file/rename', requireSubscription, async (req, res) => {
  try {
    const { projectId, from, to, source } = req.body;
    if (!projectId || !from || !to) {
      return res.status(400).json({ success: false, error: 'projectId, from, and to are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.renameFile(session, from, to, source || 'user');

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/file/read', async (req, res) => {
  try {
    const { projectId, path: filePath } = req.query;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path query params are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.readFile(session, filePath);

    if (!result.success) {
      return res.status(404).json(result);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/file/list', async (req, res) => {
  try {
    const { projectId } = req.query;
    if (!projectId) {
      return res.status(400).json({ success: false, error: 'projectId query param is required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const files = editorBridge.listFiles(session);

    res.json({ success: true, files });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/file/bulk', requireSubscription, async (req, res) => {
  try {
    const { projectId, files, source } = req.body;
    if (!projectId || !Array.isArray(files)) {
      return res.status(400).json({ success: false, error: 'projectId and files array are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    editorBridge.setFiles(session, files, source || 'user');

    res.json({ success: true, fileCount: files.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// VERSION HISTORY (subscription required for undo/redo)
// ═══════════════════════════════════════════════════════════════════

router.post('/undo', requireSubscription, async (req, res) => {
  try {
    const { projectId, path: filePath } = req.body;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.undo(session, filePath);

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/redo', requireSubscription, async (req, res) => {
  try {
    const { projectId, path: filePath } = req.body;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.redo(session, filePath);

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/history', async (req, res) => {
  try {
    const { projectId, path: filePath } = req.query;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path query params are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.getHistory(session, filePath);

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// EDITOR STATE
// ═══════════════════════════════════════════════════════════════════

router.post('/active-file', async (req, res) => {
  try {
    const { projectId, path: filePath } = req.body;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.setActiveFile(session, filePath);

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/cursor', async (req, res) => {
  try {
    const { projectId, line, column } = req.body;
    if (!projectId || !line) {
      return res.status(400).json({ success: false, error: 'projectId and line are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.setCursor(session, line, column || 1);

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tab/open', async (req, res) => {
  try {
    const { projectId, path: filePath } = req.body;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.openTab(session, filePath);

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tab/close', async (req, res) => {
  try {
    const { projectId, path: filePath } = req.body;
    if (!projectId || !filePath) {
      return res.status(400).json({ success: false, error: 'projectId and path are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.closeTab(session, filePath);

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// SEARCH & FILE TREE
// ═══════════════════════════════════════════════════════════════════

router.get('/search', async (req, res) => {
  try {
    const { projectId, query, isRegex, caseSensitive, maxResults } = req.query;
    if (!projectId || !query) {
      return res.status(400).json({ success: false, error: 'projectId and query are required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const result = editorBridge.searchFiles(session, query, {
      isRegex: isRegex === 'true',
      caseSensitive: caseSensitive === 'true',
      maxResults: parseInt(maxResults) || 100,
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/tree', async (req, res) => {
  try {
    const { projectId } = req.query;
    if (!projectId) {
      return res.status(400).json({ success: false, error: 'projectId query param is required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);
    const tree = editorBridge.getFileTree(session);

    res.json({ success: true, tree });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// SSE — REAL-TIME CHANGE EVENTS
// ═══════════════════════════════════════════════════════════════════

router.get('/events', async (req, res) => {
  try {
    const { projectId } = req.query;
    if (!projectId) {
      return res.status(400).json({ success: false, error: 'projectId query param is required' });
    }

    const session = await editorBridge.getSession(req.user.id, projectId);

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    res.write(`data: ${JSON.stringify({ type: 'connected', ...editorBridge.getEditorState(session) })}\n\n`);

    const unsubscribe = editorBridge.subscribe(session, (event) => {
      try {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      } catch { /* Client disconnected */ }
    });

    const heartbeat = setInterval(() => {
      try { res.write(': heartbeat\n\n'); } catch { clearInterval(heartbeat); }
    }, 30000);

    req.on('close', () => {
      unsubscribe();
      clearInterval(heartbeat);
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// ADMIN
// ═══════════════════════════════════════════════════════════════════

router.get('/sessions', (req, res) => {
  try {
    const activeSessions = editorBridge.getActiveSessions();
    res.json({ success: true, sessions: activeSessions });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
