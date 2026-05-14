#!/usr/bin/env node
// Cleanup: refund any prior Maula PIs, wipe maula credit/billing state for the test user.
require('dotenv').config({ path: '../.env' });
const Stripe = require('stripe');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const EMAIL = process.env.REUSE_USER_EMAIL;
const APP_ID = 'maula-editor';

(async () => {
    const [user] = await prisma.$queryRawUnsafe('SELECT id FROM "User" WHERE email=$1 LIMIT 1', EMAIL);
    if (!user) throw new Error('user not found');
    console.log('User:', user.id);

    const rows = await prisma.$queryRawUnsafe(
        'SELECT stripe_payment_id FROM billing_history WHERE user_id=$1', user.id
    );
    console.log('billing_history rows:', rows.length);

    for (const r of rows) {
        if (!r.stripe_payment_id) continue;
        try {
            const ref = await stripe.refunds.create({ payment_intent: r.stripe_payment_id });
            console.log('  refunded', r.stripe_payment_id, ref.status);
        } catch (e) {
            console.log('  refund skip', r.stripe_payment_id, e.message);
        }
    }

    // Wipe credit + billing state for this user (maula app only)
    const uc = await prisma.userCredits.findUnique({
        where: { userId_appId: { userId: user.id, appId: APP_ID } },
    });
    if (uc) {
        await prisma.creditTransaction.deleteMany({ where: { userCreditsId: uc.id } });
        await prisma.userCredits.delete({ where: { id: uc.id } });
        console.log('Deleted user_credits + transactions');
    }
    await prisma.billingHistory.deleteMany({ where: { userId: user.id } });
    console.log('Deleted billing_history rows');

    await prisma.$disconnect();
})().catch(async e => { console.error(e); await prisma.$disconnect(); process.exit(1); });
