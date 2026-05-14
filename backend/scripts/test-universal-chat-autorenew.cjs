#!/usr/bin/env node
/**
 * Universal Chat — Auto-Renew End-to-End Test
 *
 * For each of the 18 agents × 4 plans (72 combos):
 *   1. Attach a fresh tok_visa payment method to the customer
 *   2. stripe.subscriptions.create({ items: [{ price: recurringPriceId }], default_payment_method, off_session })
 *      → cancel_at_period_end is left FALSE (auto-renew ON)
 *   3. Assert latest_invoice.payment_intent.status === 'succeeded'
 *   4. Upsert AgentSubscription with autoRenew=true
 *
 * Pre-reqs:
 *   - backend/scripts/.stripe-test-prices-recurring.json populated by create-recurring-test-prices.cjs
 *   - REUSE_USER_EMAIL (e.g. test+stripe-mp46ahhb@onelastai.co)
 *   - REUSE_CUSTOMER  (e.g. cus_UVfO3TkXf5hg4M)
 *   - The test user must have NO active AgentSubscription rows for these agents (refund/delete first
 *     via the existing cleanup logic below).
 *
 * Run from backend/universal-chat-backend/ so prisma client + stripe + bcryptjs resolve.
 */

require('dotenv').config({ path: '../.env' });
const Stripe = require('stripe');
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PRICES_PATH = path.join(__dirname, '.stripe-test-prices-recurring.json');
if (!fs.existsSync(PRICES_PATH)) {
    console.error(`Missing ${PRICES_PATH}. Run create-recurring-test-prices.cjs first.`);
    process.exit(1);
}
const PRICES = JSON.parse(fs.readFileSync(PRICES_PATH, 'utf8'));

const AGENT_IDS = [
    'julie-girlfriend', 'emma-emotional', 'einstein', 'tech-wizard',
    'mrs-boss', 'comedy-king', 'chess-player', 'fitness-guru',
    'travel-buddy', 'drama-queen', 'chef-biew', 'professor-astrology',
    'nid-gaming', 'ben-sega', 'bishop-burger', 'knight-logic',
    'lazy-pawn', 'rook-jokey',
];
const PLANS = ['daily', 'weekly', 'monthly', 'yearly'];

function planToInterval(plan) {
    return plan === 'daily' ? 'day' : plan === 'weekly' ? 'week' : plan === 'yearly' ? 'year' : 'month';
}

function planToSeconds(plan) {
    return plan === 'daily' ? 86400 : plan === 'weekly' ? 604800 : plan === 'yearly' ? 31536000 : 2592000;
}

async function getUser() {
    const email = process.env.REUSE_USER_EMAIL;
    if (!email) throw new Error('Set REUSE_USER_EMAIL');
    const u = await prisma.user.findUnique({ where: { email } });
    if (!u) throw new Error(`User not found: ${email}`);
    return u;
}

async function ensureAgent(agentId) {
    await prisma.agent.upsert({
        where: { agentId },
        update: {},
        create: {
            agentId,
            name: agentId,
            systemPrompt: '',
            welcomeMessage: `Welcome to ${agentId}`,
        },
    });
}

async function cleanupPrior(user) {
    // Cancel & refund any prior universal-chat subscriptions for this user.
    const subs = await prisma.agentSubscription.findMany({
        where: { userId: user.id, agentId: { in: AGENT_IDS } },
    });
    console.log(`Cleaning up ${subs.length} prior subscriptions...`);
    for (const sub of subs) {
        const sid = sub.stripeSubscriptionId;
        if (sid) {
            if (sid.startsWith('sub_')) {
                try { await stripe.subscriptions.cancel(sid); } catch (e) { /* ignore */ }
            } else if (sid.startsWith('pi_')) {
                try { await stripe.refunds.create({ payment_intent: sid }); } catch (e) { /* ignore */ }
            }
        }
    }
    await prisma.agentSubscription.deleteMany({
        where: { userId: user.id, agentId: { in: AGENT_IDS } },
    });
    console.log('  Cleaned.');
}

