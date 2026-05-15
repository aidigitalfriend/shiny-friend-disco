#!/usr/bin/env node
/**
 * Full Subscription Cycle Test (Stripe TEST mode, with test clocks)
 *
 * Validates the complete plan/auto-renew/cancel lifecycle for ALL 18 agents
 * across 6 phases, simulating real billing periods in seconds using Stripe
 * test clocks (https://stripe.com/docs/billing/testing/test-clocks).
 *
 * Phases:
 *   1) Subscribe 18 daily   -> advance 25h  -> verify auto-renew -> cancel all
 *   2) Subscribe 18 weekly  -> advance 8d   -> verify auto-renew -> cancel all
 *   3) Subscribe 18 monthly -> advance 32d  -> verify auto-renew -> cancel all
 *   4) Subscribe 18 yearly  -> advance 366d -> verify auto-renew -> cancel all
 *   5) Subscribe 18 random  -> advance per-plan -> verify auto-renew -> cancel all
 *   6) Subscribe 18 daily   -> advance 25h  -> verify auto-renew (final)
 *
 * Each phase uses a FRESH test-clock customer so clock advances don't bleed
 * between phases. Run from repo root:
 *   node backend/scripts/test-full-subscription-cycles.cjs
 *
 * Reads STRIPE_SECRET_KEY from backend/.env. ABORTS if key is not sk_test_*.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const Stripe = require('stripe');
const fs = require('fs');

if (!process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_')) {
  console.error('REFUSING TO RUN: STRIPE_SECRET_KEY is not a test key.');
  process.exit(1);
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PRICES = JSON.parse(fs.readFileSync(path.join(__dirname, '.stripe-test-prices-recurring.json'), 'utf8'));
const AGENTS = Object.keys(PRICES);
const PLANS = ['daily', 'weekly', 'monthly', 'yearly'];

const ADVANCE_SECONDS = {
  daily:   25 * 3600,           // 25 hours
  weekly:  8 * 24 * 3600,       // 8 days
  monthly: 32 * 24 * 3600,      // 32 days
  yearly:  366 * 24 * 3600,     // 366 days
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withRetry(fn, label, attempts = 4) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try { return await fn(); } catch (e) {
      lastErr = e;
      if (e?.code === 'lock_timeout' || e?.code === 'rate_limit' || /lock/i.test(e?.message || '')) {
        await sleep(500 * (i + 1));
        continue;
      }
      throw e;
    }
  }
  throw new Error(`${label} failed after ${attempts}: ${lastErr?.message || lastErr}`);
}

async function createClockedCustomer(label) {
  const clock = await stripe.testHelpers.testClocks.create({
    frozen_time: Math.floor(Date.now() / 1000),
    name: `cycle-test ${label}`,
  });
  const customer = await stripe.customers.create({
    email: `cycle-${label}-${Date.now()}@test.onelastai.co`,
    test_clock: clock.id,
    name: `Cycle Test ${label}`,
  });
  const pm = await stripe.paymentMethods.create({
    type: 'card',
    card: { token: 'tok_visa' },
  });
  await stripe.paymentMethods.attach(pm.id, { customer: customer.id });
  await stripe.customers.update(customer.id, {
    invoice_settings: { default_payment_method: pm.id },
  });
  return { clock, customer, pm };
}

async function advanceClock(clockId, seconds) {
  const target = Math.floor(Date.now() / 1000) + seconds;
  // Actually we need the clock's current frozen_time; fetch then add.
  const c = await stripe.testHelpers.testClocks.retrieve(clockId);
  const newTime = c.frozen_time + seconds;
  await stripe.testHelpers.testClocks.advance(clockId, { frozen_time: newTime });
  // Poll until ready
  for (let i = 0; i < 60; i++) {
    const cur = await stripe.testHelpers.testClocks.retrieve(clockId);
    if (cur.status === 'ready') return cur;
    if (cur.status === 'internal_failure') throw new Error('test clock internal_failure');
    await sleep(1500);
  }
  throw new Error('test clock advance timed out');
}

// Stripe limits test-clock customers to 3 active subscriptions each.
// Chunk the 18 agents into groups of 3 and use one clock+customer per chunk.
const CHUNK_SIZE = 3;
function chunkAgents() {
  const out = [];
  for (let i = 0; i < AGENTS.length; i += CHUNK_SIZE) {
    out.push(AGENTS.slice(i, i + CHUNK_SIZE));
  }
  return out;
}

async function subscribeChunk(customerId, agents, planSelector) {
  const subs = [];
  for (const agentId of agents) {
    const plan = typeof planSelector === 'function' ? planSelector(agentId) : planSelector;
    const priceId = PRICES[agentId][plan].priceId;
    const sub = await withRetry(() => stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      off_session: true,
      payment_behavior: 'error_if_incomplete',
      expand: ['latest_invoice.payment_intent'],
      metadata: { agentId, plan, cycleTest: 'true' },
    }), `subscribe ${agentId}/${plan}`);
    subs.push({ agentId, plan, sub });
  }
  return subs;
}

async function verifyAutoRenew(subs, clockId) {
  let renewed = 0;
  let failed = 0;
  const details = [];
  for (const { agentId, plan, sub } of subs) {
    const fresh = await stripe.subscriptions.retrieve(sub.id, { expand: ['latest_invoice'] });
    const periodEndAdvanced = fresh.current_period_end > sub.current_period_end ||
      (fresh.items.data[0].current_period_end > (sub.items.data[0]?.current_period_end || 0));
    const invoiceList = await stripe.invoices.list({ subscription: sub.id, limit: 5 });
    const paidCount = invoiceList.data.filter((i) => i.status === 'paid').length;
    const ok = fresh.status === 'active' && paidCount >= 2 && !fresh.cancel_at_period_end;
    if (ok) renewed++; else failed++;
    details.push({
      agentId, plan, subId: sub.id,
      status: fresh.status,
      paidInvoices: paidCount,
      autoRenew: !fresh.cancel_at_period_end,
      ok,
    });
  }
  return { renewed, failed, details };
}

async function cancelAll(subs) {
  for (const { sub } of subs) {
    try { await stripe.subscriptions.cancel(sub.id, { invoice_now: false, prorate: false }); }
    catch (e) { /* may already be canceled */ }
  }
}

