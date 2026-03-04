/**
 * Workspace Service - Centralized project persistence logic
 * Used by: workspace routes, canvas-studio backend
 * All project CRUD and file management in one place
 */

import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Generate a unique slug for a project
 */
export function generateSlug(name) {
  const cleanName = (name || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 30);

  const randomSuffix = crypto.randomBytes(4).toString('hex');
  return `${cleanName}-${randomSuffix}`;
}

/**
 * Detect language from file extension
 */
export function detectLanguage(filePath) {
  const ext = filePath.split('.').pop()?.toLowerCase() || '';
  const langMap = {
    'ts': 'typescript', 'tsx': 'typescript',
    'js': 'javascript', 'jsx': 'javascript',
    'html': 'html', 'css': 'css', 'scss': 'scss',
    'json': 'json', 'md': 'markdown',
    'py': 'python', 'java': 'java', 'go': 'go',
    'rs': 'rust', 'cpp': 'cpp', 'c': 'c',
    'rb': 'ruby', 'php': 'php', 'sql': 'sql',
    'yaml': 'yaml', 'yml': 'yaml', 'xml': 'xml',
    'sh': 'shell', 'bash': 'shell',
  };
  return langMap[ext] || 'text';
}

// ============================================================================
// PROJECT OPERATIONS
// ============================================================================

/**
 * List all projects for a user
 */
export async function listProjects(userId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
      include: { files: { select: { path: true, language: true, size: true } } },
    }),
    prisma.project.count({ where: { userId } }),
  ]);
  return { projects, total, page, totalPages: Math.ceil(total / limit) };
}

/**
 * Load a project by slug (with all files)
 */
export async function loadProject(slug) {
  return prisma.project.findUnique({
    where: { slug },
    include: {
      files: { orderBy: { path: 'asc' } },
      versions: { orderBy: { version: 'desc' }, take: 5, select: { id: true, version: true, message: true, createdAt: true } },
    },
  });
}

/**
 * Create a new project
 */
export async function createProject({ userId, name, files, editorState, mainFile, language, framework, originalPrompt }) {
  const slug = generateSlug(name);
  const project = await prisma.project.create({
    data: {
      userId,
      name: name || 'Untitled Project',
      slug,
      language: language || 'html',
      framework,
      mainFile: mainFile || files[0]?.path || 'index.html',
      editorState,
      originalPrompt,
      lastSavedAt: new Date(),
      files: {
        create: files.map(file => ({
          path: file.path,
          content: file.content || '',
          language: file.language || detectLanguage(file.path),
          size: file.content?.length || 0,
          isMain: file.path === (mainFile || files[0]?.path),
          isOpen: file.isOpen || false,
        })),
      },
    },
    include: { files: true },
  });
  return project;
}

/**
 * Update an existing project (metadata + files)
 */
export async function updateProject(slug, { name, files, editorState, mainFile, language, framework }) {
  const existing = await prisma.project.findUnique({ where: { slug } });
  if (!existing) return null;

  // Update project metadata
  const updated = await prisma.project.update({
    where: { slug },
    data: {
      ...(name && { name }),
      ...(language && { language }),
      ...(framework && { framework }),
      ...(mainFile && { mainFile }),
      ...(editorState && { editorState }),
      lastSavedAt: new Date(),
    },
  });

  // Re-sync files if provided
  if (files && Array.isArray(files)) {
    // Delete old files, create new ones
    await prisma.projectFile.deleteMany({ where: { projectId: existing.id } });
    await prisma.projectFile.createMany({
      data: files.map(file => ({
        projectId: existing.id,
        path: file.path,
        content: file.content || '',
        language: file.language || detectLanguage(file.path),
        size: file.content?.length || 0,
        isMain: file.path === (mainFile || files[0]?.path),
        isOpen: file.isOpen || false,
      })),
    });
  }

  return prisma.project.findUnique({
    where: { slug },
    include: { files: true },
  });
}

/**
 * Quick-save: Create project and return slug (for new projects)
 */
export async function quickSave({ userId, name, files, editorState, mainFile, language, framework, originalPrompt }) {
  const project = await createProject({ userId, name, files, editorState, mainFile, language, framework, originalPrompt });
  return {
    success: true,
    slug: project.slug,
    projectId: project.id,
    url: `/canvas-studio?project=${project.slug}`,
  };
}

/**
 * Auto-save files for an existing project
 */
export async function autoSave(slug, { files, editorState, mainFile }) {
  return updateProject(slug, { files, editorState, mainFile });
}

/**
 * Delete a project and all its files
 */
export async function deleteProject(slug) {
  const project = await prisma.project.findUnique({ where: { slug } });
  if (!project) return false;

  await prisma.projectFile.deleteMany({ where: { projectId: project.id } });
  await prisma.projectVersion.deleteMany({ where: { projectId: project.id } }).catch(() => {});
  await prisma.project.delete({ where: { slug } });
  return true;
}

/**
 * Create a version snapshot
 */
export async function createVersion(slug, { message, files }) {
  const project = await prisma.project.findUnique({ where: { slug } });
  if (!project) return null;

  // Get next version number
  const lastVersion = await prisma.projectVersion.findFirst({
    where: { projectId: project.id },
    orderBy: { version: 'desc' },
  });

  const version = await prisma.projectVersion.create({
    data: {
      projectId: project.id,
      version: (lastVersion?.version || 0) + 1,
      message: message || `Version ${(lastVersion?.version || 0) + 1}`,
      files: files || JSON.stringify(await prisma.projectFile.findMany({
        where: { projectId: project.id },
        select: { path: true, content: true, language: true },
      })),
    },
  });

  return version;
}

export default {
  generateSlug,
  detectLanguage,
  listProjects,
  loadProject,
  createProject,
  updateProject,
  quickSave,
  autoSave,
  deleteProject,
  createVersion,
};
