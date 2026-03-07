/**
 * Workspace & Hosting Bridge Routes
 * Maps the Canvas Build frontend's expected API paths to existing backend handlers.
 *
 * Frontend expects:
 *   GET  /api/workspace/projects           → list projects
 *   POST /api/workspace/projects           → create project
 *   GET  /api/workspace/projects/:slug     → load project (slug = projectId)
 *   POST /api/workspace/projects/:slug/save → update project
 *   DELETE /api/workspace/projects/:slug   → delete project
 *   GET  /api/workspace/databases          → list databases (stub)
 *   GET  /api/hosting/my-apps              → list deployed apps
 *   POST /api/hosting/deploy               → deploy an app
 */

import express from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, optionalAuth } from '../lib/auth-middleware.js';

const workspaceRouter = express.Router();
const hostingRouter = express.Router();

// ============================================
// HELPERS
// ============================================

function toWorkspaceProject(row) {
  const files = Array.isArray(row.files) ? row.files : [];
  const mainFile = files.find((f) => f.path === '/index.html') || files[0];
  return {
    id: row.id,
    slug: row.id,
    name: row.name,
    description: row.description || '',
    language: 'html',
    files,
    code: mainFile?.content || '',
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// ============================================
// WORKSPACE ROUTES — /api/workspace/*
// ============================================

/**
 * GET /api/workspace/projects
 */
workspaceRouter.get('/projects', optionalAuth, async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.json({ success: true, projects: [] });

    const limit = Math.min(parseInt(req.query.limit) || 20, 100);

    const projects = await prisma.canvasBuildProject.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      take: limit,
    });

    res.json({
      success: true,
      projects: projects.map(toWorkspaceProject),
    });
  } catch (error) {
    console.error('[Workspace] List projects error:', error);
    res.status(500).json({ success: false, error: 'Failed to list projects' });
  }
});

/**
 * POST /api/workspace/projects — create a project
 */
workspaceRouter.post('/projects', requireAuth, async (req, res) => {
  try {
    const { name, files, editorState, mainFile, language, originalPrompt, slug } = req.body;
    const userId = req.userId;

    const filesArr = Array.isArray(files) ? files : [];
    const code = filesArr.find((f) => f.path === '/index.html')?.content
      || filesArr[0]?.content || '';

    const data = {
      userId,
      name: name || 'Untitled Project',
      description: originalPrompt || '',
      files: filesArr,
      metadata: { editorState, mainFile, language },
    };

    let project;
    if (slug) {
      // Update existing
      project = await prisma.canvasBuildProject.upsert({
        where: { id: slug },
        update: { ...data, userId: undefined },
        create: { id: slug, ...data },
      });
    } else {
      project = await prisma.canvasBuildProject.create({ data });
    }

    res.json({
      success: true,
      project: { id: project.id, slug: project.id },
    });
  } catch (error) {
    console.error('[Workspace] Create project error:', error);
    res.status(500).json({ success: false, error: 'Failed to create project' });
  }
});

/**
 * GET /api/workspace/projects/:slug — load a project
 */
workspaceRouter.get('/projects/:slug', optionalAuth, async (req, res) => {
  try {
    const project = await prisma.canvasBuildProject.findUnique({
      where: { id: req.params.slug },
    });
    if (!project || (req.userId && project.userId !== req.userId)) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    res.json({ success: true, project: toWorkspaceProject(project) });
  } catch (error) {
    console.error('[Workspace] Load project error:', error);
    res.status(500).json({ success: false, error: 'Failed to load project' });
  }
});

/**
 * POST /api/workspace/projects/:slug/save — update a project
 */
workspaceRouter.post('/projects/:slug/save', requireAuth, async (req, res) => {
  try {
    const { slug } = req.params;
    const { name, files, editorState, mainFile, language, originalPrompt } = req.body;
    const userId = req.userId;

    const existing = await prisma.canvasBuildProject.findUnique({ where: { id: slug } });
    if (!existing || existing.userId !== userId) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (originalPrompt) updateData.description = originalPrompt;
    if (files) updateData.files = Array.isArray(files) ? files : [];
    if (editorState || mainFile || language) {
      updateData.metadata = {
        ...(existing.metadata && typeof existing.metadata === 'object' ? existing.metadata : {}),
        ...(editorState && { editorState }),
        ...(mainFile && { mainFile }),
        ...(language && { language }),
      };
    }

    await prisma.canvasBuildProject.update({
      where: { id: slug },
      data: updateData,
    });

    res.json({ success: true, project: { id: slug, slug } });
  } catch (error) {
    console.error('[Workspace] Save project error:', error);
    res.status(500).json({ success: false, error: 'Failed to save project' });
  }
});

/**
 * DELETE /api/workspace/projects/:slug — delete a project
 */
workspaceRouter.delete('/projects/:slug', requireAuth, async (req, res) => {
  try {
    const existing = await prisma.canvasBuildProject.findUnique({
      where: { id: req.params.slug },
    });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    await prisma.canvasBuildProject.delete({ where: { id: req.params.slug } });
    res.json({ success: true });
  } catch (error) {
    console.error('[Workspace] Delete project error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete project' });
  }
});

/**
 * GET /api/workspace/databases — stub (no DB feature for canvas-build yet)
 */