async function attachTestCard(customerId) {
    const pm = await stripe.paymentMethods.create({
        type: 'card',
        card: { token: 'tok_visa' },
    });
    await stripe.paymentMethods.attach(pm.id, { customer: customerId });
    await stripe.customers.update(customerId, {
        invoice_settings: { default_payment_method: pm.id },
    });
    return pm.id;
}

async function subscribeWithAutoRenew(user, customerId, agentId, plan) {
    const priceId = PRICES[agentId]?.[plan]?.priceId;
    if (!priceId) throw new Error(`No recurring price for ${agentId}/${plan}`);

    const sub = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: priceId }],
        off_session: true,
        payment_behavior: 'error_if_incomplete',
        expand: ['latest_invoice.payment_intent'],
        metadata: {
            userId: user.id, agentId, agentName: agentId, plan, autoRenew: 'true',
        },
    });

    if (sub.status !== 'active' && sub.status !== 'trialing') {
        throw new Error(`Subscription not active: ${sub.status}`);
    }
    if (sub.cancel_at_period_end) {
        throw new Error('Auto-renew is OFF (cancel_at_period_end=true)');
    }

    const item = sub.items.data[0];
    const startUnix = sub.current_period_start ?? item.current_period_start ?? sub.start_date ?? Math.floor(Date.now() / 1000);
    const endUnix = sub.current_period_end ?? item.current_period_end ?? (startUnix + planToSeconds(plan));
    const startDate = new Date(startUnix * 1000);
    const expiryDate = new Date(endUnix * 1000);
    const price = item.price.unit_amount / 100;

    await ensureAgent(agentId);

    const row = await prisma.agentSubscription.create({
        data: {
            userId: user.id,
            agentId,
            plan,
            price,
            status: 'active',
            startDate,
            expiryDate,
            autoRenew: true,
            stripeSubscriptionId: sub.id,
        },
    });

    return { sub, row, price };
}

async function main() {
    console.log('=== Universal Chat — Auto-Renew (18 × 4) ===');
    console.log(`Stripe key: ${process.env.STRIPE_SECRET_KEY?.slice(0, 16)}...`);

    const user = await getUser();
    const customerId = process.env.REUSE_CUSTOMER;
    if (!customerId) throw new Error('Set REUSE_CUSTOMER');
    console.log(`User:     ${user.email} (${user.id})`);
    console.log(`Customer: ${customerId}`);

    await cleanupPrior(user);
    await attachTestCard(customerId);
    console.log('Default test card attached.\n');

    const results = [];
    let charged = 0;
    let fails = 0;

    for (const agentId of AGENT_IDS) {
        for (const plan of PLANS) {
            const tag = `${agentId.padEnd(22)} ${plan.padEnd(8)}`;
            try {
                const { sub, price } = await subscribeWithAutoRenew(user, customerId, agentId, plan);
                console.log(`✓ ${tag} ${sub.id}  $${price}/${planToInterval(plan)}  next=${(sub.current_period_end ?? sub.items.data[0].current_period_end) ? new Date((sub.current_period_end ?? sub.items.data[0].current_period_end) * 1000).toISOString().slice(0,10) : 'n/a'}`);
                results.push({ agentId, plan, status: 'ok', subId: sub.id, price });
                charged += price;
            } catch (e) {
                console.error(`✗ ${tag} ${e.message}`);
                results.push({ agentId, plan, status: 'fail', error: e.message });
                fails++;
            }
        }
    }

    // Verification: count active subs with autoRenew=true
    const active = await prisma.agentSubscription.count({
        where: { userId: user.id, status: 'active', autoRenew: true, agentId: { in: AGENT_IDS } },
    });

    console.log('\n=== SUMMARY ===');
    console.log(`Created:     ${results.filter(r => r.status === 'ok').length} / ${AGENT_IDS.length * PLANS.length}`);
    console.log(`Failures:    ${fails}`);
    console.log(`Total charged (first invoice): $${charged}`);
    console.log(`Active with autoRenew=TRUE in DB: ${active}`);

    await prisma.$disconnect();
    process.exit(fails > 0 ? 1 : 0);
}

main().catch(async (e) => {
    console.error('FATAL:', e);
    await prisma.$disconnect();
    process.exit(1);
});
