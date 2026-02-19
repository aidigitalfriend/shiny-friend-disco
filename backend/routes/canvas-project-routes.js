/**
 * CANVAS PROJECT API ROUTES — Prisma-backed
 * Endpoints for managing canvas-build projects (inside universal-chat).
 *
 * Source Isolation:
 *   Every query filters by source='canvas-build' so data never
 *   leaks between the standalone canvas-app and the universal-chat
 *   canvas-build overlay — even though both share the same DB table.
 *
 * Field Mapping (frontend ↔ Prisma CanvasProject):
 *   code        → files[0].content   (stored as JSON array of file objects)
 *   chatHistory → pages              (JSON array — canvas-build doesn't use pages)
 *   metadata    → translations       (JSON object — canvas-build doesn't use i18n)
 *
 * Pricing Gate:
 *   Write operations check subscription via requireAnyCanvasPlan.
 *   Read operations use optionalAuth (guests can view own projects).
 */

import express from 'express';
import { body, param, validationResult } from 'express-validator';
import { prisma } from '../lib/prisma.js';
import { requireAuth, optionalAuth } from '../lib/auth-middleware.js';
import { requireAnyCanvasPlan } from '../lib/plan-middleware.js';
import { getSource, sourceFilter, matchesSource } from '../lib/source-utils.js';

const router = express.Router();

// ============================================
// HELPERS
// ============================================

const CANVAS_BUILD_SOURCE = 'canvas-build';

/** Input validation middleware */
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

/**
 * Convert a Prisma CanvasProject row into the flat shape the
 * useCanvasProjects hook expects.
 */
function toFrontendProject(row) {
  const files = Array.isArray(row.files) ? row.files : [];
  const mainFile = files.find((f) => f.path === '/index.html') || files[0];

  return {
    id: row.id,
    projectId: row.id,
    name: row.name,
    description: row.description || '',
    code: mainFile?.content || '',
    chatHistory: Array.isArray(row.pages) ? row.pages : [],
    metadata: row.translations && typeof row.translations === 'object' && !Array.isArray(row.translations)
      ? row.translations
      : {},
    thumbnail: row.thumbnail || null,
    tags: row.tags || [],
    source: row.source,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Build Prisma `data` object from frontend-supplied fields.
 */
function toPrismaData({ name, description, code, chatHistory, metadata, thumbnail, tags }) {
  const data = {};

  if (name !== undefined) data.name = name;
  if (description !== undefined) data.description = description;
  if (thumbnail !== undefined) data.thumbnail = thumbnail;
  if (tags !== undefined) data.tags = tags;

  // code → files JSON
  if (code !== undefined) {
    data.files = [{ path: '/index.html', name: 'index.html', content: code }];
  }

  // chatHistory → pages JSON
  if (chatHistory !== undefined) {
    data.pages = Array.isArray(chatHistory) ? chatHistory : [];
  }

  // metadata → translations JSON
  if (metadata !== undefined) {
    data.translations = metadata && typeof metadata === 'object' ? metadata : {};
  }

  return data;
}

// ============================================
// ROUTES
// ============================================

/**
 * GET /api/canvas-projects
 * List canvas-build projects for the authenticated user.
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.json({ success: true, projects: [] });
    }

    const source = getSource(req) || CANVAS_BUILD_SOURCE;
    const projects = await prisma.canvasProject.findMany({
      where: { userId, ...sourceFilter(source) },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({
      success: true,
      projects: projects.map(toFrontendProject),
    });
  } catch (error) {
    console.error('[CanvasAPI] List projects error:', error);
    res.status(500).json({ success: false, error: 'Failed to list projects' });
  }
});

/**
 * POST /api/canvas-projects
 * Create or upsert a canvas-build project. Requires active subscription.
 */
router.post('/', requireAuth, requireAnyCanvasPlan, [
  body('name').optional().isString().isLength({ min: 1, max: 200 }),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('code').optional().isString(),
  body('thumbnail').optional().isString(),
  body('tags').optional().isArray(),
  body('metadata').optional().isObject(),
  body('chatHistory').optional().isArray(),
  body('source').optional().isIn(['canvas-app', 'canvas-build']),
], validateRequest, async (req, res) => {
  try {
    const {
      id: clientId,
      name,
      description,
      code,
      thumbnail,
      tags,
      metadata,
      chatHistory,
    } = req.body;
    const userId = req.userId;
    const source = getSource(req) || CANVAS_BUILD_SOURCE;

    const prismaFields = toPrismaData({
      name: name || 'Untitled Project',
      description: description || '',
      code: code || '',
      chatHistory,
      metadata,
      thumbnail,
      tags: tags || [],
    });

    let project;

    // If the frontend sends its own id, upsert so re-saves don't create duplicates
    if (clientId) {
      project = await prisma.canvasProject.upsert({
        where: { id: clientId },
        update: { ...prismaFields, source },
        create: { id: clientId, userId, source, ...prismaFields },
      });
    } else {
      project = await prisma.canvasProject.create({
        data: { userId, source, ...prismaFields },
      });
    }

    res.json({
      success: true,
      projectId: project.id,
      message: 'Project saved successfully',
    });
  } catch (error) {
    console.error('[CanvasAPI] Save project error:', error);
    res.status(500).json({ success: false, error: 'Failed to save project' });
  }
});

/**
 * GET /api/canvas-projects/search
 * Search canvas-build projects by name or description.
 * NOTE: Must be registered BEFORE /:projectId
 */
router.get('/search', optionalAuth, async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ success: false, error: 'Query parameter required' });
    }

    const userId = req.userId;
    if (!userId) {
      return res.json({ success: true, projects: [] });
    }

    const source = getSource(req) || CANVAS_BUILD_SOURCE;
    const projects = await prisma.canvasProject.findMany({
      where: {
        userId,
        ...sourceFilter(source),
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({
      success: true,
      projects: projects.map(toFrontendProject),
    });
  } catch (error) {
    console.error('[CanvasAPI] Search projects error:', error);
    res.status(500).json({ success: false, error: 'Failed to search projects' });
  }
});

