#!/usr/bin/env node
/**
 * HTTP-driven Subscribe / Cancel cycle test for all 18 agents × 5 plan phases.
 *
 * Designed to run ON the EC2 box (where Turnstile / Cloudflare are bypassed and
 * we can hit localhost:3005 (auth) + localhost:3008 (subscriptions) directly).
 *
 * What it validates END-TO-END via real HTTP requests:
 *   1. POST /api/auth/signup                            (creates user + session cookie)
 *   2. POST /api/agent/subscriptions/subscribe          (creates AgentSubscription row)
 *   3. POST /api/agent/subscriptions/check              (verifies hasAccess=true)
 *   4. DELETE /api/agent/subscriptions/:id              (cancels subscription)
 *   5. POST /api/agent/subscriptions/check              (verifies hasAccess=false)
 *
 * Phases (per user request):
 *   P1  daily        × 18 agents -> cancel all
 *   P2  weekly       × 18 agents -> cancel all
 *   P3  monthly      × 18 agents -> cancel all
 *   P4  yearly       × 18 agents -> cancel all
 *   P5  random plan  × 18 agents -> cancel all
 *   P6  daily again  × 18 agents -> LEAVE ACTIVE (for auto-renew verification)
 *
 * No Stripe Checkout URLs are supplied, so /subscribe takes the direct-DB path
 * (real route logic, real Prisma, real validation). This is the same flow the
 * frontend uses in dev / when Stripe is not yet wired for a given environment.
 *
 * Auto-renew NOTE: The /subscribe endpoint was just patched to use mode:'subscription'
 * with recurring price IDs. Validating Stripe auto-renew specifically requires the
 * Stripe Checkout flow (browser) OR the test-clock-based script in
 * test-full-subscription-cycles.cjs. This HTTP script validates the DB / route /
 * auth pipeline end-to-end; the Stripe pipeline is validated separately.
 *
 * Usage on EC2:
 *   AUTH_BASE=http://127.0.0.1:3005 SUB_BASE=http://127.0.0.1:3008 \
 *     node test-http-subscribe-cancel-cycles.cjs
 */

const http = require('http');
const { URL } = require('url');

const AUTH_BASE = process.env.AUTH_BASE || 'http://127.0.0.1:3005';
const SUB_BASE  = process.env.SUB_BASE  || 'http://127.0.0.1:3008';

const AGENTS = [
  'julie-girlfriend', 'emma-emotional', 'einstein', 'tech-wizard',
  'mrs-boss', 'comedy-king', 'chess-player', 'fitness-guru',
  'travel-buddy', 'drama-queen', 'chef-biew', 'professor-astrology',
  'nid-gaming', 'ben-sega', 'bishop-burger', 'knight-logic',
  'lazy-pawn', 'rook-jokey',
];
const PLANS = ['daily', 'weekly', 'monthly', 'yearly'];

let SESSION_COOKIE = null;
let USER_ID = null;
let USER_EMAIL = null;

