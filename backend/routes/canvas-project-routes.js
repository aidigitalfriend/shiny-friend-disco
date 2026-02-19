/**
 * CANVAS PROJECT API ROUTES
 * Endpoints for managing canvas projects in the file system.
 *
 * Source Isolation:
 *   ?source=canvas-app   → only shows projects from standalone canvas-app
 *   ?source=canvas-build  → only shows projects from universal-chat canvas-build
 *   (no source)           → shows ALL projects (backwards compat, admin use)
 *
 * Pricing Gate:
 *   Write operations check subscription via requireAnyCanvasPlan.
 *   Read operations use optionalAuth (guests can view own projects).
 */

import express from 'express';
import { body, param, validationResult } from 'express-validator';
import CanvasFileManager from '../services/canvas-file-manager.js';
import { requireAuth, optionalAuth } from '../lib/auth-middleware.js';
import { requireAnyCanvasPlan } from '../lib/plan-middleware.js';
import { getSource } from '../lib/source-utils.js';

const router = express.Router();
const canvasManager = new CanvasFileManager();

// Input validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }
  next();
};

// Auth middleware imported from ../lib/auth-middleware.js

/**
 * GET /api/canvas-projects
 * List canvas projects for the user, filtered by source product.
 * Query params: ?source=canvas-app | ?source=canvas-build
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const userId = req.userId;
    const source = req.query.source || null; // 'canvas-app' | 'canvas-build' | null
    const result = await canvasManager.listProjects(userId, source);

    if (result.success) {
      res.json({
        success: true,
        projects: result.projects,
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error,
      });
    }
  } catch (error) {
    console.error('[CanvasAPI] List projects error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list projects',
    });
  }
});

/**
 * POST /api/canvas-projects
 * Save a canvas project. Requires active subscription.
 * Body: { name, description, code, source, ... }
 */
router.post('/', requireAuth, requireAnyCanvasPlan, [
  body('name').optional().isString().isLength({ min: 1, max: 200 }),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('code').optional().isString(),
  body('thumbnail').optional().isString(),
  body('tags').optional().isArray(),
  body('metadata').optional().isObject(),
  body('source').optional().isIn(['canvas-app', 'canvas-build']),
], validateRequest, async (req, res) => {
  try {
    const { name, description, code, thumbnail, tags, metadata, source, ...otherData } = req.body;
    const userId = req.userId;

    const projectData = {
      name: name || 'Untitled Project',
      description: description || '',
      code: code || '',
      thumbnail,
      tags: tags || [],
      metadata: metadata || {},
      ...otherData,
      createdAt: new Date().toISOString(),
    };

    const result = await canvasManager.saveProject(projectData, userId, source || null);

    if (result.success) {
      res.json({
        success: true,
        projectId: result.projectId,
        message: 'Project saved successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error,
      });
    }
  } catch (error) {
    console.error('[CanvasAPI] Save project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save project',
    });
  }
});

/**
 * GET /api/canvas-projects/search
 * Search canvas projects, filtered by source.
 * NOTE: Must be registered BEFORE /:projectId to avoid Express matching 'search' as a projectId
 */
router.get('/search', optionalAuth, async (req, res) => {
  try {
    const { query, source } = req.query;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ success: false, error: 'Query parameter required' });
    }
    const userId = req.userId;

    const result = await canvasManager.searchProjects(query, userId, source || null);

    if (result.success) {
      res.json({
        success: true,
        projects: result.projects,
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error,
      });
    }
  } catch (error) {
    console.error('[CanvasAPI] Search projects error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search projects',
    });
  }
});

/**
 * GET /api/canvas-projects/:projectId
 * Load a specific canvas project
 */
router.get('/:projectId', optionalAuth, [
  param('projectId').isString().isLength({ min: 1 }),
], validateRequest, async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.userId;
    const source = getSource(req);
    const result = await canvasManager.loadProject(projectId, userId, source);

    if (result.success) {
      res.json({
        success: true,
        project: result.project,
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.error || 'Project not found',
      });
    }
  } catch (error) {
    console.error('[CanvasAPI] Load project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load project',
    });
  }
});

/**
 * PUT /api/canvas-projects/:projectId
 * Update a canvas project. Requires active subscription.
 */
router.put('/:projectId', requireAuth, requireAnyCanvasPlan, [
  param('projectId').isString().isLength({ min: 1 }),
  body('name').optional().isString().isLength({ min: 1, max: 200 }),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('code').optional().isString(),
  body('thumbnail').optional().isString(),
  body('tags').optional().isArray(),
  body('metadata').optional().isObject(),
], validateRequest, async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.userId;
    const source = getSource(req);
    const updates = req.body;

    const result = await canvasManager.updateProject(projectId, updates, userId, source);

    if (result.success) {
      res.json({
        success: true,
        message: 'Project updated successfully',
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.error || 'Project not found',
      });
    }
  } catch (error) {
    console.error('[CanvasAPI] Update project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update project',
    });
  }
});

/**
 * DELETE /api/canvas-projects/:projectId
 * Delete a canvas project. Requires active subscription.
 */
router.delete('/:projectId', requireAuth, requireAnyCanvasPlan, [
  param('projectId').isString().isLength({ min: 1 }),
], validateRequest, async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.userId;
    const source = getSource(req);
    const result = await canvasManager.deleteProject(projectId, userId, source);

    if (result.success) {
      res.json({
        success: true,
        message: 'Project deleted successfully',
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.error || 'Project not found',
      });
    }
  } catch (error) {
    console.error('[CanvasAPI] Delete project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete project',
    });
  }
});

/**
 * POST /api/canvas-projects/:projectId/export
 * Export a canvas project
 */
router.post('/:projectId/export', requireAuth, [
  param('projectId').isString().isLength({ min: 1 }),
  body('format').optional().isIn(['html', 'json']),
], validateRequest, async (req, res) => {
  try {
    const { projectId } = req.params;
    const { format = 'html' } = req.body;
    const userId = req.userId;
    const source = getSource(req);

    const result = await canvasManager.exportProject(projectId, userId, format, source);

    if (result.success) {
      res.json({
        success: true,
        exportPath: result.exportPath,
        fileName: result.fileName,
        format: result.format,
        message: 'Project exported successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error,
      });
    }
  } catch (error) {
    console.error('[CanvasAPI] Export project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export project',
    });
  }
});

export default router;