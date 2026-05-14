#!/usr/bin/env node
/**
 * UNIVERSAL CHAT — 18 AGENTS × 4 PLANS, paid with Stripe TEST card (tok_visa)
 *
 * For each (agent, plan):
 *   1. Create a Stripe PaymentIntent using the test-mode price.amount
 *   2. Confirm with the customer's tok_visa-backed PaymentMethod (succeeds)
 *   3. Insert AgentSubscription row with stripeSubscriptionId = payment_intent.id
 *
 * Cancel = refund the PaymentIntent + flip subscription row to status='cancelled'.
 *
 * Cycle: daily → cancel-all → weekly → cancel-all → monthly → cancel-all →
 *        yearly → cancel-all → random-plan-per-agent (left active)
 *
 * Runs on EC2 (so 127.0.0.1 services + .env are local).
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import Stripe from 'stripe';
import { PrismaClient } from '@prisma/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Backend .env lives 2 levels up if script is at backend/universal-chat-backend/test*.js
dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config({ path: path.join(__dirname, '.env') });

const SK = process.env.STRIPE_SECRET_KEY;
if (!SK?.startsWith('sk_test_')) {
  console.error('FATAL: need sk_test_ STRIPE_SECRET_KEY (test mode)');
  process.exit(1);
}
const stripe = new Stripe(SK);
const prisma = new PrismaClient();

// Load test-mode prices for all 18 agents
const PRICES_FILE = path.join(__dirname, '.stripe-test-prices.json');
if (!fs.existsSync(PRICES_FILE)) {
  console.error(`FATAL: missing ${PRICES_FILE}`);
  process.exit(1);
}
const PRICES = JSON.parse(fs.readFileSync(PRICES_FILE, 'utf8'));

// The 18 universal-chat agents (exclude canvas-app's gencraft-pro / canvas-build)
const AGENTS = [
  'julie-girlfriend', 'emma-emotional', 'einstein', 'tech-wizard',
  'mrs-boss', 'comedy-king', 'chess-player', 'fitness-guru',
  'travel-buddy', 'drama-queen', 'chef-biew', 'professor-astrology',
  'nid-gaming', 'ben-sega', 'bishop-burger', 'knight-logic',
  'lazy-pawn', 'rook-jokey',
];
const PLANS  = ['daily', 'weekly', 'monthly', 'yearly'];

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ─────────────────────────────────────────────
// 1. Test user
// ─────────────────────────────────────────────
async function createTestUser() {
  const stamp = Date.now().toString(36);
  const email = `test+stripe-${stamp}@onelastai.co`;
  const password = `Test-${crypto.randomBytes(6).toString('hex')}!A1`;
  const name = `Stripe Tester ${stamp}`;
  const hashed = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashed,
      name,
      authMethod: 'password',
      emailVerified: new Date(),
      isActive: true,
    },
    select: { id: true, email: true, name: true },
  });
  return { user, password };
}

// ─────────────────────────────────────────────
// 2. Ensure Agent rows (FK target)
// ─────────────────────────────────────────────
async function seedAgents() {
  for (const agentId of AGENTS) {
    await prisma.agent.upsert({
      where: { agentId },
      update: {},
      create: {
        agentId,
        name: agentId.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' '),
        systemPrompt: `You are ${agentId}, a helpful AI agent.`,
        welcomeMessage: `Hi! I'm ${agentId}.`,
        status: 'active',
      },
    });
  }
}

// ─────────────────────────────────────────────
// 3. Stripe customer + test payment method (tok_visa)
// ─────────────────────────────────────────────
async function provisionCustomer(email, name) {
  const customer = await stripe.customers.create({ email, name, description: 'Universal-chat 18×4 test' });
  const pm = await stripe.paymentMethods.create({
    type: 'card',
    card: { token: 'tok_visa' },     // 4242 4242 4242 4242
  });
  await stripe.paymentMethods.attach(pm.id, { customer: customer.id });
  await stripe.customers.update(customer.id, {
    invoice_settings: { default_payment_method: pm.id },
  });
  return { customer, pm };
}

// ─────────────────────────────────────────────
// 4. Charge with test card → succeed → create DB row
// ─────────────────────────────────────────────
function expiryFor(plan, start = new Date()) {
  const d = new Date(start);
  if (plan === 'daily')   d.setDate(d.getDate() + 1);
  if (plan === 'weekly')  d.setDate(d.getDate() + 7);
  if (plan === 'monthly') d.setMonth(d.getMonth() + 1);
  if (plan === 'yearly')  d.setFullYear(d.getFullYear() + 1);
  return d;
}

async function subscribeWithCard(userId, agentId, plan, customerId, pmId) {
  const priceInfo = PRICES[agentId]?.[plan];
  if (!priceInfo) throw new Error(`no price for ${agentId}/${plan}`);

  // Create + confirm PaymentIntent with the test card — succeeds in test mode
  const pi = await stripe.paymentIntents.create({
    amount: priceInfo.amount,        // already cents
    currency: 'usd',
    customer: customerId,
    payment_method: pmId,
    confirm: true,
    off_session: true,
    description: `${agentId} / ${plan}`,
    metadata: { userId, agentId, plan, test: 'universal-chat-18x4' },
  });

  if (pi.status !== 'succeeded') {
    throw new Error(`PaymentIntent ${pi.id} status=${pi.status}`);
  }

  // Create the AgentSubscription row (this mirrors what the Stripe webhook
  // handler would do after checkout.session.completed)
  const startDate = new Date();
  const sub = await prisma.agentSubscription.create({
    data: {
      userId,
      agentId,
      plan,
      price: priceInfo.amount / 100,
      startDate,
      expiryDate: expiryFor(plan, startDate),
      status: 'active',
      stripeSubscriptionId: pi.id,
    },
  });
  return { paymentIntent: pi, subscription: sub };
}

// ─────────────────────────────────────────────
// 5. Refund + flip subscription to cancelled
// ─────────────────────────────────────────────
async function cancelWithRefund(userId, agentId) {
  const sub = await prisma.agentSubscription.findFirst({
    where: { userId, agentId, status: 'active' },
    orderBy: { createdAt: 'desc' },
  });
  if (!sub) throw new Error(`no active sub for ${agentId}`);

  let refund = null;
  if (sub.stripeSubscriptionId?.startsWith('pi_')) {
    refund = await stripe.refunds.create({ payment_intent: sub.stripeSubscriptionId });
  }
  await prisma.agentSubscription.update({
    where: { id: sub.id },
    data: { status: 'cancelled' },
  });
  return { refund, subId: sub.id };
}

// ─────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────
async function main() {
  console.log('\n╔══════════════════════════════════════════════════════════╗');
  console.log('║  UNIVERSAL CHAT 18×4 — Stripe TEST card subscribe cycle  ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log(`Stripe mode: TEST  (key prefix ${SK.slice(0, 12)}…)`);
  console.log(`Agents:      ${AGENTS.length}`);
  console.log(`Plans:       ${PLANS.join(', ')}\n`);

  console.log('▶ Step 1: create test user');
  const { user, password } = await createTestUser();
  console.log(`  ✓ ${user.email}  id=${user.id}`);

  console.log('▶ Step 2: ensure Agent rows');
  await seedAgents();
  console.log(`  ✓ ${AGENTS.length} agents`);

  console.log('▶ Step 3: provision Stripe customer + tok_visa PM');
  const { customer, pm } = await provisionCustomer(user.email, user.name);
  console.log(`  ✓ customer=${customer.id}  pm=${pm.id}  (card 4242)`);

  let allOk = true;
  const summary = { paid: 0, refunded: 0, fails: [] };

  // Cycle each plan
  for (const plan of PLANS) {
    console.log(`\n▶ PLAN = ${plan.toUpperCase()}  (charging all 18 agents with test card)`);
    for (const agentId of AGENTS) {
      try {
        const { paymentIntent } = await subscribeWithCard(user.id, agentId, plan, customer.id, pm.id);
        summary.paid++;
        console.log(`  ✓ pay  ${agentId.padEnd(22)} ${plan.padEnd(8)} $${(paymentIntent.amount/100).toFixed(2)}  ${paymentIntent.id}`);
      } catch (err) {
        allOk = false;
        summary.fails.push({ agentId, plan, op: 'pay', err: err.message });
        console.log(`  ✗ pay  ${agentId} ${plan} → ${err.message}`);
      }
    }

    const active = await prisma.agentSubscription.count({ where: { userId: user.id, status: 'active' } });
    console.log(`  → ${active}/${AGENTS.length} active in DB`);

    console.log(`  refunding & cancelling all 18 …`);
    for (const agentId of AGENTS) {
      try {
        const { refund } = await cancelWithRefund(user.id, agentId);
        summary.refunded++;
        console.log(`  ✓ refund ${agentId.padEnd(22)} ${refund?.id || '(no-pi)'}  ${refund?.status || ''}`);
      } catch (err) {
        allOk = false;
        summary.fails.push({ agentId, plan, op: 'refund', err: err.message });
        console.log(`  ✗ refund ${agentId} → ${err.message}`);
      }
    }
    const stillActive = await prisma.agentSubscription.count({ where: { userId: user.id, status: 'active' } });
    console.log(`  → ${stillActive} active after refund  (expected 0)`);
    if (stillActive) allOk = false;
  }

  // Final: random plan per agent, leave active
  console.log(`\n▶ FINAL: random plan per agent (left active for dashboard verify)`);
  for (const agentId of AGENTS) {
    const plan = PLANS[Math.floor(Math.random() * PLANS.length)];
    try {
      const { paymentIntent } = await subscribeWithCard(user.id, agentId, plan, customer.id, pm.id);
      summary.paid++;
      console.log(`  ✓ ${agentId.padEnd(22)} ${plan.padEnd(8)} $${(paymentIntent.amount/100).toFixed(2)}  ${paymentIntent.id}`);
    } catch (err) {
      allOk = false;
      summary.fails.push({ agentId, plan, op: 'final-pay', err: err.message });
      console.log(`  ✗ ${agentId} ${plan} → ${err.message}`);
    }
  }

  // Final state
  const finalActive = await prisma.agentSubscription.findMany({
    where: { userId: user.id, status: 'active' },
    orderBy: { agentId: 'asc' },
  });

  console.log('\n' + '═'.repeat(64));
  console.log('  TOTALS');
  console.log('═'.repeat(64));
  console.log(`  Stripe charges succeeded: ${summary.paid}   (expected ${AGENTS.length * (PLANS.length + 1)} = ${AGENTS.length * (PLANS.length + 1)})`);
  console.log(`  Stripe refunds succeeded: ${summary.refunded} (expected ${AGENTS.length * PLANS.length})`);
  console.log(`  Failures:                 ${summary.fails.length}`);
  if (summary.fails.length) {
    for (const f of summary.fails.slice(0, 10)) console.log(`     - ${f.op} ${f.agentId}/${f.plan}: ${f.err}`);
  }

  console.log('\n' + '═'.repeat(64));
  console.log('  TEST CREDENTIALS  — sign in to the dashboard with these');
  console.log('═'.repeat(64));
  console.log(`  Email:    ${user.email}`);
  console.log(`  Password: ${password}`);
  console.log(`  User ID:  ${user.id}`);
  console.log(`  Stripe customer: ${customer.id}`);
  console.log('═'.repeat(64));

  console.log(`\n  Active subscriptions (${finalActive.length}/${AGENTS.length}):`);
  for (const s of finalActive) {
    const exp = s.expiryDate ? new Date(s.expiryDate).toISOString().slice(0, 10) : '?';
    console.log(`    • ${s.agentId.padEnd(22)} ${s.plan.padEnd(8)} $${s.price.toFixed(2).padStart(7)}  exp ${exp}  ${s.stripeSubscriptionId}`);
  }
  console.log(`\n  Status: ${allOk && finalActive.length === AGENTS.length ? '✅ ALL CHECKS PASSED' : '⚠ some checks failed'}\n`);
  process.exit(allOk && finalActive.length === AGENTS.length ? 0 : 1);
}

main().catch(err => {
  console.error('\nFATAL:', err.message);
  console.error(err);
  process.exit(2);
});
