/**
 * Canvas Studio Deployment Service
 * 
 * Handles deploying projects to Vercel, Railway, Netlify, and Cloudflare Pages.
 * Credentials are stored encrypted in the database via backend API.
 * Deploy history is tracked in the database (CanvasDeployment table).
 * NO localStorage — all data persisted server-side.
 */

import {
  DeploymentPlatform,
  DeploymentCredentials,
  DeploymentConfig,
  DeploymentResult,
  DeploymentStatus,
} from '../types';

// ==================== CREDENTIALS MANAGEMENT (DATABASE) ====================

// In-memory cache to avoid repeated API calls within same session
let credentialsCache: DeploymentCredentials[] | null = null;
let credentialsCacheTime = 0;
const CACHE_TTL = 30_000; // 30 seconds — short to minimize exposure window

// Clear cache on page/tab switch for security
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      credentialsCache = null;
      credentialsCacheTime = 0;
    }
  });
}

/** Get all saved deployment credentials from database */
export async function getCredentials(): Promise {
  // Return cache if fresh
  if (credentialsCache && Date.now() - credentialsCacheTime  ({
      platform: c.provider,
      token: c.token, // Masked from backend (••••XXXX)
      teamId: c.teamId,
      label: c.name,
      addedAt: c.createdAt || Date.now(),
      id: c.id,
      isValid: c.isValid,
    }));

    credentialsCache = creds;
    credentialsCacheTime = Date.now();
    return creds;
  } catch {
    return [];
  }
}

/** Save a deployment credential to database */
export async function saveCredential(cred): Promise {
  try {
    const response = await fetch('/api/canvas/credentials', {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        provider: cred.platform,
        token: cred.token,
        name: cred.label || `${cred.platform} Account`,
        teamId: cred.teamId,
      }),
    });

    // Invalidate cache
    credentialsCache = null;
    return response.ok;
  } catch {
    return false;
  }
}

