#!/usr/bin/env node

/**
 * Create Yearly ($150) Stripe Products & Prices for All 18 AI Agents
 * 
 * Usage:
 *   node backend/scripts/create-yearly-stripe-products.js
 * 
 * This script:
 * 1. Creates a yearly product + $150 one-time price for each agent
 * 2. Outputs the env vars to paste into backend/.env
 * 3. Also updates the GenCraft Pro yearly price to $150 if needed
 * 
 * Prerequisites:
 *   - STRIPE_SECRET_KEY must be set in backend/.env
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const Stripe = require('stripe');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

const AGENTS = [
  { id: 'julie-girlfriend', name: 'Julie Girlfriend', envKey: 'JULIE-GIRLFRIEND' },
  { id: 'emma-emotional', name: 'Emma Emotional', envKey: 'EMMA-EMOTIONAL' },
  { id: 'einstein', name: 'Einstein AI', envKey: 'EINSTEIN' },
  { id: 'tech-wizard', name: 'Tech Wizard', envKey: 'TECH-WIZARD' },
  { id: 'mrs-boss', name: 'Mrs Boss', envKey: 'MRS-BOSS' },
  { id: 'comedy-king', name: 'Comedy King', envKey: 'COMEDY-KING' },
  { id: 'chess-player', name: 'Chess Player', envKey: 'CHESS-PLAYER' },
  { id: 'fitness-guru', name: 'Fitness Guru', envKey: 'FITNESS-GURU' },
  { id: 'travel-buddy', name: 'Travel Buddy', envKey: 'TRAVEL-BUDDY' },
  { id: 'drama-queen', name: 'Drama Queen', envKey: 'DRAMA-QUEEN' },
  { id: 'chef-biew', name: 'Chef Biew', envKey: 'CHEF-BIEW' },
  { id: 'professor-astrology', name: 'Professor Astrology', envKey: 'PROFESSOR-ASTROLOGY' },
  { id: 'nid-gaming', name: 'Nid Gaming', envKey: 'NID-GAMING' },
  { id: 'ben-sega', name: 'Ben Sega', envKey: 'BEN-SEGA' },
  { id: 'bishop-burger', name: 'Bishop Burger', envKey: 'BISHOP-BURGER' },
  { id: 'knight-logic', name: 'Knight Logic', envKey: 'KNIGHT-LOGIC' },
  { id: 'lazy-pawn', name: 'Lazy Pawn', envKey: 'LAZY-PAWN' },
  { id: 'rook-jokey', name: 'Rook Jokey', envKey: 'ROOK-JOKEY' },
];

const YEARLY_PRICE_CENTS = 15000; // $150.00

async function createYearlyProducts() {
  console.log('🚀 Creating Yearly ($150) Stripe Products for 18 AI Agents\n');
  console.log('='.repeat(60));

  const envLines = [];

  for (const agent of AGENTS) {
    try {
      // Check if yearly product already exists
      const existingProductId = process.env[`STRIPE_PRODUCT_${agent.envKey}_YEARLY`];
      const existingPriceId = process.env[`STRIPE_PRICE_${agent.envKey}_YEARLY`];

      if (existingProductId && existingPriceId) {
        console.log(`✅ ${agent.name}: Already configured (skipping)`);
        envLines.push(`STRIPE_PRODUCT_${agent.envKey}_YEARLY=${existingProductId}`);
        envLines.push(`STRIPE_PRICE_${agent.envKey}_YEARLY=${existingPriceId}`);
        continue;
      }

      // Create product
      const product = await stripe.products.create({
        name: `${agent.name} - Yearly Access`,
        description: `365-day access to ${agent.name} AI Agent on One Last AI. Includes unlimited Studio chat, Canvas generation, and API access.`,
        metadata: {
          agentId: agent.id,
          plan: 'yearly',
          duration: '365 days',
        },
      });

      // Create one-time price at $150
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: YEARLY_PRICE_CENTS,
        currency: 'usd',
        metadata: {
          agentId: agent.id,
          plan: 'yearly',
        },
      });

      console.log(`✅ ${agent.name}: ${product.id} / ${price.id}`);
      envLines.push(`STRIPE_PRODUCT_${agent.envKey}_YEARLY=${product.id}`);
      envLines.push(`STRIPE_PRICE_${agent.envKey}_YEARLY=${price.id}`);

      // Small delay to avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 200));
    } catch (error) {
      console.error(`❌ ${agent.name}: ${error.message}`);
      envLines.push(`# FAILED: STRIPE_PRODUCT_${agent.envKey}_YEARLY=`);
      envLines.push(`# FAILED: STRIPE_PRICE_${agent.envKey}_YEARLY=`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n📋 Copy these into backend/.env:\n');
  console.log(envLines.join('\n'));
  console.log('\n✅ Done! Update your .env file with the values above.');
}

createYearlyProducts().catch(console.error);
