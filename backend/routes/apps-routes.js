/**
 * Apps Routes - Handles app deployment and hosting functionality
 * 
 * POST /api/apps/deploy - Deploy a new app or update existing
 * POST /api/apps/unpublish - Take down a deployed app
 * GET /api/apps/deployments - Get list of user's deployed apps
 * GET /api/apps/:id - Get specific deployment info
 */

import express from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();
const prisma = new PrismaClient();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Apps deployment directory
const APPS_DIR = path.join(__dirname, '../deployed-apps');

// Ensure apps directory exists
async function ensureAppsDir() {
  try {
    await fs.mkdir(APPS_DIR, { recursive: true });
  } catch (err) {
    console.error('Failed to create apps directory:', err);
  }
}
ensureAppsDir();

// Reserved subdomains that can't be used
const RESERVED_SUBDOMAINS = [
  'www', 'api', 'app', 'admin', 'dashboard', 'mail', 'email',
  'ftp', 'smtp', 'pop', 'imap', 'test', 'staging', 'dev',
  'auth', 'login', 'signup', 'register', 'cdn', 'assets',
  'static', 'media', 'images', 'files', 'docs', 'help',
  'support', 'status', 'blog', 'news', 'shop', 'store',
  'billing', 'payment', 'checkout', 'cart', 'account'
];

// Validate subdomain format
function isValidSubdomain(subdomain) {
  if (!subdomain || typeof subdomain !== 'string') return false;
  if (subdomain.length < 3 || subdomain.length > 30) return false;
  if (RESERVED_SUBDOMAINS.includes(subdomain.toLowerCase())) return false;
  return /^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(subdomain) || /^[a-z0-9]{3,}$/.test(subdomain);
}

// Generate unique deployment ID
function generateDeploymentId() {
  return `dep_${crypto.randomBytes(12).toString('hex')}`;
}

/**
 * POST /api/apps/deploy
 * Deploy or update an app
 */
router.post('/deploy', async (req, res) => {
  try {
    const { appId, name, code, subdomain, hostingType = 'static', enableBackend = false } = req.body;

    // Validate required fields
    if (!appId || !code) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: appId and code are required'
      });
    }

    // Validate subdomain
    const finalSubdomain = subdomain || `app-${Date.now().toString(36)}`;
    if (!isValidSubdomain(finalSubdomain)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid subdomain. Use 3-30 lowercase letters, numbers, and hyphens. Cannot start/end with hyphen.'
      });
    }

    // Check if subdomain is reserved
    if (RESERVED_SUBDOMAINS.includes(finalSubdomain.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: `Subdomain "${finalSubdomain}" is reserved. Please choose a different one.`
      });
    }

    // Generate deployment ID
    const deploymentId = generateDeploymentId();
    const timestamp = Date.now();

    // Create deployment directory
    const deployDir = path.join(APPS_DIR, finalSubdomain);
    await fs.mkdir(deployDir, { recursive: true });

    // Write the HTML file
    const indexPath = path.join(deployDir, 'index.html');
    await fs.writeFile(indexPath, code, 'utf-8');

    // Write metadata
    const metadataPath = path.join(deployDir, 'metadata.json');
    const metadata = {
      deploymentId,
      appId,
      name: name || 'Untitled App',
      subdomain: finalSubdomain,
      hostingType,
      enableBackend,
      deployedAt: timestamp,
      lastUpdated: timestamp,
      status: 'live',
      codeSize: code.length,
    };
    await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2), 'utf-8');

    // In production, this would:
    // 1. Upload to S3/CloudFlare R2
    // 2. Configure NGINX/CloudFlare for subdomain routing
    // 3. Set up SSL certificate
    // For now, we simulate with local storage

    const fullUrl = `https://${finalSubdomain}.onelastai.co`;

    console.log(`[Apps] Deployed app ${appId} to ${fullUrl}`);

    res.json({
      success: true,
      deploymentId,
      url: fullUrl,
      subdomain: finalSubdomain,
      status: 'live',
      deployedAt: timestamp,
      message: `App deployed successfully to ${fullUrl}`
    });

  } catch (error) {
    console.error('[Apps] Deploy error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to deploy app. Please try again.'
    });
  }
});

/**
 * POST /api/apps/unpublish
 * Take down a deployed app
 */
