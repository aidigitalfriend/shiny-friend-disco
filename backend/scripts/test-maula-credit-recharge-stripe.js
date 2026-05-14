#!/usr/bin/env node
/**
 * Maula Editor — Credit Recharge via Stripe Test Card
 *
 * For each credit package (starter → enterprise):
 *   1. Charge tok_visa (4242 4242 4242 4242) via Stripe PaymentIntent
 *   2. Mirror the production webhook handler:
 *        - upsert user_credits (increment balance + lifetimeEarned)
 *        - create billing_history row (SUCCEEDED)
 *        - create credit_transactions row (PURCHASE)
 *
 * Run from backend/maula-editor-backend/ so its node_modules + prisma client resolve.
 * Reuse the shared test user via REUSE_USER_EMAIL + REUSE_CUSTOMER env vars.
 */

require('dotenv').config({ path: '../.env' });
const Stripe = require('stripe');
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const APP_ID = 'maula-editor';

// Mirrors VALID_TIERS in backend/maula-editor-backend/server.js
const PACKAGES = [
    { id: 'starter',    credits: 50,   price: 5 },
    { id: 'basic',      credits: 250,  price: 25 },
    { id: 'pro',        credits: 1000, price: 100 },
    { id: 'business',   credits: 2500, price: 250 },
    { id: 'enterprise', credits: 5000, price: 500 },
];

function cuid() {
    // Prisma-style cuid-ish id (good enough for test rows)
    return 'c' + crypto.randomBytes(12).toString('hex');
}

async function getOrCreateTestUser() {
    const reuseEmail = process.env.REUSE_USER_EMAIL;
    if (!reuseEmail) throw new Error('Set REUSE_USER_EMAIL to an existing test user.');
    // Use raw SQL: maula schema maps User->"users" but shared DB has "User" (Pascal)
    const rows = await prisma.$queryRawUnsafe(
        'SELECT id, email, name FROM "User" WHERE email = $1 LIMIT 1',
        reuseEmail
    );
    if (!rows || rows.length === 0) throw new Error(`User not found: ${reuseEmail}`);
    const u = rows[0];
    console.log(`Reusing user ${u.id} (${u.email})`);
    return u;
}

async function getOrCreateCustomer(user) {
    if (process.env.REUSE_CUSTOMER) {
        console.log(`Reusing Stripe customer ${process.env.REUSE_CUSTOMER}`);
        return process.env.REUSE_CUSTOMER;
    }
    const c = await stripe.customers.create({ email: user.email, name: user.name || user.email });
    console.log(`Created Stripe customer ${c.id}`);
    return c.id;
}

async function chargeAndCredit(user, customerId, pkg) {
    console.log(`\n--- Purchasing ${pkg.id}: ${pkg.credits} credits for $${pkg.price} ---`);

    // 1) Attach a fresh test card payment method to the customer
    const pm = await stripe.paymentMethods.create({
        type: 'card',
        card: { token: 'tok_visa' },
    });
    await stripe.paymentMethods.attach(pm.id, { customer: customerId });

    // 2) Charge via PaymentIntent (off_session = bypass 3DS for test card)
    const pi = await stripe.paymentIntents.create({
        amount: pkg.price * 100,
        currency: 'usd',
        customer: customerId,
        payment_method: pm.id,
        confirm: true,
        off_session: true,
        description: `Maula Editor — ${pkg.id} (${pkg.credits} credits)`,
        metadata: {
            userId: user.id,
            appId: APP_ID,
            credits: String(pkg.credits),
            packageId: pkg.id,
        },
    });

    if (pi.status !== 'succeeded') {
        throw new Error(`PaymentIntent not succeeded: ${pi.status}`);
    }
    console.log(`  Stripe PI ${pi.id} succeeded ($${pkg.price})`);

    // 3) Replicate the webhook handler's DB writes
    const credits = pkg.credits;

    const userCredits = await prisma.userCredits.upsert({
        where: { userId_appId: { userId: user.id, appId: APP_ID } },
        update: {
            balance: { increment: credits },
            lifetimeEarned: { increment: credits },
        },
        create: {
            userId: user.id,
            appId: APP_ID,
            balance: credits,
            lifetimeEarned: credits,
            freeCreditsMax: 5,
        },
    });

    await prisma.billingHistory.create({
        data: {
            userId: user.id,
            stripePaymentId: pi.id,
            stripeCustomerId: customerId,
            amount: pkg.price,
            currency: 'usd',
            creditsAdded: credits,
            status: 'SUCCEEDED',
            description: `${credits} credits purchased via Stripe (${pkg.id})`,
            metadata: { packageId: pkg.id, appId: APP_ID, paymentIntentId: pi.id },
        },
    });

    await prisma.creditTransaction.create({
        data: {
            userCreditsId: userCredits.id,
            type: 'PURCHASE',
            amount: credits,
            balanceAfter: userCredits.balance,
            description: `Stripe purchase: ${credits} credits (${pkg.id})`,
            referenceId: pi.id,
            referenceType: 'stripe',
        },
    });

    console.log(`  Credited ${credits}. New balance: ${userCredits.balance}`);
    return { pi, credits, price: pkg.price };
}

async function main() {
    console.log('=== Maula Editor Credit Recharge — Stripe Test Card ===');
    console.log(`Stripe key: ${process.env.STRIPE_SECRET_KEY?.slice(0, 16)}...`);

    const user = await getOrCreateTestUser();
    const customerId = await getOrCreateCustomer(user);

    const results = [];
    let totalCharged = 0;
    let totalCredits = 0;
    let failures = 0;

    for (const pkg of PACKAGES) {
        try {
            const r = await chargeAndCredit(user, customerId, pkg);
            results.push({ pkg: pkg.id, status: 'ok', pi: r.pi.id, price: r.price, credits: r.credits });
            totalCharged += r.price;
            totalCredits += r.credits;
        } catch (err) {
            console.error(`  ✗ ${pkg.id} failed:`, err.message);
            results.push({ pkg: pkg.id, status: 'fail', error: err.message });
            failures++;
        }
    }

    // Final snapshot
    const final = await prisma.userCredits.findUnique({
        where: { userId_appId: { userId: user.id, appId: APP_ID } },
    });
    const history = await prisma.billingHistory.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
    });

    console.log('\n=== SUMMARY ===');
    console.log(`User:           ${user.email} (${user.id})`);
    console.log(`Stripe customer: ${customerId}`);
    console.log(`Packages purchased: ${results.filter(r => r.status === 'ok').length}/${PACKAGES.length}`);
    console.log(`Failures:       ${failures}`);
    console.log(`Total charged:  $${totalCharged}`);
    console.log(`Credits added:  ${totalCredits}`);
    if (final) {
        console.log(`Final balance:  ${final.balance} credits`);
        console.log(`Lifetime earned: ${final.lifetimeEarned}`);
    }
    console.log(`Billing history rows: ${history.length}`);

    console.log('\nResults:');
    for (const r of results) {
        if (r.status === 'ok') {
            console.log(`  ✓ ${r.pkg.padEnd(11)} $${String(r.price).padEnd(4)} +${r.credits} credits   (${r.pi})`);
        } else {
            console.log(`  ✗ ${r.pkg.padEnd(11)} ${r.error}`);
        }
    }

    await prisma.$disconnect();
    process.exit(failures > 0 ? 1 : 0);
}

main().catch(async (e) => {
    console.error('FATAL:', e);
    await prisma.$disconnect();
    process.exit(1);
});
