#!/usr/bin/env node
/**
 * Setup Stripe Test-Mode Sandbox
 *
 * Idempotently creates all products + prices in Stripe TEST mode for:
 *   - 18 standard per-agent plans (daily/weekly/monthly/yearly = $5/$7/$30/$300)
 *   - GenCraft Pro (daily/weekly/monthly/yearly = $10/$15/$30/$300)
 *   - Canvas Build (daily/weekly/monthly/yearly = $10/$20/$50/$500)
 *
 * All prices are ONE-TIME (no recurring) per the platform model.
 *
 * Reads STRIPE_SECRET_KEY from backend/.env (must be sk_test_...).
 * Writes results to backend/scripts/.stripe-test-prices.json and prints
 * an env block that's patched into the three sub-backend .env files by
 * the companion script `patch-sub-backend-envs.sh`.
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
if (!sk) {
  console.error('STRIPE_SECRET_KEY missing in backend/.env');
  process.exit(1);
}
if (!sk.startsWith('sk_test_')) {
  console.error(`Refusing to run: STRIPE_SECRET_KEY does not start with sk_test_ (got ${sk.slice(0, 10)}...)`);
  process.exit(1);
}

const stripe = new Stripe(sk);

const AGENTS = {
  'julie-girlfriend': 'AI Girlfriend',
  'emma-emotional': 'Emma Emotional',
  einstein: 'Einstein AI',
  'tech-wizard': 'Tech Wizard',
  'mrs-boss': 'Mrs Boss',
  'comedy-king': 'Comedy King',
  'chess-player': 'Chess Player',
  'fitness-guru': 'Fitness Guru',
  'travel-buddy': 'Travel Buddy',
  'drama-queen': 'Drama Queen',
  'chef-biew': 'Chef Biew',
  'professor-astrology': 'Professor Astrology',
  'nid-gaming': 'Nid Gaming',
  'ben-sega': 'Ben Sega',
  'bishop-burger': 'Bishop Burger',
  'knight-logic': 'Knight Logic',
  'lazy-pawn': 'Lazy Pawn',
  'rook-jokey': 'Rook Jokey',
};

const STANDARD_PRICING = {
  daily: 500, // $5.00
  weekly: 700, // $7.00
  monthly: 3000, // $30.00
  yearly: 30000, // $300.00
};

const SPECIAL = {
  'gencraft-pro': {
    name: 'GenCraft Pro',
    prices: { daily: 1000, weekly: 1500, monthly: 3000, yearly: 30000 },
  },
  'canvas-build': {
    name: 'Canvas Build',
    prices: { daily: 1000, weekly: 2000, monthly: 5000, yearly: 50000 },
  },
};

const OUT_PATH = path.join(__dirname, '.stripe-test-prices.json');

async function findProductByMeta(agentId, planType) {
  // Look up by metadata.agentId + metadata.planType so re-runs are idempotent.
  const list = await stripe.products.search({
    query: `metadata['agentId']:'${agentId}' AND metadata['planType']:'${planType}' AND active:'true'`,
    limit: 1,
  });
  return list.data[0] || null;
}

async function findActivePrice(productId, unitAmount) {
  const prices = await stripe.prices.list({ product: productId, active: true, limit: 100 });
  return prices.data.find((p) => p.unit_amount === unitAmount && p.currency === 'usd' && p.recurring === null) || null;
}

async function ensureProductAndPrice(agentId, planType, displayName, unitAmount) {
  let product = await findProductByMeta(agentId, planType);
  if (!product) {
    product = await stripe.products.create({
      name: `${displayName} - ${planType.charAt(0).toUpperCase() + planType.slice(1)} Access [TEST]`,
      description: `${planType} access to ${displayName} (test mode)`,
      metadata: { agentId, planType, source: 'sandbox-setup' },
    });
    console.log(`  + product ${product.id} (${agentId}/${planType})`);
  } else {
    console.log(`  = product ${product.id} (${agentId}/${planType}) [reused]`);
  }
  let price = await findActivePrice(product.id, unitAmount);
  if (!price) {
    price = await stripe.prices.create({
      product: product.id,
      unit_amount: unitAmount,
      currency: 'usd',
      metadata: { agentId, planType },
    });
    console.log(`    + price ${price.id} = $${unitAmount / 100}`);
  } else {
    console.log(`    = price ${price.id} = $${unitAmount / 100} [reused]`);
  }
  return { productId: product.id, priceId: price.id, amount: unitAmount };
}

async function main() {
  const account = await stripe.accounts.retrieve();
  console.log(`Stripe account: ${account.id} (key prefix ${sk.slice(0, 12)}...)`);

  const results = {};

  console.log('\n=== Standard agents (18) ===');
  for (const [agentId, displayName] of Object.entries(AGENTS)) {
    console.log(`\n[${agentId}]`);
    results[agentId] = {};
    for (const [plan, amount] of Object.entries(STANDARD_PRICING)) {
      const r = await ensureProductAndPrice(agentId, plan, displayName, amount);
      results[agentId][plan] = r;
    }
  }

  console.log('\n=== Special products ===');
  for (const [productId, cfg] of Object.entries(SPECIAL)) {
    console.log(`\n[${productId}]`);
    results[productId] = {};
    for (const [plan, amount] of Object.entries(cfg.prices)) {
      const r = await ensureProductAndPrice(productId, plan, cfg.name, amount);
      results[productId][plan] = r;
    }
  }

  fs.writeFileSync(OUT_PATH, JSON.stringify(results, null, 2));
  console.log(`\nWrote ${OUT_PATH}`);

  // Emit env block
  const envLines = ['# ===== STRIPE TEST-MODE PRICES (auto-generated by setup-stripe-sandbox.js) ====='];
  for (const [productId, plans] of Object.entries(results)) {
    const envKey = productId.toUpperCase(); // keep hyphens to match existing keys
    envLines.push(`# ${productId}`);
    for (const [plan, info] of Object.entries(plans)) {
      envLines.push(`STRIPE_PRICE_${envKey}_${plan.toUpperCase()}=${info.priceId}`);
    }
    envLines.push('');
  }
  const ENV_OUT = path.join(__dirname, '.stripe-test-prices.env');
  fs.writeFileSync(ENV_OUT, envLines.join('\n'));
  console.log(`Wrote ${ENV_OUT}`);

  console.log('\nDone. Next: run `bash backend/scripts/patch-sub-backend-envs.sh`');
}

main().catch((err) => {
  console.error('FAILED:', err.message);
  if (err.raw) console.error(err.raw);
  process.exit(1);
});