/**
 * GET /api/canvas-projects/:projectId
 * Load a specific canvas-build project.
 */
router.get('/:projectId', optionalAuth, [
  param('projectId').isString().isLength({ min: 1 }),
], validateRequest, async (req, res) => {
  try {
    const { projectId } = req.params;
    const source = getSource(req) || CANVAS_BUILD_SOURCE;

    const project = await prisma.canvasProject.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    // Source isolation
    if (!matchesSource(project, source)) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    // Ownership check (allow own projects only, unless public)
    if (project.userId !== req.userId && !project.isPublic) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    res.json({
      success: true,
      project: toFrontendProject(project),
    });
  } catch (error) {
    console.error('[CanvasAPI] Load project error:', error);
    res.status(500).json({ success: false, error: 'Failed to load project' });
  }
});

/**
 * PUT /api/canvas-projects/:projectId
 * Update a canvas-build project. Requires active subscription.
 */
router.put('/:projectId', requireAuth, requireAnyCanvasPlan, [
  param('projectId').isString().isLength({ min: 1 }),
  body('name').optional().isString().isLength({ min: 1, max: 200 }),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('code').optional().isString(),
  body('thumbnail').optional().isString(),
  body('tags').optional().isArray(),
  body('metadata').optional().isObject(),
  body('chatHistory').optional().isArray(),
], validateRequest, async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.userId;
    const source = getSource(req) || CANVAS_BUILD_SOURCE;

    // Find and verify ownership + source
    const existing = await prisma.canvasProject.findUnique({
      where: { id: projectId },
    });

    if (!existing || existing.userId !== userId) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (!matchesSource(existing, source)) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const { name, description, code, thumbnail, tags, metadata, chatHistory } = req.body;
    const prismaFields = toPrismaData({ name, description, code, chatHistory, metadata, thumbnail, tags });

    await prisma.canvasProject.update({
      where: { id: projectId },
      data: prismaFields,
    });

    res.json({
      success: true,
      message: 'Project updated successfully',
    });
  } catch (error) {
    console.error('[CanvasAPI] Update project error:', error);
    res.status(500).json({ success: false, error: 'Failed to update project' });
  }
});

/**
 * DELETE /api/canvas-projects/:projectId
 * Delete a canvas-build project. Requires active subscription.
 */
router.delete('/:projectId', requireAuth, requireAnyCanvasPlan, [
  param('projectId').isString().isLength({ min: 1 }),
], validateRequest, async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.userId;
    const source = getSource(req) || CANVAS_BUILD_SOURCE;

    const existing = await prisma.canvasProject.findUnique({
      where: { id: projectId },
    });

    if (!existing || existing.userId !== userId) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (!matchesSource(existing, source)) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    await prisma.canvasProject.delete({ where: { id: projectId } });

    res.json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (error) {
    console.error('[CanvasAPI] Delete project error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete project' });
  }
});

/**
 * POST /api/canvas-projects/:projectId/export
 * Export a canvas-build project as HTML or JSON.
 */
router.post('/:projectId/export', requireAuth, [
  param('projectId').isString().isLength({ min: 1 }),
  body('format').optional().isIn(['html', 'json']),
], validateRequest, async (req, res) => {
  try {
    const { projectId } = req.params;
    const { format = 'html' } = req.body;
    const userId = req.userId;
    const source = getSource(req) || CANVAS_BUILD_SOURCE;

    const project = await prisma.canvasProject.findUnique({
      where: { id: projectId },
    });

    if (!project || project.userId !== userId) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (!matchesSource(project, source)) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const frontendProject = toFrontendProject(project);

    if (format === 'json') {
      res.json({
        success: true,
        data: frontendProject,
        fileName: `${frontendProject.name.replace(/[^a-zA-Z0-9-_]/g, '_')}.json`,
        format: 'json',
        message: 'Project exported successfully',
      });
    } else {
      // HTML export — wrap code in a standalone HTML document
      const htmlContent = frontendProject.code.includes('<!DOCTYPE')
        ? frontendProject.code
        : `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${frontendProject.name}</title>
</head>
<body>
${frontendProject.code}
</body>
</html>`;

      res.json({
        success: true,
        data: htmlContent,
        fileName: `${frontendProject.name.replace(/[^a-zA-Z0-9-_]/g, '_')}.html`,
        format: 'html',
        message: 'Project exported successfully',
      });
    }
  } catch (error) {
    console.error('[CanvasAPI] Export project error:', error);
    res.status(500).json({ success: false, error: 'Failed to export project' });
  }
});

export default router;