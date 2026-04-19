/**
 * ISOLATED AGENT BACKEND — Single Agent Process
 * 
 * Runs ONE agent with its own:
 *   - Port (from AGENT_PORT env)
 *   - API keys (from per-agent .env)
 *   - Rate limits (from env)
 *   - Provider cascade (from env)
 * 
 * Shares:
 *   - Source code (this _template/ directory)
 *   - node_modules (symlinked from universal-chat-backend)
 *   - Database (PostgreSQL, queries filtered by agentId)
 *   - Redis (shared instance)
 * 
 * Usage: AGENT_ID=comedy-king PORT=4001 node server.js
 * Or via PM2 ecosystem with env_file
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load agent-specific .env file FIRST
const agentId = process.env.AGENT_ID;
if (!agentId) {
  console.error('FATAL: AGENT_ID environment variable is required');
  process.exit(1);
}

// Load agent-specific env (overrides any existing env vars)
const envPath = path.resolve(__dirname, '..', 'envs', `${agentId}.env`);
dotenv.config({ path: envPath });

// Also load shared env as fallback
dotenv.config({ path: path.resolve(__dirname, '..', '..', 'universal-chat-backend', '.env') });

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { loadAgentConfig } from './lib/agent-config-loader.js';

// Import the chat-stream route — reuses universal-chat-backend's via symlink
import agentChatStreamRouter from '../../universal-chat-backend/routes/agent-chat-stream.js';
// Import auth middleware for session verification
import { verifyRequestAsync } from '../../universal-chat-backend/lib/auth-middleware.js';

const app = express();
const PORT = process.env.PORT || process.env.AGENT_PORT || 4001;
const config = loadAgentConfig(agentId);

console.log(`[agent-${agentId}] Starting isolated backend on port ${PORT}`);
console.log(`[agent-${agentId}] Config:`, JSON.stringify({
  primaryProvider: config.primaryProvider,
  rateLimit: config.rateLimitPerIp,
  temperature: config.temperature,
  tools: config.enabledTools?.length || 'all',
}, null, 2));

// Trust proxy (behind nginx)
app.set('trust proxy', 1);

// Security
app.use(helmet());

// CORS
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || [
    'https://onelastai.co',
    'https://www.onelastai.co',
    'https://chat.onelastai.co',
  ],
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

// Health endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    agent: agentId,
    port: PORT,
    uptime: process.uptime(),
    memory: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
  });
});

// Per-agent rate limiter
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX = config.rateLimitPerIp || 30;

function getRateLimitKey(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? forwarded.split(',')[0] : req.headers['x-real-ip'] || 'unknown';
}

app.use('/api/agent/chat-stream', (req, res, next) => {
  const key = getRateLimitKey(req);
  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return next();
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return res.status(429).json({
      error: `Rate limit exceeded for agent ${agentId}. Max ${RATE_LIMIT_MAX}/hour.`,
    });
  }
  entry.count++;
  next();
});

// Force agentId into request body — this agent only serves its own ID
app.use('/api/agent/chat-stream', (req, res, next) => {
  if (req.method === 'POST') {
    req.body = req.body || {};
    req.body.agentId = agentId; // Override — this backend IS this agent
  }
  next();
});

// Mount the chat-stream route
app.use('/api/agent/chat-stream', agentChatStreamRouter);

// Catch-all (no path pattern — Express 5 doesn't support bare '*')
app.use((req, res) => {
  res.status(404).json({
    error: `Agent ${agentId} backend — only /api/agent/chat-stream is served here`,
  });
});

// Start
app.listen(PORT, () => {
  console.log(`[agent-${agentId}] ✅ Isolated backend running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log(`[agent-${agentId}] SIGTERM received, shutting down...`);
  process.exit(0);
});
process.on('SIGINT', () => {
  console.log(`[agent-${agentId}] SIGINT received, shutting down...`);
  process.exit(0);
});
