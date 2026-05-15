#!/usr/bin/env node
/**
 * GENCRAFT PRO + CANVAS STUDIO — Stripe TEST card subscribe/cancel cycles.
 *
 * Two apps × 3 plans each (no daily plan for these apps):
 *   gencraft-pro:  daily $10 / weekly $15 / monthly $30 / yearly $300
 *   canvas-build:  daily $10 / weekly $20 / monthly $50 / yearly $500
 *
 * Per app:
 *   for plan in [weekly, monthly, yearly]:
 *       1. PaymentIntent (tok_visa = 4242 4242 4242 4242) — succeeds in test mode
 *       2. Create AgentSubscription row tied to PaymentIntent id
 *       3. Refund + flip status='cancelled'
 *   Final: pick one plan, charge, leave active.
 *
 * Reuses the SAME test user / Stripe customer created by the previous
 * universal-chat run when REUSE_USER_EMAIL / REUSE_CUSTOMER env vars are set,
 * so the dashboard shows all subscriptions under one login.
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
dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config({ path: path.join(__dirname, '.env') });

const SK = process.env.STRIPE_SECRET_KEY;
if (!SK?.startsWith('sk_test_')) {
  console.error('FATAL: need sk_test_ STRIPE_SECRET_KEY');
  process.exit(1);
}
const stripe = new Stripe(SK);
const prisma = new PrismaClient();

const PRICES = JSON.parse(fs.readFileSync(path.join(__dirname, '.stripe-test-prices.json'), 'utf8'));

const APPS = [
  { agentId: 'gencraft-pro', label: 'GenCraft Pro',  plans: ['daily', 'weekly', 'monthly', 'yearly'] },
  { agentId: 'canvas-build', label: 'Canvas Build',  plans: ['daily', 'weekly', 'monthly', 'yearly'] },
];

const REUSE_EMAIL    = process.env.REUSE_USER_EMAIL || null;
const REUSE_CUSTOMER = process.env.REUSE_CUSTOMER   || null;

function expiryFor(plan, start = new Date()) {
  const d = new Date(start);
  if (plan === 'weekly')  d.setDate(d.getDate() + 7);
  if (plan === 'monthly') d.setMonth(d.getMonth() + 1);
  if (plan === 'yearly')  d.setFullYear(d.getFullYear() + 1);
  return d;
}

async function getOrCreateUser() {
  if (REUSE_EMAIL) {
    const u = await prisma.user.findUnique({
      where: { email: REUSE_EMAIL.toLowerCase() },
      select: { id: true, email: true, name: true },
    });
    if (u) return { user: u, password: '(reused — see prior run)' };
    console.log(`  ⚠ REUSE_USER_EMAIL=${REUSE_EMAIL} not found, creating new`);
  }
  const stamp = Date.now().toString(36);
  const email = `test+apps-${stamp}@onelastai.co`;
  const password = `Test-${crypto.randomBytes(6).toString('hex')}!A1`;
  const hashed = await bcrypt.hash(password, 12);
  const u = await prisma.user.create({
    data: {
      email, password: hashed, name: `Apps Tester ${stamp}`,
      authMethod: 'password', emailVerified: new Date(), isActive: true,
    },
    select: { id: true, email: true, name: true },
  });
  return { user: u, password };
}

async function seedAgents() {
  for (const { agentId, label } of APPS) {
    await prisma.agent.upsert({
      where: { agentId },
      update: {},
      create: {
        agentId,
        name: label,
        systemPrompt: `You are ${label}.`,
        welcomeMessage: `Welcome to ${label}.`,
        status: 'active',
      },
    });
  }
}

async function provisionPaymentMethod(customerId) {
  const pm = await stripe.paymentMethods.create({ type: 'card', card: { token: 'tok_visa' } });
  await stripe.paymentMethods.attach(pm.id, { customer: customerId });
  await stripe.customers.update(customerId, { invoice_settings: { default_payment_method: pm.id } });
  return pm;
}

async function getOrCreateCustomer(email, name) {
  if (REUSE_CUSTOMER) {
    try {
      const c = await stripe.customers.retrieve(REUSE_CUSTOMER);
      if (!c.deleted) return c;
    } catch (_) {}
    console.log(`  ⚠ REUSE_CUSTOMER=${REUSE_CUSTOMER} not found, creating new`);
  }
  return stripe.customers.create({ email, name, description: 'GenCraft + Canvas Studio test' });
}

async function chargeAndSubscribe(userId, agentId, plan, customerId, pmId) {
  const info = PRICES[agentId]?.[plan];
  if (!info) throw new Error(`no price for ${agentId}/${plan}`);

  const pi = await stripe.paymentIntents.create({
    amount: info.amount,
    currency: 'usd',
    customer: customerId,
    payment_method: pmId,
    confirm: true,
    off_session: true,
    description: `${agentId} / ${plan}`,
    metadata: { userId, agentId, plan, test: 'gencraft-canvas-studio' },
  });
  if (pi.status !== 'succeeded') throw new Error(`PI ${pi.id} status=${pi.status}`);

  const start = new Date();
  const sub = await prisma.agentSubscription.create({
    data: {
      userId, agentId, plan,
      price: info.amount / 100,
      startDate: start,
      expiryDate: expiryFor(plan, start),
      status: 'active',
      stripeSubscriptionId: pi.id,
    },
  });
  return { pi, sub };
}

async function refundAndCancel(userId, agentId) {
  const sub = await prisma.agentSubscription.findFirst({
    where: { userId, agentId, status: 'active' },
    orderBy: { createdAt: 'desc' },
  });
  if (!sub) throw new Error(`no active sub for ${agentId}`);
  let refund = null;
  if (sub.stripeSubscriptionId?.startsWith('pi_')) {
    refund = await stripe.refunds.create({ payment_intent: sub.stripeSubscriptionId });
  }
  await prisma.agentSubscription.update({ where: { id: sub.id }, data: { status: 'cancelled' } });
  return { refund };
}

async function main() {
  console.log('\n╔══════════════════════════════════════════════════════════╗');
  console.log('║  GenCraft Pro + Canvas Studio — Stripe TEST card cycle   ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log(`Stripe: TEST (${SK.slice(0, 12)}…)`);
  console.log(`Apps:   ${APPS.map(a => a.agentId).join(', ')}`);
  console.log(`Plans:  weekly, monthly, yearly\n`);

  console.log('▶ Step 1: get/create test user');
  const { user, password } = await getOrCreateUser();
  console.log(`  ✓ ${user.email}  id=${user.id}`);

  console.log('▶ Step 2: seed Agent rows');
  await seedAgents();
  console.log(`  ✓ ${APPS.map(a => a.agentId).join(', ')}`);

  console.log('▶ Step 3: get/create Stripe customer + new tok_visa PM');
  const customer = await getOrCreateCustomer(user.email, user.name);
  const pm = await provisionPaymentMethod(customer.id);
  console.log(`  ✓ customer=${customer.id}  pm=${pm.id}  (card 4242)`);

  const summary = { paid: 0, refunded: 0, fails: [] };
  let allOk = true;

  for (const app of APPS) {
    console.log(`\n▶ APP = ${app.label}  (${app.agentId})`);
    for (const plan of app.plans) {
      try {
        const { pi } = await chargeAndSubscribe(user.id, app.agentId, plan, customer.id, pm.id);
        summary.paid++;
        console.log(`  ✓ pay    ${plan.padEnd(8)} $${(pi.amount/100).toFixed(2).padStart(7)}  ${pi.id}`);
      } catch (err) {
        allOk = false; summary.fails.push({ app: app.agentId, plan, op: 'pay', err: err.message });
        console.log(`  ✗ pay    ${plan} → ${err.message}`);
        continue;
      }
      try {
        const { refund } = await refundAndCancel(user.id, app.agentId);
        summary.refunded++;
        console.log(`  ✓ refund ${plan.padEnd(8)} ${refund?.id}  ${refund?.status}`);
      } catch (err) {
        allOk = false; summary.fails.push({ app: app.agentId, plan, op: 'refund', err: err.message });
        console.log(`  ✗ refund ${plan} → ${err.message}`);
      }
    }

    // Final: pick one plan and leave active
    const finalPlan = app.plans[Math.floor(Math.random() * app.plans.length)];
    try {
      const { pi } = await chargeAndSubscribe(user.id, app.agentId, finalPlan, customer.id, pm.id);
      summary.paid++;
      console.log(`  ★ FINAL  ${finalPlan.padEnd(8)} $${(pi.amount/100).toFixed(2).padStart(7)}  ${pi.id}  (left active)`);
    } catch (err) {
      allOk = false; summary.fails.push({ app: app.agentId, plan: finalPlan, op: 'final-pay', err: err.message });
      console.log(`  ✗ FINAL  ${finalPlan} → ${err.message}`);
    }
  }

  const finalActive = await prisma.agentSubscription.findMany({
    where: { userId: user.id, status: 'active' },
    orderBy: { agentId: 'asc' },
  });

  console.log('\n' + '═'.repeat(64));
  console.log('  TOTALS');
  console.log('═'.repeat(64));
  console.log(`  Stripe charges: ${summary.paid}   (expected ${APPS.length * (3 + 1)} = ${APPS.length * 4})`);
  console.log(`  Refunds:        ${summary.refunded} (expected ${APPS.length * 3})`);
  console.log(`  Failures:       ${summary.fails.length}`);
  for (const f of summary.fails) console.log(`    - ${f.op} ${f.app}/${f.plan}: ${f.err}`);

  console.log('\n' + '═'.repeat(64));
  console.log('  TEST CREDENTIALS');
  console.log('═'.repeat(64));
  console.log(`  Email:    ${user.email}`);
  console.log(`  Password: ${password}`);
  console.log(`  User ID:  ${user.id}`);
  console.log(`  Stripe customer: ${customer.id}`);
  console.log('═'.repeat(64));

  console.log(`\n  ALL active subscriptions for this user (${finalActive.length}):`);
  for (const s of finalActive) {
    const exp = s.expiryDate ? new Date(s.expiryDate).toISOString().slice(0, 10) : '?';
    console.log(`    • ${s.agentId.padEnd(22)} ${s.plan.padEnd(8)} $${s.price.toFixed(2).padStart(7)}  exp ${exp}`);
  }
  console.log(`\n  Status: ${allOk ? '✅ ALL CHECKS PASSED' : '⚠ some checks failed'}\n`);
  process.exit(allOk ? 0 : 1);
}

main().catch(err => { console.error('\nFATAL:', err.message); console.error(err); process.exit(2); });