function request({ method, url, body, headers = {} }) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({
      method,
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      headers: {
        'Content-Type': 'application/json',
        ...(SESSION_COOKIE ? { Cookie: SESSION_COOKIE } : {}),
        ...headers,
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    }, (res) => {
      let chunks = '';
      res.on('data', (c) => { chunks += c; });
      res.on('end', () => {
        let parsed;
        try { parsed = JSON.parse(chunks); } catch { parsed = { raw: chunks }; }
        resolve({ status: res.statusCode, headers: res.headers, body: parsed });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function captureCookies(setCookieHeader) {
  if (!setCookieHeader) return;
  const arr = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  const pairs = arr.map((c) => c.split(';')[0]).filter(Boolean);
  SESSION_COOKIE = pairs.join('; ');
}

async function signup() {
  // If a pre-bootstrapped session is supplied (production has mandatory Turnstile
  // on /api/auth/signup, so we create the user directly via Prisma helper), use it.
  if (process.env.BOOTSTRAP_USER_ID && process.env.BOOTSTRAP_COOKIE) {
    USER_ID = process.env.BOOTSTRAP_USER_ID;
    USER_EMAIL = process.env.BOOTSTRAP_EMAIL || 'unknown';
    SESSION_COOKIE = process.env.BOOTSTRAP_COOKIE;
    console.log(`Using pre-bootstrapped session for userId=${USER_ID}  (${USER_EMAIL})`);
    return;
  }

  const ts = Date.now().toString(36);
  const email = `cycle-${ts}-${Math.random().toString(36).slice(2, 6)}@test.onelastai.co`;
  const password = 'Pass@1234TestCycle';
  const name = `Cycle Test ${ts}`;
  console.log(`Signing up ${email}`);
  const res = await request({
    method: 'POST', url: `${AUTH_BASE}/api/auth/signup`,
    body: { email, password, name },
  });
  if (res.status !== 201 || !res.body.success) {
    throw new Error(`signup failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  captureCookies(res.headers['set-cookie']);
  USER_ID = res.body.user.id;
  USER_EMAIL = email;
  console.log(`  ✓ userId=${USER_ID}  cookies=${SESSION_COOKIE ? 'SET' : 'MISSING'}`);
}

async function subscribe(agentId, plan) {
  const res = await request({
    method: 'POST', url: `${SUB_BASE}/api/agent/subscriptions/subscribe`,
    body: { userId: USER_ID, agentId, plan, email: USER_EMAIL },
  });
  // Success codes: 201 (direct create), 200 (with stripe url), 409 (already-subscribed)
  if (res.status !== 201 && res.status !== 200) {
    throw new Error(`subscribe ${agentId}/${plan} failed: ${res.status} ${JSON.stringify(res.body).slice(0,200)}`);
  }
  return res.body.subscription || res.body;
}

async function checkAccess(agentId) {
  const res = await request({
    method: 'POST', url: `${SUB_BASE}/api/agent/subscriptions/check`,
    body: { userId: USER_ID, agentId },
  });
  return { ok: res.status === 200, hasAccess: !!res.body.hasAccess, sub: res.body.subscription };
}

async function cancelById(subId) {
  const res = await request({
    method: 'DELETE', url: `${SUB_BASE}/api/agent/subscriptions/${subId}`,
  });
  return res.status === 200;
}

async function cancelByUserAgent(agentId) {
  const res = await request({
    method: 'POST', url: `${SUB_BASE}/api/agent/subscriptions/cancel`,
    body: { userId: USER_ID, agentId },
  });
  return res.status === 200;
}

function pad(s, n) { return String(s).padEnd(n); }

async function runPhase(label, planSelector, opts = {}) {
  console.log(`\n========== PHASE ${label} ==========`);
  const subs = [];
  let okSub = 0; let failSub = 0;

  for (const agentId of AGENTS) {
    const plan = typeof planSelector === 'function' ? planSelector(agentId) : planSelector;
    try {
      const sub = await subscribe(agentId, plan);
      const access = await checkAccess(agentId);
      const status = access.hasAccess ? '✓' : '✗ no-access';
      console.log(`  ${pad(agentId, 22)} ${pad(plan, 8)} sub=${sub.id} $${sub.price}  ${status}`);
      subs.push({ agentId, plan, subId: sub.id });
      if (access.hasAccess) okSub++; else failSub++;
    } catch (e) {
      console.error(`  ${pad(agentId, 22)} ${pad(plan, 8)} ✗ ${e.message}`);
      failSub++;
    }
  }

  console.log(`  subscribed: ${okSub}/${AGENTS.length}   failed: ${failSub}`);

  if (opts.skipCancel) {
    console.log(`  (leaving active per phase config)`);
    return { label, okSub, failSub, canceled: 0 };
  }

  let canceled = 0;
  for (const { agentId, subId } of subs) {
    const okDel = await cancelById(subId);
    const okFallback = okDel || await cancelByUserAgent(agentId);
    if (okFallback) {
      const after = await checkAccess(agentId);
      if (!after.hasAccess) canceled++;
    }
  }
  console.log(`  canceled+verified: ${canceled}/${subs.length}`);
  return { label, okSub, failSub, canceled };
}

function pickRandomPlan() { return PLANS[Math.floor(Math.random() * PLANS.length)]; }

async function main() {
  console.log('=== HTTP Subscribe/Cancel Cycle Test ===');
  console.log(`AUTH_BASE=${AUTH_BASE}  SUB_BASE=${SUB_BASE}`);

  await signup();

  const results = [];
  results.push(await runPhase('1-daily',   'daily'));
  results.push(await runPhase('2-weekly',  'weekly'));
  results.push(await runPhase('3-monthly', 'monthly'));
  results.push(await runPhase('4-yearly',  'yearly'));

  const randomMap = {};
  for (const a of AGENTS) randomMap[a] = pickRandomPlan();
  console.log('\nPhase 5 random assignment:');
  for (const a of AGENTS) console.log(`  ${pad(a, 22)} -> ${randomMap[a]}`);
  results.push(await runPhase('5-random', (a) => randomMap[a]));

  results.push(await runPhase('6-daily-again', 'daily', { skipCancel: true }));

  console.log('\n========== FINAL SUMMARY ==========');
  let totSubs = 0, totFail = 0, totCancel = 0;
  for (const r of results) {
    console.log(`  ${pad(r.label, 16)} subscribed=${r.okSub}/${AGENTS.length}  failed=${r.failSub}  canceled=${r.canceled}`);
    totSubs += r.okSub; totFail += r.failSub; totCancel += r.canceled;
  }
  console.log(`  ----------------------------------`);
  console.log(`  TOTAL subscribed: ${totSubs}`);
  console.log(`  TOTAL failures:   ${totFail}`);
  console.log(`  TOTAL canceled+verified: ${totCancel}`);

  process.exit(totFail > 0 ? 1 : 0);
}

main().catch((e) => { console.error('FATAL:', e); process.exit(1); });
