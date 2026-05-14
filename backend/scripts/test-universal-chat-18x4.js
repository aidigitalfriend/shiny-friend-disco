#!/usr/bin/env node
/**
 * UNIVERSAL CHAT — 18 AGENTS × 4 PLANS subscribe/cancel cycle test
 *
 * Flow:
 *   1. Sign up a fresh test user (skips email verify since flag is on)
 *   2. For each plan in [daily, weekly, monthly, yearly]:
 *        a. Subscribe all 18 agents to that plan
 *        b. Verify all 18 active via GET /api/subscriptions/user/:userId
 *        c. Cancel all 18
 *        d. Verify all 18 cancelled
 *   3. Final round: random plan per agent (left active for dashboard verify)
 *   4. Print test credentials and the active subscription summary
 *
 * Runs against:
 *   shiny-backend (auth)        http://127.0.0.1:3005
 *   universal-chat-backend      http://127.0.0.1:3008
 *
 * Designed to be executed on the EC2 host (where both services listen on 127.*).
 */

import http from 'node:http';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const CHAT  = process.env.CHAT_URL  || 'http://127.0.0.1:3008';
const prisma = new PrismaClient();

const AGENTS = [
  'julie-girlfriend', 'emma-emotional', 'einstein', 'tech-wizard',
  'mrs-boss', 'comedy-king', 'chess-player', 'fitness-guru',
  'travel-buddy', 'drama-queen', 'chef-biew', 'professor-astrology',
  'nid-gaming', 'ben-sega', 'bishop-burger', 'knight-logic',
  'lazy-pawn', 'rook-jokey',
];
const PLANS = ['daily', 'weekly', 'monthly', 'yearly'];

// ─────────────────────────────────────────────
// HTTP helper (no axios — keep deps zero)
// ─────────────────────────────────────────────
function request(method, url, body, cookies = '') {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const data = body ? Buffer.from(JSON.stringify(body)) : null;
    const req = http.request({
      method,
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': data.length } : {}),
        ...(cookies ? { Cookie: cookies } : {}),
      },
      timeout: 15000,
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = raw ? JSON.parse(raw) : null; } catch (_) { json = { raw }; }
        resolve({ status: res.statusCode, body: json, headers: res.headers });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    if (data) req.write(data);
    req.end();
  });
}

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
async function signup(email, password, name) {
  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      password: hashed,
      name,
      authMethod: 'password',
      emailVerified: new Date(),   // skip verification — verified test user
      isActive: true,
    },
    select: { id: true, email: true, name: true },
  });
  return user;
}

async function subscribe(userId, agentId, plan) {
  const r = await request('POST', `${CHAT}/api/subscriptions/subscribe`, { userId, agentId, plan });
  return r;
}

async function cancel(userId, agentId) {
  const r = await request('POST', `${CHAT}/api/subscriptions/cancel`, { userId, agentId });
  return r;
}

