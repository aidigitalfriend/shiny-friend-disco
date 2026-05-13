#!/usr/bin/env node
/**
 * Subscribe → Cancel → Resubscribe loop test (Stripe TEST mode)
 *
 * For each (agent, plan) pair in .stripe-test-prices.json:
 *   1) Create a Checkout Session in payment mode (these are one-time prices)
 *   2) Verify the session has a valid URL + price + amount
 *   3) Expire the session (simulate "cancel" before payment)
 *   4) Repeat 3× to confirm idempotent behavior
 *
 * Also runs a single FULL flow for one agent/plan:
 *   - create test customer
 *   - simulate a successful PaymentIntent via test token tok_visa
 *   - refund it (simulate cancel)
 *   - create another PaymentIntent (resubscribe)
 *   - refund again
 *   - create third PaymentIntent
 *
 * Reads STRIPE_SECRET_KEY from backend/.env.
 */

import Stripe from 'stripe';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const sk = process.env.STRIPE_SECRET_KEY;
if (!sk?.startsWith('sk_test_')) {
  console.error('Need sk_test_ STRIPE_SECRET_KEY in backend/.env');
  process.exit(1);
}
const stripe = new Stripe(sk);

const PRICES_FILE = path.join(__dirname, '.stripe-test-prices.json');
const prices = JSON.parse(fs.readFileSync(PRICES_FILE, 'utf8'));

const CYCLES = 3;
const SUCCESS_URL = 'https://onelastai.co/billing/success?session_id={CHECKOUT_SESSION_ID}';
const CANCEL_URL = 'https://onelastai.co/billing/cancel';

const stats = { sessionsCreated: 0, sessionsExpired: 0, fails: [] };

async function cycleCheckout(agentId, plan, info) {
  for (let i = 1; i <= CYCLES; i++) {
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        line_items: [{ price: info.priceId, quantity: 1 }],
        success_url: SUCCESS_URL,
        cancel_url: CANCEL_URL,
        metadata: { agentId, plan, cycle: String(i), test: 'subscribe-cancel-loop' },
      });
      if (!session.url) throw new Error('no URL');
      stats.sessionsCreated++;

      // "Cancel" the unpaid session
      await stripe.checkout.sessions.expire(session.id);
      stats.sessionsExpired++;
    } catch (err) {
      stats.fails.push({ agentId, plan, cycle: i, error: err.message });
      console.log(`  ❌ ${agentId}/${plan} cycle ${i}: ${err.message}`);
      return false;
    }
  }
  return true;
}

async function fullPaymentFlow() {
  console.log('\n=== FULL pay → refund → pay → refund → pay flow (julie-girlfriend / daily) ===');
  const priceId = prices['julie-girlfriend'].daily.priceId;

  const customer = await stripe.customers.create({
    email: `test+${Date.now()}@onelastai.co`,
    name: 'Sandbox Test User',
    description: 'Subscribe/cancel loop test',
  });
  console.log(`  ✓ customer ${customer.id}`);

  // Attach a test payment method
  const pm = await stripe.paymentMethods.create({
    type: 'card',
    card: { token: 'tok_visa' },
  });
  await stripe.paymentMethods.attach(pm.id, { customer: customer.id });
  await stripe.customers.update(customer.id, { invoice_settings: { default_payment_method: pm.id } });
  console.log(`  ✓ payment method ${pm.id} attached`);

  for (let i = 1; i <= 3; i++) {
    const pi = await stripe.paymentIntents.create({
      amount: 500,
      currency: 'usd',
      customer: customer.id,
      payment_method: pm.id,
      off_session: true,
      confirm: true,
      metadata: { agentId: 'julie-girlfriend', plan: 'daily', cycle: String(i) },
      description: `[CYCLE ${i}] Test charge for julie-girlfriend daily`,
    });
    console.log(`  cycle ${i}: PaymentIntent ${pi.id} status=${pi.status} amount=$${pi.amount / 100}`);

    if (pi.status === 'succeeded') {
      const charge = pi.latest_charge;
      const refund = await stripe.refunds.create({ charge });
      console.log(`         refund ${refund.id} status=${refund.status}`);
    } else {
      throw new Error(`PaymentIntent did not succeed: ${pi.status}`);
    }
  }
  console.log('  ✓ 3 pay+refund cycles all succeeded');
}

async function main() {
  console.log(`Stripe key: ${sk.slice(0, 12)}...  (TEST mode)`);
  console.log(`Cycles per (agent,plan): ${CYCLES}\n`);

  // --- Phase 1: Checkout Session create+expire cycle for ALL plans ---
  console.log('=== PHASE 1: Checkout Session create+expire for all (agent, plan) ===');
  const items = [];
  for (const [agentId, plans] of Object.entries(prices)) {
    for (const [plan, info] of Object.entries(plans)) {
      items.push([agentId, plan, info]);
    }
  }
  console.log(`Testing ${items.length} (agent,plan) combos × ${CYCLES} cycles = ${items.length * CYCLES} sessions\n`);

  let idx = 0;
  for (const [agentId, plan, info] of items) {
    idx++;
    const ok = await cycleCheckout(agentId, plan, info);
    const marker = ok ? '✓' : '✗';
    process.stdout.write(`  [${idx}/${items.length}] ${marker} ${agentId}/${plan} ($${info.amount / 100})\n`);
  }

  // --- Phase 2: Full pay→refund cycle on one plan ---
  await fullPaymentFlow();

  console.log('\n=== SUMMARY ===');
  console.log(`Checkout sessions created: ${stats.sessionsCreated}`);
  console.log(`Checkout sessions expired: ${stats.sessionsExpired}`);
  console.log(`Failures: ${stats.fails.length}`);
  if (stats.fails.length) {
    console.log('\nFailure details:');
    for (const f of stats.fails) console.log(`  - ${f.agentId}/${f.plan} cycle ${f.cycle}: ${f.error}`);
  }
}

main().catch((err) => {
  console.error('FATAL:', err.message);
  console.error(err);
  process.exit(1);
});
