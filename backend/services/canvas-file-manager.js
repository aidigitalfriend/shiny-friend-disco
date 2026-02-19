/**
 * CANVAS FILE MANAGER
 * Handles saving, loading, and managing canvas projects in the file system.
 *
 * Source Isolation:
 *   canvas-app and canvas-build are SEPARATE products with separate pricing.
 *   Projects are tagged with a `source` field ('canvas-app' | 'canvas-build')
 *   and can be filtered so each product only sees its own projects.
 */

import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

/** Valid project sources */
const VALID_SOURCES = ['canvas-app', 'canvas-build'];

class CanvasFileManager {
  constructor() {
    // Canvas projects are stored in a dedicated directory
    this.canvasDir = path.join(process.cwd(), 'canvas-projects');

    // Ensure canvas directory exists
    this.ensureCanvasDirectory();
  }

  /**
   * Ensure canvas directory exists
   */
  async ensureCanvasDirectory() {
    try {
      await fs.mkdir(this.canvasDir, { recursive: true });
    } catch (error) {
      console.error('[CanvasFileManager] Failed to create canvas directory:', error);
    }
  }

  /**
   * Generate unique project ID
   */
  generateProjectId() {
    return `canvas_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  }

  /**
   * Save canvas project to file system
   * @param {object} projectData - Project data to save
   * @param {string} userId - User ID
   * @param {string} [source] - Product source: 'canvas-app' | 'canvas-build'
   */
  async saveProject(projectData, userId = 'default', source = null) {
    try {
      const projectId = projectData.id || this.generateProjectId();
      const projectDir = path.join(this.canvasDir, userId);
      const projectFile = path.join(projectDir, `${projectId}.json`);

      // Ensure user directory exists
      await fs.mkdir(projectDir, { recursive: true });

      // Tag with source for product isolation
      const projectSource = source || projectData.source || null;

      // Prepare project data with metadata
      const projectToSave = {
        ...projectData,
        id: projectId,
        userId,
        source: projectSource,
        savedAt: new Date().toISOString(),
        version: '1.0',
      };

      // Save project file
      await fs.writeFile(projectFile, JSON.stringify(projectToSave, null, 2), 'utf-8');

      console.log(`[CanvasFileManager] Saved project ${projectId} for user ${userId}`);

      return {
        success: true,
        projectId,
        path: projectFile,
        savedAt: projectToSave.savedAt,
      };
    } catch (error) {
      console.error('[CanvasFileManager] Failed to save project:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Load canvas project from file system
   * @param {string} projectId
   * @param {string} userId
   * @param {string} [source] - If provided, reject if project belongs to a different product
   */
  async loadProject(projectId, userId = 'default', source = null) {
    try {
      const projectDir = path.join(this.canvasDir, userId);
      const projectFile = path.join(projectDir, `${projectId}.json`);

      const content = await fs.readFile(projectFile, 'utf-8');
      const project = JSON.parse(content);

      // Source isolation: reject if project belongs to a different product
      if (source && project.source && project.source !== source) {
        return {
          success: false,
          error: 'Project not found',
        };
      }

      return {
        success: true,
        project,
      };
    } catch (error) {
      console.error(`[CanvasFileManager] Failed to load project ${projectId}:`, error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * List canvas projects for a user, optionally filtered by source.
   * @param {string} userId - User ID
   * @param {string} [source] - Filter by 'canvas-app' | 'canvas-build'. null = all.
   */
  async listProjects(userId = 'default', source = null) {
    try {
      const projectDir = path.join(this.canvasDir, userId);

      try {
        const files = await fs.readdir(projectDir);
        const projects = [];

        for (const file of files) {
          if (file.endsWith('.json')) {
            try {
              const filePath = path.join(projectDir, file);
              const content = await fs.readFile(filePath, 'utf-8');
              const project = JSON.parse(content);

              // Source filter: skip projects from other products
              if (source && project.source && project.source !== source) {
                continue;
              }

              projects.push({
                id: project.id,
                name: project.name || 'Untitled Project',
                description: project.description || '',
                createdAt: project.createdAt,
                savedAt: project.savedAt,
                thumbnail: project.thumbnail,
                tags: project.tags || [],
                source: project.source || null,
              });
            } catch (error) {
              console.warn(`[CanvasFileManager] Failed to parse project file ${file}:`, error);
            }
          }
        }

        return {
          success: true,
          projects: projects.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt)),
        };
      } catch (_error) {
        // Directory doesn't exist yet
        return {
          success: true,
          projects: [],
        };
      }
    } catch (error) {
      console.error('[CanvasFileManager] Failed to list projects:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Update canvas project — load, merge updates, save back.
   * @param {string} projectId
   * @param {object} updates - Fields to merge
   * @param {string} userId
   * @param {string} [source] - If provided, reject if project belongs to a different product
   */
  async updateProject(projectId, updates, userId = 'default', source = null) {
    try {
      const loadResult = await this.loadProject(projectId, userId, source);
      if (!loadResult.success) {
        return loadResult;
      }

      const existing = loadResult.project;
      const merged = {
        ...existing,
        ...updates,
        id: projectId,           // preserve original id
        userId,                  // preserve owner
        source: existing.source, // preserve original source tag
        savedAt: new Date().toISOString(),
      };

      const projectDir = path.join(this.canvasDir, userId);
      const projectFile = path.join(projectDir, `${projectId}.json`);
      await fs.writeFile(projectFile, JSON.stringify(merged, null, 2), 'utf-8');

      console.log(`[CanvasFileManager] Updated project ${projectId} for user ${userId}`);
      return { success: true };
    } catch (error) {
      console.error(`[CanvasFileManager] Failed to update project ${projectId}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete canvas project
   * @param {string} projectId
   * @param {string} userId
   * @param {string} [source] - If provided, reject if project belongs to a different product
   */
  async deleteProject(projectId, userId = 'default', source = null) {
    try {
      const projectDir = path.join(this.canvasDir, userId);
      const projectFile = path.join(projectDir, `${projectId}.json`);

      // Source isolation: load first and check
      if (source) {
        try {
          const content = await fs.readFile(projectFile, 'utf-8');
          const project = JSON.parse(content);
          if (project.source && project.source !== source) {
            return { success: false, error: 'Project not found' };
          }
        } catch { /* file doesn't exist — fall through to unlink which will error */ }
      }

      await fs.unlink(projectFile);

      console.log(`[CanvasFileManager] Deleted project ${projectId} for user ${userId}`);

      return {
        success: true,
      };
    } catch (error) {
      console.error(`[CanvasFileManager] Failed to delete project ${projectId}:`, error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Export canvas project as HTML file
   * @param {string} projectId
   * @param {string} userId
   * @param {string} format
   * @param {string} [source] - If provided, reject if project belongs to a different product
   */
  async exportProject(projectId, userId = 'default', format = 'html', source = null) {
    try {
      const loadResult = await this.loadProject(projectId, userId, source);
      if (!loadResult.success) {
        return loadResult;
      }

      const project = loadResult.project;
      const exportDir = path.join(this.canvasDir, userId, 'exports');
      await fs.mkdir(exportDir, { recursive: true });

      let exportContent = '';
      let exportFileName = '';
      let exportPath = '';

      if (format === 'html') {
        exportContent = this.generateHTML(project);
        exportFileName = `${projectId}.html`;
        exportPath = path.join(exportDir, exportFileName);
      } else if (format === 'json') {
        exportContent = JSON.stringify(project, null, 2);
        exportFileName = `${projectId}.json`;
        exportPath = path.join(exportDir, exportFileName);
      }

      await fs.writeFile(exportPath, exportContent, 'utf-8');

      return {
        success: true,
        exportPath,
        fileName: exportFileName,
        format,
      };
    } catch (error) {
      console.error(`[CanvasFileManager] Failed to export project ${projectId}:`, error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Generate HTML from canvas project
   */
  generateHTML(project) {
    const { code, name, description } = project;

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${name || 'Canvas Project'}</title>
    <meta name="description" content="${description || ''}">
    <style>
        body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    </style>
</head>
<body>
    ${code || '<h1>Canvas Project</h1><p>No content generated yet.</p>'}
</body>
</html>`;
  }

  /**
   * Search canvas projects
   * @param {string} query - Search term
   * @param {string} userId - User ID
   * @param {string} [source] - Filter by source
   */
  async searchProjects(query, userId = 'default', source = null) {
    try {
      const listResult = await this.listProjects(userId, source);
      if (!listResult.success) {
        return listResult;
      }

      const projects = listResult.projects;
      const searchTerm = query.toLowerCase();

      const filteredProjects = projects.filter(project =>
        project.name.toLowerCase().includes(searchTerm) ||
        project.description.toLowerCase().includes(searchTerm) ||
        (project.tags && project.tags.some(tag => tag.toLowerCase().includes(searchTerm))),
      );

      return {
        success: true,
        projects: filteredProjects,
      };
    } catch (error) {
      console.error('[CanvasFileManager] Failed to search projects:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default CanvasFileManager;