/** Remove a deployment credential from database */
export async function removeCredential(platform, label?): Promise {
  try {
    const creds = await getCredentials();
    const cred = creds.find(c => 
      label ? (c.platform === platform && c.label === label) : c.platform === platform
    );
    if (!cred || !(cred).id) return false;

    const response = await fetch(`/api/canvas/credentials/${(cred).id}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    // Invalidate cache
    credentialsCache = null;
    return response.ok;
  } catch {
    return false;
  }
}

/** Get credential for a specific platform from database */
export async function getCredentialForPlatform(platform): Promise {
  const creds = await getCredentials();
  return creds.find(c => c.platform === platform) || null;
}

/** Check if user has credentials for a platform */
export async function hasCredentials(platform): Promise {
  const cred = await getCredentialForPlatform(platform);
  return cred !== null;
}

// ==================== DEPLOYMENT HISTORY (DATABASE) ====================

// In-memory history for current session (written to DB via deploy endpoint)
let sessionHistory: DeploymentHistoryEntry[] = [];

export function getDeploymentHistory(): DeploymentHistoryEntry[] {
  return sessionHistory;
}

export function addDeploymentHistory(entry) {
  sessionHistory.unshift(entry);
  if (sessionHistory.length > 20) {
    sessionHistory = sessionHistory.slice(0, 20);
  }
}

// ==================== PLATFORM METADATA ====================

export const PLATFORMS: PlatformInfo[] = [
  {
    id: 'maula',
    name: 'Maula.ai',
    icon: '🚀',
    color: '#8B5CF6',
    tokenUrl: '',
    tokenGuide: 'No token needed — deploy instantly with your Maula account!',
    features: ['Instant Deploy', 'Free SSL', 'Global CDN', 'Custom Subdomain', 'Shareable Link'],
    requiresTeamId,
  },
  {
    id: 'vercel',
    name: 'Vercel',
    icon: '▲',
    color: '#000000',
    tokenUrl: 'https://vercel.com/account/tokens',
    tokenGuide: 'Go to Vercel → Settings → Tokens → Create Token',
    features: ['Automatic SSL', 'Edge Network', 'Instant Deploys', 'Preview URLs'],
    requiresTeamId,
  },
  {
    id: 'netlify',
    name: 'Netlify',
    icon: '◆',
    color: '#00C7B7',
    tokenUrl: 'https://app.netlify.com/user/applications#personal-access-tokens',
    tokenGuide: 'Go to Netlify → User Settings → Applications → Personal Access Tokens',
    features: ['Automatic SSL', 'CDN', 'Form Handling', 'Split Testing'],
    requiresTeamId,
  },
  {
    id: 'railway',
    name: 'Railway',
    icon: '🚂',
    color: '#0B0D0E',
    tokenUrl: 'https://railway.app/account/tokens',
    tokenGuide: 'Go to Railway → Account → Tokens → Create Token',
    features: ['Auto Deploy', 'Databases', 'Background Jobs', 'Cron Jobs'],
    requiresTeamId,
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare Pages',
    icon: '☁️',
    color: '#F38020',
    tokenUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    tokenGuide: 'Go to Cloudflare → My Profile → API Tokens → Create Token',
    features: ['Edge Network', 'Workers', 'KV Storage', 'Fast Builds'],
    requiresTeamId,
  },
];

export function getPlatformInfo(platform): PlatformInfo {
  return PLATFORMS.find(p => p.id === platform)!;
}

// ==================== DEPLOYMENT API ====================

/**
 * Deploy to Maula.ai hosting (S3 + subdomain)
 * No token needed — uses the backend Express API directly
 */
export async function deployToMaula(
  config,
  files: Record,
  onStatus?,
): Promise {
  onStatus?.({
    state: 'preparing',
    platform: 'maula',
    progress,
    message: 'Preparing project for Maula.ai...',
    logs: ['🚀 Deploying to Maula.ai...'],
  });

  try {
    // Clean file paths
    const cleanFiles: Record = {};
    for (const [path, content] of Object.entries(files)) {
      const cleanPath = path.startsWith('/') ? path.slice(1) : path;
      if (cleanPath && content) {
        cleanFiles[cleanPath] = content;
      }
    }

    onStatus?.({
      state: 'uploading',
      platform: 'maula',
      progress,
      message: `Uploading ${Object.keys(cleanFiles).length} files...`,
      logs: ['🚀 Deploying to Maula.ai...', `📦 Uploading ${Object.keys(cleanFiles).length} files...`],
    });

    // Call the backend Express API (port 3005 proxied through nginx)
    const response = await fetch('/api/canvas/deploy', {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        projectName: config.projectName,
        files,
        type: 'html',
      }),
    });

    onStatus?.({
      state: 'deploying',
      platform: 'maula',
      progress,
      message: 'Publishing to CDN...',
      logs: ['🚀 Deploying to Maula.ai...', `📦 Uploading ${Object.keys(cleanFiles).length} files...`, '🌐 Publishing to CDN...'],
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      const err = data.error || 'Deployment failed';
      onStatus?.({
        state: 'error',
        platform: 'maula',
        message,
        logs: [err],
        error,
      });
      addDeploymentHistory({
        id: `deploy_${Date.now()}`,
        platform: 'maula',
        projectName: config.projectName,
        status: 'failed',
        error,
        timestamp: Date.now(),
      });
      return { success, platform: 'maula', error, errorType: 'build', timestamp: Date.now() };
    }

    const url = data.url;
    onStatus?.({
      state: 'ready',
      platform: 'maula',
      progress,
      message: '✅ Live on Maula.ai!',
      logs: [
        '🚀 Deploying to Maula.ai...',
        `📦 Uploaded ${data.filesUploaded || Object.keys(cleanFiles).length} files`,
        '🌐 Published to CDN',
        `✅ Live at ${url}`,
      ],
      url,
    });

    addDeploymentHistory({
      id: data.deploymentId || `deploy_${Date.now()}`,
      platform: 'maula',
      projectName: config.projectName,
      url,
      status: 'success',
      timestamp: Date.now(),
    });

    return {
      success,
      platform: 'maula',
      url,
      deploymentId: data.deploymentId,
      buildLogs: [`Deployed ${data.filesUploaded || Object.keys(cleanFiles).length} files to ${url}`],
      timestamp: Date.now(),
    };
  } catch (err) {
    const error = err.message || 'Network error';
    onStatus?.({
      state: 'error',
      platform: 'maula',
      message,
      logs: [error],
      error,
    });
    addDeploymentHistory({
      id: `deploy_${Date.now()}`,
      platform: 'maula',
      projectName: config.projectName,
      status: 'failed',
      error,
      timestamp: Date.now(),
    });
    return { success, platform: 'maula', error, errorType: 'network', timestamp: Date.now() };
  }
}

/**
 * Deploy the current project to a platform
 */
export async function deployProject(
  config,
  files: Record,
  onStatus?,
): Promise {
  // Maula hosting — no token needed, use dedicated function
  if (config.platform === 'maula') {
    return deployToMaula(config, files, onStatus);
  }

  const credential = await getCredentialForPlatform(config.platform);
  
  if (!credential) {
    return {
      success,
      platform: config.platform,
      error: `No ${getPlatformInfo(config.platform).name} credentials found. Please add your API token in the Deploy panel.`,
      errorType: 'auth',
      timestamp: Date.now(),
    };
  }

  onStatus?.({
    state: 'preparing',
    platform: config.platform,
    progress,
    message: `Preparing project for ${getPlatformInfo(config.platform).name}...`,
    logs: ['Preparing deployment bundle...'],
  });

  try {
    onStatus?.({
      state: 'uploading',
      platform: config.platform,
      progress,
      message: 'Uploading files...',
      logs: ['Preparing deployment bundle...', `Uploading ${Object.keys(files).length} files...`],
    });

    // External deploys go through the backend canvas deploy API
    const response = await fetch('/api/canvas/deploy', {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        provider: config.platform,
        projectName: config.projectName,
        framework: config.framework || 'static',
        files: Object.entries(files).map(([path, content]) => ({
          path: path.startsWith('/') ? path.slice(1) ,
          content,
        })),
        envVars: config.envVars,
        subdomain: config.projectName?.toLowerCase().replace(/\s+/g, '-'),
      }),
    });

    onStatus?.({
      state: 'building',
      platform: config.platform,
      progress,
      message: 'Building project...',
      logs: ['Preparing deployment bundle...', `Uploading ${Object.keys(files).length} files...`, 'Build started...'],
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      const result: DeploymentResult = {
        success,
        platform: config.platform,
        error: data.error || 'Deployment failed',
        errorType: data.errorType || 'build',
        buildLogs: data.buildLogs,
        timestamp: Date.now(),
      };

      onStatus?.({
        state: 'error',
        platform: config.platform,
        message: result.error || 'Deployment failed',
        logs: data.buildLogs || [result.error || 'Unknown error'],
        error: result.error,
      });

      addDeploymentHistory({
        id: `deploy_${Date.now()}`,
        platform: config.platform,
        projectName: config.projectName,
        status: 'failed',
        error: result.error,
        timestamp: Date.now(),
      });

      return result;
    }

    // Success!
    const result: DeploymentResult = {
      success,
      platform: config.platform,
      url: data.url,
      deploymentId: data.deploymentId,
      buildLogs: data.buildLogs,
      timestamp: Date.now(),
    };

    onStatus?.({
      state: 'ready',
      platform: config.platform,
      progress,
      message: 'Deployed successfully!',
      logs: [...(data.buildLogs || []), '✅ Deployment complete!'],
      url: data.url,
    });

    addDeploymentHistory({
      id: data.deploymentId || `deploy_${Date.now()}`,
      platform: config.platform,
      projectName: config.projectName,
      url: data.url,
      status: 'success',
      timestamp: Date.now(),
    });

    return result;
  } catch (err) {
    const error = err.message || 'Network error during deployment';
    
    onStatus?.({
      state: 'error',
      platform: config.platform,
      message,
      logs: [error],
      error,
    });

    addDeploymentHistory({
      id: `deploy_${Date.now()}`,
      platform: config.platform,
      projectName: config.projectName,
      status: 'failed',
      error,
      timestamp: Date.now(),
    });

    return {
      success,
      platform: config.platform,
      error,
      errorType: 'network',
      timestamp: Date.now(),
    };
  }
}

/**
 * Auto-fix build errors by sending them to the AI agent
 */
export async function requestBuildFix(
  error,
  buildLogs,
  files: Record,
): Promise; explanation: string } | null> {
  try {
    const response = await fetch('/api/canvas/build-validate', {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({ error, buildLogs, files }),
    });

    const data = await response.json();
    if (data.success && data.fixedFiles) {
      return {
        fixedFiles: data.fixedFiles,
        explanation: data.explanation || 'Build errors fixed.',
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Get all files needed for deployment, including generated config files
 */
export function prepareDeploymentFiles(
  files: Record,
  config,
): Record {
  const deployFiles: Record = {};

  for (const [path, content] of Object.entries(files)) {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    deployFiles[cleanPath] = content;
  }

  if (!deployFiles['package.json']) {
    const pkg: Record = {
      name: config.projectName.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      version: '1.0.0',
      description: 'Built with Maula.AI Canvas Studio',
      private,
    };

    if (config.framework === 'static') {
      pkg.scripts = { start: 'npx serve .' };
    } else if (config.framework === 'vite') {
      pkg.scripts = { dev: 'vite', build: 'vite build', preview: 'vite preview' };
      pkg.devDependencies = { vite: '^5.4.0' };
    }

    deployFiles['package.json'] = JSON.stringify(pkg, null, 2);
  }

  if (config.platform === 'vercel' && !deployFiles['vercel.json']) {
    const vercelConfig: Record = {
      framework: config.framework === 'static' ? null ,
      buildCommand: config.buildCommand || (config.framework === 'static' ? undefined : 'npm run build'),
      outputDirectory: config.outputDir || (config.framework === 'static' ? '.' : 'dist'),
    };
    Object.keys(vercelConfig).forEach(k => vercelConfig[k] === undefined && delete vercelConfig[k]);
    deployFiles['vercel.json'] = JSON.stringify(vercelConfig, null, 2);
  }

  if (config.platform === 'netlify' && !deployFiles['netlify.toml']) {
    const toml = config.framework === 'static'
      ? `[build]\n  publish = "."\n`
      : `[build]\n  command = "${config.buildCommand || 'npm run build'}"\n  publish = "${config.outputDir || 'dist'}"\n`;
    deployFiles['netlify.toml'] = toml;
  }

  return deployFiles;
}

// ==================== EXPORTS ====================

const deploymentService = {
  getCredentials,
  saveCredential,
  removeCredential,
  getCredentialForPlatform,
  hasCredentials,
  deployProject,
  deployToMaula,
  requestBuildFix,
  prepareDeploymentFiles,
  getDeploymentHistory,
  addDeploymentHistory,
  PLATFORMS,
  getPlatformInfo,
};

export default deploymentService;