async function cleanupClock(clockId) {
  try { await stripe.testHelpers.testClocks.del(clockId); } catch (e) { /* ignore */ }
}

function pickRandomPlan() {
  return PLANS[Math.floor(Math.random() * PLANS.length)];
}

async function runPhase(label, planSelector, advanceSeconds) {
  console.log(`\n========== PHASE: ${label} ==========`);
  const chunks = chunkAgents();
  // Create one clock+customer per chunk in parallel
  const setups = await Promise.all(chunks.map((_, i) => createClockedCustomer(`${label}-c${i + 1}`)));
  console.log(`  ${chunks.length} clock+customer pairs created`);

  // Subscribe each chunk
  let allSubs = [];
  for (let i = 0; i < chunks.length; i++) {
    const subs = await subscribeChunk(setups[i].customer.id, chunks[i], planSelector);
    allSubs.push(...subs.map((s) => ({ ...s, clockId: setups[i].clock.id })));
  }
  console.log(`  ✓ Created ${allSubs.length} subscriptions`);

  // Advance all clocks in parallel
  console.log(`  Advancing ${setups.length} clocks by ${advanceSeconds}s (${(advanceSeconds / 86400).toFixed(1)} days)...`);
  await Promise.all(setups.map((s) => advanceClock(s.clock.id, advanceSeconds)));
  await sleep(3000);

  console.log(`  Verifying auto-renew...`);
  const { renewed, failed, details } = await verifyAutoRenew(allSubs);
  console.log(`  Renewed: ${renewed}/${allSubs.length}  Failed: ${failed}`);
  if (failed > 0) {
    for (const d of details.filter((x) => !x.ok)) {
      console.log(`    ✗ ${d.agentId}/${d.plan} status=${d.status} paid=${d.paidInvoices} autoRenew=${d.autoRenew}`);
    }
  }

  console.log(`  Canceling all ${allSubs.length}...`);
  await cancelAll(allSubs);

  // Clean up clocks (also cancels any remaining subs on them)
  await Promise.all(setups.map((s) => cleanupClock(s.clock.id)));
  console.log(`  ✓ Phase complete`);
  return { label, total: allSubs.length, renewed, failed, details };
}

async function main() {
  console.log('=== Full Subscription Cycle Test (Stripe TEST mode) ===');
  console.log(`Key: ${process.env.STRIPE_SECRET_KEY.slice(0, 16)}...`);
  console.log(`Agents: ${AGENTS.length}  Plans: ${PLANS.join(', ')}`);

  const summary = [];
  summary.push(await runPhase('1-daily',   'daily',   ADVANCE_SECONDS.daily));
  summary.push(await runPhase('2-weekly',  'weekly',  ADVANCE_SECONDS.weekly));
  summary.push(await runPhase('3-monthly', 'monthly', ADVANCE_SECONDS.monthly));
  summary.push(await runPhase('4-yearly',  'yearly',  ADVANCE_SECONDS.yearly));

  // Phase 5: random per-agent plan. Advance by max interval to cover all.
  const randomMap = {};
  AGENTS.forEach((a) => { randomMap[a] = pickRandomPlan(); });
  console.log('\nPhase 5 random plan assignment:');
  for (const a of AGENTS) console.log(`  ${a.padEnd(22)} -> ${randomMap[a]}`);
  summary.push(await runPhase('5-random', (a) => randomMap[a], ADVANCE_SECONDS.yearly));

  // Phase 6: daily again
  summary.push(await runPhase('6-daily-again', 'daily', ADVANCE_SECONDS.daily));

  console.log('\n\n=========== FINAL SUMMARY ===========');
  let totalPass = 0; let totalFail = 0;
  for (const r of summary) {
    console.log(`  ${r.label.padEnd(16)} ${r.renewed}/${r.total} auto-renewed  (failures: ${r.failed})`);
    totalPass += r.renewed; totalFail += r.failed;
  }
  console.log(`  ----------------------------------`);
  console.log(`  TOTAL passed renewals: ${totalPass}`);
  console.log(`  TOTAL failed:          ${totalFail}`);
  process.exit(totalFail > 0 ? 1 : 0);
}

main().catch((e) => { console.error('FATAL:', e); process.exit(1); });
