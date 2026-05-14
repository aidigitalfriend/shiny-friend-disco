#!/usr/bin/env node
/**
 * Create recurring Stripe TEST prices for GenCraft Pro + Canvas Studio.
 *   gencraft-pro: weekly $7  / monthly $19 / yearly $120
 *   canvas-build: weekly $10 / monthly $30 / yearly $300
 *
 * Writes:
 *   backend/scripts/.stripe-test-prices-recurring-apps.json
 *   backend/scripts/.stripe-test-prices-recurring-apps.env
 *
 * Env vars use the patterns universal-chat-backend/routes/stripe-routes.js looks up:
 *   STRIPE_PRICE_GENCRAFT-PRO_<PLAN>  and  STRIPE_PRICE_GENCRAFT_PRO_<PLAN>
 *   STRIPE_PRICE_CANVAS-BUILD_<PLAN>
 */

require('dotenv').config({ path: '../.env' });
const Stripe = require('stripe');
const fs = require('fs');
const path = require('path');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const APPS = [
    {
        agentId: 'gencraft-pro',
        envKeys: ['GENCRAFT-PRO', 'GENCRAFT_PRO'],
        plans: [
            { key: 'weekly',  interval: 'week',  amount: 700 },
            { key: 'monthly', interval: 'month', amount: 1900 },
            { key: 'yearly',  interval: 'year',  amount: 12000 },
        ],
    },
    {
        agentId: 'canvas-build',
        envKeys: ['CANVAS-BUILD'],
        plans: [
            { key: 'weekly',  interval: 'week',  amount: 1000 },
            { key: 'monthly', interval: 'month', amount: 3000 },
            { key: 'yearly',  interval: 'year',  amount: 30000 },
        ],
    },
];

const OUT_JSON = path.join(__dirname, '.stripe-test-prices-recurring-apps.json');
const OUT_ENV  = path.join(__dirname, '.stripe-test-prices-recurring-apps.env');

(async () => {
    const result = {};
    const envLines = ['# Auto-generated: recurring TEST prices for GenCraft Pro + Canvas Studio'];

    for (const app of APPS) {
        result[app.agentId] = {};
        for (const plan of app.plans) {
            const prod = await stripe.products.create({
                name: `${app.agentId} — ${plan.key}`,
                metadata: { agentId: app.agentId, plan: plan.key, type: 'app-recurring' },
            });
            const price = await stripe.prices.create({
                product: prod.id,
                currency: 'usd',
                unit_amount: plan.amount,
                recurring: { interval: plan.interval },
                metadata: { agentId: app.agentId, plan: plan.key, recurring: 'true' },
            });
            result[app.agentId][plan.key] = { productId: prod.id, priceId: price.id, amount: plan.amount, interval: plan.interval };
            console.log(`✓ ${app.agentId.padEnd(14)} ${plan.key.padEnd(8)} ${price.id}  ($${plan.amount / 100}/${plan.interval})`);

            for (const k of app.envKeys) {
                envLines.push(`STRIPE_PRICE_${k}_${plan.key.toUpperCase()}=${price.id}`);
            }
        }
    }

    fs.writeFileSync(OUT_JSON, JSON.stringify(result, null, 2));
    fs.writeFileSync(OUT_ENV, envLines.join('\n') + '\n');
    console.log(`\nWrote ${OUT_JSON}`);
    console.log(`Wrote ${OUT_ENV} (${envLines.length - 1} env vars)`);
})().catch(e => { console.error(e); process.exit(1); });