async function listSubs(userId, status = null) {
  const q = status ? `?status=${status}` : '';
  const r = await request('GET', `${CHAT}/api/subscriptions/user/${userId}${q}`);
  return r.body?.subscriptions || r.body?.data || [];
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ─────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────
async function main() {
  // Generate deterministic-but-unique credentials
  const stamp = Date.now().toString(36);
  const email = `test+sub-${stamp}@onelastai.co`;
  const password = `Test-${crypto.randomBytes(6).toString('hex')}!A1`;
  const name = `Sub Tester ${stamp}`;

  console.log(`\n╔══════════════════════════════════════════════════════════╗`);
  console.log(`║  UNIVERSAL CHAT 18×4 subscribe/cancel cycle test         ║`);
  console.log(`╚══════════════════════════════════════════════════════════╝\n`);
  console.log(`Chat backend:   ${CHAT}`);
  console.log(`Agents:         ${AGENTS.length}`);
  console.log(`Plans:          ${PLANS.join(', ')}\n`);

  // 1. Signup
  console.log('▶ Step 1: signup test user');
  const user = await signup(email, password, name);
  console.log(`  ✓ user created  id=${user.id}  email=${user.email}`);

  // 1b. Ensure all 18 Agent rows exist (FK target for AgentSubscription)
  console.log('▶ Step 1b: ensure 18 Agent rows exist');
  for (const agentId of AGENTS) {
    await prisma.agent.upsert({
      where: { agentId },
      update: {},
      create: {
        agentId,
        name: agentId.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' '),
        systemPrompt: `You are ${agentId}, a helpful AI agent.`,
        welcomeMessage: `Hi! I'm ${agentId}. How can I help today?`,
        status: 'active',
      },
    });
  }
  console.log(`  ✓ ${AGENTS.length} agents upserted`);

  let allOk = true;

  // 2. Cycle each plan
  for (const plan of PLANS) {
    console.log(`\n▶ Step 2: PLAN = ${plan.toUpperCase()}`);

    // 2a. Subscribe all 18
    console.log(`  → subscribing all ${AGENTS.length} agents…`);
    const subResults = [];
    for (const agentId of AGENTS) {
      const r = await subscribe(user.id, agentId, plan);
      const ok = r.status === 201 || r.status === 200;
      subResults.push({ agentId, plan, status: r.status, ok, body: r.body });
      if (!ok) {
        console.log(`     ✗ ${agentId}  HTTP ${r.status}  ${JSON.stringify(r.body).slice(0, 200)}`);
        allOk = false;
      }
    }
    const subOk = subResults.filter(r => r.ok).length;
    console.log(`     ${subOk}/${AGENTS.length} subscribed`);

    await sleep(300);

    // 2b. Verify active count
    const active = await listSubs(user.id, 'active');
    console.log(`     active in DB: ${active.length}  (expected: ${AGENTS.length})`);
    const activeByAgent = new Set(active.map(s => s.agentId));
    const missingActive = AGENTS.filter(a => !activeByAgent.has(a));
    if (missingActive.length) {
      console.log(`     ✗ missing active: ${missingActive.join(', ')}`);
      allOk = false;
    }

    // 2c. Cancel all 18
    console.log(`  → cancelling all ${AGENTS.length} agents…`);
    const cancelResults = [];
    for (const agentId of AGENTS) {
      const r = await cancel(user.id, agentId);
      const ok = r.status === 200;
      cancelResults.push({ agentId, status: r.status, ok });
      if (!ok) {
        console.log(`     ✗ ${agentId}  HTTP ${r.status}  ${JSON.stringify(r.body).slice(0, 200)}`);
        allOk = false;
      }
    }
    const cancelOk = cancelResults.filter(r => r.ok).length;
    console.log(`     ${cancelOk}/${AGENTS.length} cancelled`);

    await sleep(300);

    // 2d. Verify zero active
    const stillActive = await listSubs(user.id, 'active');
    console.log(`     active after cancel: ${stillActive.length}  (expected: 0)`);
    if (stillActive.length) {
      console.log(`     ✗ still active: ${stillActive.map(s => s.agentId).join(', ')}`);
      allOk = false;
    }
  }

  // 3. Final round — random plan per agent, leave active
  console.log(`\n▶ Step 3: FINAL — random plan per agent (left active for dashboard verify)`);
  const finalAssignments = [];
  for (const agentId of AGENTS) {
    const plan = PLANS[Math.floor(Math.random() * PLANS.length)];
    const r = await subscribe(user.id, agentId, plan);
    const ok = r.status === 201 || r.status === 200;
    finalAssignments.push({ agentId, plan, ok });
    console.log(`     ${ok ? '✓' : '✗'} ${agentId.padEnd(22)} → ${plan}`);
    if (!ok) allOk = false;
  }

  await sleep(300);
  const finalActive = await listSubs(user.id, 'active');
  console.log(`\n  Active subscriptions in DB: ${finalActive.length} / ${AGENTS.length}`);

  // ─── SUMMARY ───
  console.log('\n' + '═'.repeat(60));
  console.log('  TEST CREDENTIALS  (use these to sign in to the dashboard)');
  console.log('═'.repeat(60));
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
  console.log(`  User ID:  ${user.id}`);
  console.log('═'.repeat(60));
  console.log('\n  Active plans (final state):');
  for (const s of finalActive) {
    const expiry = s.expiryDate ? new Date(s.expiryDate).toISOString().slice(0, 10) : '?';
    console.log(`    • ${s.agentId.padEnd(22)} ${s.plan.padEnd(8)} expires ${expiry}`);
  }
  console.log('\n  Status:', allOk ? '✅ ALL CHECKS PASSED' : '⚠ some checks failed (see above)');
  process.exit(allOk ? 0 : 1);
}

main().catch(err => {
  console.error('\nFATAL:', err.message);
  console.error(err);
  process.exit(2);
});
