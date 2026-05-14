#!/usr/bin/env node
/**
 * Create recurring Stripe TEST prices for the 18 universal-chat agents × 4 plans.
 * Uses the same product IDs as the existing one-time prices when possible.
 * Writes results to backend/scripts/.stripe-test-prices-recurring.json
 * And appends env vars in STRIPE_PRICE_<AGENT_UPPER>_<PLAN_UPPER>= format.
 *
 * Run: node backend/scripts/create-recurring-test-prices.js
 */

require('dotenv').config({ path: '../.env' });
const Stripe = require('stripe');
const fs = require('fs');
const path = require('path');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const AGENT_IDS = [
    'julie-girlfriend', 'emma-emotional', 'einstein', 'tech-wizard',
    'mrs-boss', 'comedy-king', 'chess-player', 'fitness-guru',
    'travel-buddy', 'drama-queen', 'chef-biew', 'professor-astrology',
    'nid-gaming', 'ben-sega', 'bishop-burger', 'knight-logic',
    'lazy-pawn', 'rook-jokey',
];
const PLANS = [
    { key: 'daily',   interval: 'day',   amount: 500 },    // $5 / day
    { key: 'weekly',  interval: 'week',  amount: 700 },    // $7 / week
    { key: 'monthly', interval: 'month', amount: 3000 },   // $30 / month
    { key: 'yearly',  interval: 'year',  amount: 30000 },  // $300 / year
];

const OUT_JSON = path.join(__dirname, '.stripe-test-prices-recurring.json');
const OUT_ENV  = path.join(__dirname, '.stripe-test-prices-recurring.env');

(async () => {
    let existing = {};
    try { existing = JSON.parse(fs.readFileSync(path.join(__dirname, '.stripe-test-prices.json'), 'utf8')); } catch {}

    const result = {};
    const envLines = ['# Auto-generated: recurring TEST prices for universal-chat agents'];

    for (const agentId of AGENT_IDS) {
        result[agentId] = {};
        for (const plan of PLANS) {
            // Reuse the product from the existing one-time price, or create new
            let productId = existing[agentId]?.[plan.key]?.productId;
            if (!productId) {
                const prod = await stripe.products.create({
                    name: `${agentId} — ${plan.key}`,
                    metadata: { agentId, plan: plan.key, type: 'universal-chat-recurring' },
                });
                productId = prod.id;
                console.log(`  + created product ${productId} for ${agentId}/${plan.key}`);
            }

            const price = await stripe.prices.create({
                product: productId,
                currency: 'usd',
                unit_amount: plan.amount,
                recurring: { interval: plan.interval },
                metadata: { agentId, plan: plan.key, recurring: 'true' },
            });

            result[agentId][plan.key] = {
                productId,
                priceId: price.id,
                amount: plan.amount,
                interval: plan.interval,
            };
            console.log(`✓ ${agentId.padEnd(22)} ${plan.key.padEnd(8)} ${price.id}  ($${plan.amount / 100}/${plan.interval})`);

            const envKey = `STRIPE_PRICE_${agentId.toUpperCase()}_${plan.key.toUpperCase()}`;
            envLines.push(`${envKey}=${price.id}`);
        }
    }

    fs.writeFileSync(OUT_JSON, JSON.stringify(result, null, 2));
    fs.writeFileSync(OUT_ENV, envLines.join('\n') + '\n');
    console.log(`\nWrote ${OUT_JSON}`);
    console.log(`Wrote ${OUT_ENV} (${envLines.length - 1} env vars)`);
})().catch(e => { console.error(e); process.exit(1); });