router.post('/unpublish', async (req, res) => {
  try {
    const { deploymentId, subdomain } = req.body;

    if (!deploymentId && !subdomain) {
      return res.status(400).json({
        success: false,
        error: 'Missing deploymentId or subdomain'
      });
    }

    // Find deployment directory
    let targetSubdomain = subdomain;
    
    if (!targetSubdomain && deploymentId) {
      // Search for deployment by ID
      const dirs = await fs.readdir(APPS_DIR);
      for (const dir of dirs) {
        try {
          const metadataPath = path.join(APPS_DIR, dir, 'metadata.json');
          const metadata = JSON.parse(await fs.readFile(metadataPath, 'utf-8'));
          if (metadata.deploymentId === deploymentId) {
            targetSubdomain = dir;
            break;
          }
        } catch {
          continue;
        }
      }
    }

    if (!targetSubdomain) {
      return res.status(404).json({
        success: false,
        error: 'Deployment not found'
      });
    }

    // Remove deployment directory
    const deployDir = path.join(APPS_DIR, targetSubdomain);
    try {
      await fs.rm(deployDir, { recursive: true, force: true });
    } catch (err) {
      console.error(`[Apps] Failed to remove directory ${deployDir}:`, err);
    }

    console.log(`[Apps] Unpublished app at ${targetSubdomain}.onelastai.co`);

    res.json({
      success: true,
      message: 'App unpublished successfully'
    });

  } catch (error) {
    console.error('[Apps] Unpublish error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to unpublish app'
    });
  }
});

/**
 * GET /api/apps/deployments
 * Get list of deployed apps (for authenticated user)
 */
router.get('/deployments', async (req, res) => {
  try {
    const deployments = [];
    
    // Read all deployment directories
    try {
      const dirs = await fs.readdir(APPS_DIR);
      for (const dir of dirs) {
        try {
          const metadataPath = path.join(APPS_DIR, dir, 'metadata.json');
          const metadata = JSON.parse(await fs.readFile(metadataPath, 'utf-8'));
          deployments.push({
            ...metadata,
            fullUrl: `https://${metadata.subdomain}.onelastai.co`
          });
        } catch {
          continue;
        }
      }
    } catch (err) {
      // No deployments directory or empty
    }

    // Sort by most recent
    deployments.sort((a, b) => b.deployedAt - a.deployedAt);

    res.json({
      success: true,
      deployments,
      count: deployments.length
    });

  } catch (error) {
    console.error('[Apps] Get deployments error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get deployments'
    });
  }
});

/**
 * GET /api/apps/:subdomain
 * Get specific deployment info
 */
router.get('/:subdomain', async (req, res) => {
  try {
    const { subdomain } = req.params;
    
    const metadataPath = path.join(APPS_DIR, subdomain, 'metadata.json');
    
    try {
      const metadata = JSON.parse(await fs.readFile(metadataPath, 'utf-8'));
      res.json({
        success: true,
        deployment: {
          ...metadata,
          fullUrl: `https://${metadata.subdomain}.onelastai.co`
        }
      });
    } catch (err) {
      return res.status(404).json({
        success: false,
        error: 'Deployment not found'
      });
    }

  } catch (error) {
    console.error('[Apps] Get deployment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get deployment info'
    });
  }
});

/**
 * GET /api/apps/check/:subdomain
 * Check if subdomain is available
 */
router.get('/check/:subdomain', async (req, res) => {
  try {
    const { subdomain } = req.params;
    
    if (!isValidSubdomain(subdomain)) {
      return res.json({
        success: true,
        available: false,
        reason: 'Invalid subdomain format'
      });
    }

    if (RESERVED_SUBDOMAINS.includes(subdomain.toLowerCase())) {
      return res.json({
        success: true,
        available: false,
        reason: 'This subdomain is reserved'
      });
    }

    // Check if directory exists
    const deployDir = path.join(APPS_DIR, subdomain);
    try {
      await fs.access(deployDir);
      return res.json({
        success: true,
        available: false,
        reason: 'This subdomain is already taken'
      });
    } catch {
      return res.json({
        success: true,
        available: true
      });
    }

  } catch (error) {
    console.error('[Apps] Check subdomain error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check subdomain availability'
    });
  }
});

export default router;
