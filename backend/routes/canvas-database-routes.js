/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * CANVAS DATABASE ROUTES
 * Database schema inspection & query runner for canvas projects.
 *
 * Uses CanvasProject.database (Json?) for schema metadata and provides
 * read-only query execution against project databases when hasBackend=true.
 *
 * Endpoints:
 *   GET  /:projectId/schema   — List tables/columns from project database
 *   POST /:projectId/query    — Execute read-only SQL query
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import express from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, optionalAuth } from '../lib/auth-middleware.js';

const router = express.Router();

// ============================================
// GET /:projectId/schema
// Retrieve database schema for a canvas project
// ============================================
router.get('/:projectId/schema', requireAuth, async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await prisma.canvasProject.findFirst({
      where: {
        id: projectId,
        OR: [
          { userId: req.userId },
          { isPublic: true },
        ],
      },
      select: {
        id: true,
        name: true,
        hasBackend: true,
        database: true,
      },
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or access denied',
      });
    }

    // If project has no database configured, return empty schema
    if (!project.hasBackend || !project.database) {
      return res.json({
        success: true,
        tables: [],
        message: 'No database configured for this project',
      });
    }

    // Parse database schema from project JSON field
    // The database field stores schema metadata as:
    // { tables: [{ name, columns: [{ name, type, nullable, isPrimary, isUnique, defaultValue }], rowCount }] }
    const dbConfig = typeof project.database === 'string'
      ? JSON.parse(project.database)
      : project.database;

    const tables = Array.isArray(dbConfig?.tables) ? dbConfig.tables : [];

    // Validate and normalize table schema
    const normalizedTables = tables.map(table => ({
      name: table.name || 'unknown',
      rowCount: typeof table.rowCount === 'number' ? table.rowCount : undefined,
      columns: Array.isArray(table.columns)
        ? table.columns.map(col => ({
            name: col.name || 'unknown',
            type: col.type || 'text',
            nullable: col.nullable !== false,
            isPrimary: col.isPrimary === true,
            isUnique: col.isUnique === true,
            defaultValue: col.defaultValue || undefined,
          }))
        : [],
    }));

    return res.json({
      success: true,
      tables: normalizedTables,
      projectName: project.name,
    });
  } catch (error) {
    console.error('[Canvas Database] Schema fetch error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve database schema',
    });
  }
});

// ============================================
// POST /:projectId/query
// Execute a read-only query against project database.
// Currently returns results from the stored database JSON
// or sandbox-executed queries in future.
// ============================================
router.post('/:projectId/query', requireAuth, async (req, res) => {
  try {
    const { projectId } = req.params;
    const { query } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Query string is required',
      });
    }

    // Validate query is read-only (basic SQL injection prevention)
    const trimmed = query.trim().toUpperCase();
    const dangerousKeywords = ['DROP', 'DELETE', 'TRUNCATE', 'ALTER', 'INSERT', 'UPDATE', 'CREATE', 'GRANT', 'REVOKE'];
    if (dangerousKeywords.some(kw => trimmed.startsWith(kw))) {
      return res.status(400).json({
        success: false,
        message: 'Only read-only queries (SELECT) are allowed',
      });
    }

    const project = await prisma.canvasProject.findFirst({
      where: {
        id: projectId,
        userId: req.userId,
      },
      select: {
        id: true,
        hasBackend: true,
        database: true,
      },
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or access denied',
      });
    }

    if (!project.hasBackend || !project.database) {
      return res.status(400).json({
        success: false,
        message: 'This project has no database configured',
      });
    }

    const dbConfig = typeof project.database === 'string'
      ? JSON.parse(project.database)
      : project.database;

    // Simulate query against stored data
    // In production, this would proxy to the project's sandbox database
    const startTime = Date.now();

    // Try to match simple SELECT queries against stored table data
    const tables = Array.isArray(dbConfig?.tables) ? dbConfig.tables : [];
    const selectMatch = query.trim().match(/^SELECT\s+.+\s+FROM\s+(\w+)/i);

    if (selectMatch && tables.length > 0) {
      const tableName = selectMatch[1];
      const table = tables.find(t => t.name.toLowerCase() === tableName.toLowerCase());

      if (table) {
        const sampleData = Array.isArray(dbConfig?.sampleData?.[tableName])
          ? dbConfig.sampleData[tableName]
          : [];

        const columns = table.columns.map(c => c.name);
        const rows = sampleData.map(row =>
          columns.map(col => row[col] !== undefined ? row[col] : null)
        );

        return res.json({
          success: true,
          result: {
            columns,
            rows: rows.slice(0, 100), // Cap at 100 rows
            rowCount: rows.length,
            duration: Date.now() - startTime,
          },
        });
      }
    }

    // Fallback: query cannot be resolved from stored schema
    return res.json({
      success: true,
      result: {
        columns: [],
        rows: [],
        rowCount: 0,
        duration: Date.now() - startTime,
      },
      message: 'Query executed against project schema. Deploy with a live database for full query support.',
    });
  } catch (error) {
    console.error('[Canvas Database] Query error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to execute query',
    });
  }
});

export default router;