workspaceRouter.get('/databases', optionalAuth, (req, res) => {
  res.json({ success: true, databases: [] });
});

/**
 * GET/POST /api/workspace/projects/:slug/collaborators — stub
 */
workspaceRouter.get('/projects/:slug/collaborators', optionalAuth, (req, res) => {
  res.json({ success: true, collaborators: [] });
});
workspaceRouter.post('/projects/:slug/collaborators', requireAuth, (req, res) => {
  res.json({ success: true, message: 'Collaborator feature coming soon' });
});

// ============================================
// HOSTING ROUTES — /api/hosting/*
// ============================================

// Lazy import S3 utils from apps-routes (shared module reference)
import {
  S3Client,
  PutObjectCommand,
  ListObjectsV2Command,
  GetObjectCommand,
} from '@aws-sdk/client-s3';

const HOSTING_BUCKET = process.env.APP_HOSTING_S3_BUCKET || process.env.AWS_S3_BUCKET || 'one-last-ai-bucket';
const AWS_REGION = process.env.AWS_REGION || 'ap-southeast-1';
const APP_DOMAIN = process.env.APP_DOMAIN || 'onelastai.co';
const S3_APPS_PREFIX = 'hosted-apps';

const s3 = new S3Client({
  region: AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

/**
 * GET /api/hosting/my-apps — list user's deployed apps from S3
 */
hostingRouter.get('/my-apps', optionalAuth, async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.json({ success: true, apps: [] });

    const source = req.query.sourceApp || 'canvas-build';
    const apps = [];
    const prefixes = [`${S3_APPS_PREFIX}/${source}/`, `${S3_APPS_PREFIX}/shared/`];

    for (const prefix of prefixes) {
      try {
        const listResult = await s3.send(new ListObjectsV2Command({
          Bucket: HOSTING_BUCKET,
          Prefix: prefix,
          Delimiter: '/',
        }));
        if (!listResult.CommonPrefixes) continue;

        const metaPromises = listResult.CommonPrefixes.map(async (pfx) => {
          const subdomain = pfx.Prefix.replace(prefix, '').replace('/', '');
          if (!subdomain) return null;
          try {
            const metaRes = await s3.send(new GetObjectCommand({
              Bucket: HOSTING_BUCKET,
              Key: `${prefix}${subdomain}/metadata.json`,
            }));
            const body = await metaRes.Body.transformToString();
            const meta = JSON.parse(body);
            if (meta.userId && meta.userId !== userId) return null;
            return {
              ...meta,
              url: `https://${subdomain}.${APP_DOMAIN}`,
              embedUrl: `https://${subdomain}.${APP_DOMAIN}`,
            };
          } catch { return null; }
        });

        const results = await Promise.all(metaPromises);
        apps.push(...results.filter(Boolean));
      } catch { /* skip prefix */ }
    }

    apps.sort((a, b) => (b.deployedAt || 0) - (a.deployedAt || 0));
    res.json({ success: true, apps });
  } catch (error) {
    console.error('[Hosting] List my-apps error:', error);
    res.status(500).json({ success: false, error: 'Failed to list apps' });
  }
});

/**
 * POST /api/hosting/deploy — deploy an app to S3 subdomain hosting
 */
hostingRouter.post('/deploy', requireAuth, async (req, res) => {
  try {
    const { code, name, description, language, isPublic, originalPrompt, sourceApp } = req.body;
    const userId = req.userId;

    if (!code) {
      return res.status(400).json({ success: false, error: 'Missing code to deploy' });
    }

    const source = sourceApp || 'canvas-build';
    const subdomain = `app-${Date.now().toString(36)}`;
    const deploymentId = `dep_${Date.now().toString(36)}`;
    const timestamp = Date.now();

    const metadata = {
      deploymentId,
      userId,
      source,
      name: name || 'Untitled App',
      description: description || originalPrompt || '',
      subdomain,
      hostingType: 'static',
      deployedAt: timestamp,
      lastUpdated: timestamp,
      status: 'live',
      codeSize: code.length,
    };

    // Upload index.html
    await s3.send(new PutObjectCommand({
      Bucket: HOSTING_BUCKET,
      Key: `${S3_APPS_PREFIX}/${source}/${subdomain}/index.html`,
      Body: Buffer.from(code, 'utf-8'),
      ContentType: 'text/html; charset=utf-8',
      CacheControl: 'public, max-age=300',
    }));

    // Upload metadata.json
    await s3.send(new PutObjectCommand({
      Bucket: HOSTING_BUCKET,
      Key: `${S3_APPS_PREFIX}/${source}/${subdomain}/metadata.json`,
      Body: Buffer.from(JSON.stringify(metadata, null, 2), 'utf-8'),
      ContentType: 'application/json',
    }));

    const fullUrl = `https://${subdomain}.${APP_DOMAIN}`;

    console.log(`[Hosting] Deployed ${name} to ${fullUrl} (source: ${source})`);

    res.json({
      success: true,
      app: {
        id: deploymentId,
        url: fullUrl,
        subdomain,
        status: 'live',
        deployedAt: timestamp,
      },
      deploymentId,
      url: fullUrl,
    });
  } catch (error) {
    console.error('[Hosting] Deploy error:', error);
    res.status(500).json({ success: false, error: 'Failed to deploy app' });
  }
});

export { workspaceRouter, hostingRouter };
