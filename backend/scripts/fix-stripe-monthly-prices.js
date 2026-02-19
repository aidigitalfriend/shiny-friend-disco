#!/usr/bin/env node

/**
 * Fix Stripe Monthly Prices - Audit and Update $19 → $15
 * 
 * This script:
 * 1. Fetches all price objects referenced in the .env file
 * 2. Checks if any monthly prices are set to $19 (1900 cents)
 * 3. Creates new $15 (1500 cents) prices on the same product
 * 4. Archives the old $19 prices
 * 5. Outputs updated env var lines to paste into .env files
 * 
 * Usage: node backend/scripts/fix-stripe-monthly-prices.js
 * Add --dry-run to audit without making changes
 */

import Stripe from 'stripe';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from backend/.env
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const DRY_RUN = process.argv.includes('--dry-run');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

console.log('🔍 Stripe Monthly Price Audit & Fix');
console.log(`🔑 Stripe key: ${process.env.STRIPE_SECRET_KEY?.substring(0, 15)}...`);
console.log(`📋 Mode: ${DRY_RUN ? 'DRY RUN (no changes)' : 'LIVE (will create/archive prices)'}\n`);

// All monthly price env vars from .env
const MONTHLY_PRICE_VARS = {};

// Collect all STRIPE_PRICE_*_MONTHLY env vars
for (const [key, value] of Object.entries(process.env)) {
  if (key.startsWith('STRIPE_PRICE_') && key.endsWith('_MONTHLY') && value) {
    MONTHLY_PRICE_VARS[key] = value;
  }
}

// Also check daily and weekly for completeness
const ALL_PRICE_VARS = {};
for (const [key, value] of Object.entries(process.env)) {
  if (key.startsWith('STRIPE_PRICE_') && value && value.startsWith('price_')) {
    ALL_PRICE_VARS[key] = value;
  }
}

async function auditAndFixPrices() {
  console.log(`📦 Found ${Object.keys(MONTHLY_PRICE_VARS).length} monthly price env vars\n`);
  console.log('--- MONTHLY PRICE AUDIT ---\n');

  const pricesToFix = [];
  const correctPrices = [];
  const errors = [];

  for (const [envVar, priceId] of Object.entries(MONTHLY_PRICE_VARS)) {
    try {
      const price = await stripe.prices.retrieve(priceId);
      const amountDollars = (price.unit_amount / 100).toFixed(2);
      const productId = typeof price.product === 'string' ? price.product : price.product.id;
      
      if (price.unit_amount === 1900) {
        console.log(`❌ ${envVar} = ${priceId}`);
        console.log(`   Amount: $${amountDollars} (should be $15.00)`);
        console.log(`   Product: ${productId}`);
        console.log(`   Status: ${price.active ? 'active' : 'archived'}\n`);
        pricesToFix.push({ envVar, priceId, price, productId });
      } else if (price.unit_amount === 1500) {
        console.log(`✅ ${envVar} = ${priceId} — $${amountDollars} ✓`);
        correctPrices.push({ envVar, priceId });
      } else {
        console.log(`⚠️  ${envVar} = ${priceId} — $${amountDollars} (unexpected amount)`);
      }
    } catch (err) {
      console.log(`🚫 ${envVar} = ${priceId} — ERROR: ${err.message}`);
      errors.push({ envVar, priceId, error: err.message });
    }
  }

  console.log(`\n--- AUDIT SUMMARY ---`);
  console.log(`✅ Correct ($15): ${correctPrices.length}`);
  console.log(`❌ Wrong ($19): ${pricesToFix.length}`);
  console.log(`🚫 Errors: ${errors.length}`);

  if (pricesToFix.length === 0) {
    console.log('\n🎉 All monthly prices are already $15. No fixes needed!');
    
    // Still do a full audit of ALL prices
    console.log('\n--- FULL PRICE AUDIT (all plans) ---\n');
    for (const [envVar, priceId] of Object.entries(ALL_PRICE_VARS)) {
      try {
        const price = await stripe.prices.retrieve(priceId);
        const amountDollars = (price.unit_amount / 100).toFixed(2);
        const status = price.active ? '✅' : '📦';
        console.log(`${status} ${envVar} = $${amountDollars}`);
      } catch (err) {
        console.log(`🚫 ${envVar} — ${err.message}`);
      }
    }
    return;
  }

  if (DRY_RUN) {
    console.log('\n🔒 DRY RUN — No changes made. Remove --dry-run to fix prices.');
    return;
  }

  // Fix prices
  console.log(`\n--- FIXING ${pricesToFix.length} PRICES ---\n`);
  const updatedEnvLines = [];

  for (const { envVar, priceId, price, productId } of pricesToFix) {
    try {
      // Create a new price at $15 on the same product
      const newPrice = await stripe.prices.create({
        product: productId,
        unit_amount: 1500, // $15.00
        currency: price.currency || 'usd',
        metadata: {
          plan: 'monthly',
          previous_price_id: priceId,
          fixed_from: '$19_to_$15',
          fixed_at: new Date().toISOString(),
        },
      });

      console.log(`✅ Created new $15 price: ${newPrice.id}`);
      console.log(`   Product: ${productId}`);
      console.log(`   Old price: ${priceId} ($19)`);

      // Archive the old price
      await stripe.prices.update(priceId, { active: false });
      console.log(`📦 Archived old price: ${priceId}\n`);

      updatedEnvLines.push(`${envVar}=${newPrice.id}`);
    } catch (err) {
      console.log(`🚫 Failed to fix ${envVar}: ${err.message}\n`);
    }
  }

  if (updatedEnvLines.length > 0) {
    console.log('\n--- UPDATED ENV VARS ---');
    console.log('Copy these to backend/.env and frontend/.env.local:\n');
    for (const line of updatedEnvLines) {
      console.log(line);
    }
    console.log('\n⚠️  Remember to also update production .env files on the server!');
  }
}

auditAndFixPrices().catch(console.error);
