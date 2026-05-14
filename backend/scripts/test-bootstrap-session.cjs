#!/usr/bin/env node
/**
 * Bootstrap a test user + valid session directly via Prisma (bypasses Turnstile
 * which is mandatory on the public /api/auth/signup endpoint in production).
 * Prints JSON: { userId, email, sessionId, cookie } so the cycle test can pick it up.
 *
 * Run on EC2:  node backend/scripts/test-bootstrap-session.cjs
 */
const path = require('path');
const crypto = require('crypto');

// Use the universal-chat-backend Prisma client (matches the DB the subscription
// router talks to). server-simple.js (port 3005, auth) uses the same DATABASE_URL.
const ucbDir = path.resolve(__dirname, '..', 'universal-chat-backend');
process.chdir(ucbDir);
const { PrismaClient } = require(path.join(ucbDir, 'node_modules', '@prisma', 'client'));
let bcrypt;
try { bcrypt = require(path.join(ucbDir, 'node_modules', 'bcryptjs')); }
catch { try { bcrypt = require(path.join(ucbDir, 'node_modules', 'bcrypt')); } catch { bcrypt = null; } }
const prisma = new PrismaClient();

(async () => {
  const ts = Date.now().toString(36);
  const email = `cycle-${ts}-${Math.random().toString(36).slice(2, 6)}@test.onelastai.co`;
  const password = bcrypt ? await bcrypt.hash('Pass@1234TestCycle', 10) : 'no-bcrypt-available';
  const sessionId = crypto.randomBytes(32).toString('hex');
  const sessionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const user = await prisma.user.create({
    data: {
      email,
      name: `Cycle Test ${ts}`,
      password,
      authMethod: 'password',
      sessionId,
      sessionExpiry,
      lastLoginAt: new Date(),
    },
  });

  await prisma.$disconnect();

  // Match the cookie names auth.js sets (sessionId is the canonical one used by
  // server-side auth-middleware in this codebase).
  const cookie = `sessionId=${sessionId}; userId=${user.id}; userEmail=${encodeURIComponent(email)}`;
  console.log(JSON.stringify({ userId: user.id, email, sessionId, cookie }));
})().catch((e) => { console.error('BOOTSTRAP FAILED:', e); process.exit(1); });
