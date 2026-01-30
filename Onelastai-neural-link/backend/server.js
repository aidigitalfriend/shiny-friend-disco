/**
 * NEURAL LINK BACKEND SERVER
 * Standalone Express API for the Neural Link AI Platform
 * 
 * Features:
 * - Cross-domain auth from One Last AI
 * - Credits-based billing system
 * - Multi-provider AI chat (Anthropic, OpenAI, Gemini, Mistral, xAI, Groq, Cerebras)
 * - Usage tracking & analytics
 * - Stripe integration for credit purchases
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import 'dotenv/config';

import { PrismaClient } from '@prisma/client';

// Initialize Prisma
const prisma = new PrismaClient();

// Initialize Express
const app = express();
const PORT = process.env.NEURAL_LINK_PORT || 3200;

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
}));

// CORS - Allow requests from main app and frontend
const allowedOrigins = [
  'https://onelastai.co',
  'https://www.onelastai.co',
  'https://maula.onelastai.co',
  process.env.FRONTEND_URL || 'http://localhost:3100',
  'http://localhost:3000',
  'http://localhost:5173', // Vite dev
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.some(allowed => origin.includes(allowed.replace('https://', '').replace('http://', '')))) {
      callback(null, true);
    } else {
      console.log(`[CORS] Blocked origin: ${origin}`);
      callback(null, false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ============================================================================
// ROUTES
// ============================================================================

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'neural-link-backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// API Status
app.get('/api/status', async (req, res) => {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;
    
    res.json({
      success: true,
      status: 'operational',
      database: 'connected',
      providers: {
        anthropic: !!process.env.ANTHROPIC_API_KEY,
        openai: !!process.env.OPENAI_API_KEY,
        gemini: !!process.env.GEMINI_API_KEY,
        mistral: !!process.env.MISTRAL_API_KEY,
        xai: !!process.env.XAI_API_KEY,
        groq: !!process.env.GROQ_API_KEY,
        cerebras: !!process.env.CEREBRAS_API_KEY,
      },
      stripe: !!process.env.STRIPE_SECRET_KEY,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: 'degraded',
      error: error.message,
    });
  }
});

// ============================================================================
// AUTH ROUTES - Cross-domain authentication
// ============================================================================

import * as jose from 'jose';

const SUBDOMAIN_SECRET = process.env.SUBDOMAIN_TOKEN_SECRET || process.env.JWT_SECRET || 'neural-link-secret';

// Verify handoff token from main app
app.post('/api/auth/verify-handoff', async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ success: false, error: 'Token required' });
    }

    // Verify the JWT
    const secret = new TextEncoder().encode(SUBDOMAIN_SECRET);
    const { payload } = await jose.jwtVerify(token, secret, {
      issuer: 'onelastai.co',
      audience: 'maula.onelastai.co',
    });

    // Check if user exists in Neural Link database
    let user = await prisma.user.findUnique({
      where: { onelastaiUserId: payload.userId },
      include: { credits: true },
    });

    // Create user if first time
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: payload.email,
          name: payload.name || null,
          onelastaiUserId: payload.userId,
          isVerified: true,
          credits: {
            create: {
              balance: 5.0, // Start with 5 free credits
              freeCreditsMax: 5.0,
            },
          },
        },
        include: { credits: true },
      });
      console.log(`[Auth] Created new Neural Link user: ${user.email}`);
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Create session token for Neural Link
    const sessionToken = await new jose.SignJWT({
      userId: user.id,
      email: user.email,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('7d')
      .sign(secret);

    // Set cookie
    res.cookie('neural_link_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        credits: user.credits?.balance || 0,
      },
    });

  } catch (error) {
    console.error('[Auth] Handoff verification failed:', error);
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

// Get current user
app.get('/api/auth/me', async (req, res) => {
  try {
    const sessionToken = req.cookies?.neural_link_session;
    
    if (!sessionToken) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    const secret = new TextEncoder().encode(SUBDOMAIN_SECRET);
    const { payload } = await jose.jwtVerify(sessionToken, secret);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { credits: true },
    });

    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        credits: user.credits?.balance || 0,
        lifetimeSpent: user.credits?.lifetimeSpent || 0,
      },
    });

  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid session' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('neural_link_session');
  res.json({ success: true });
});

// ============================================================================
// CREDITS ROUTES
// ============================================================================

// Auth middleware
const requireAuth = async (req, res, next) => {
  try {
    const sessionToken = req.cookies?.neural_link_session;
    
    if (!sessionToken) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    const secret = new TextEncoder().encode(SUBDOMAIN_SECRET);
    const { payload } = await jose.jwtVerify(sessionToken, secret);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { credits: true },
    });

    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid session' });
  }
};

// Get credit balance
app.get('/api/credits/balance', requireAuth, async (req, res) => {
  try {
    res.json({
      success: true,
      credits: {
        balance: req.user.credits?.balance || 0,
        lifetimeEarned: req.user.credits?.lifetimeEarned || 0,
        lifetimeSpent: req.user.credits?.lifetimeSpent || 0,
        freeCreditsUsed: req.user.credits?.freeCreditsUsed || 0,
        freeCreditsMax: req.user.credits?.freeCreditsMax || 5,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get balance' });
  }
});

// Get credit transaction history
app.get('/api/credits/history', requireAuth, async (req, res) => {
  try {
    const transactions = await prisma.creditTransaction.findMany({
      where: { userCreditsId: req.user.credits?.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ success: true, transactions });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get history' });
  }
});

// Get credit packages (for purchase)
app.get('/api/credits/packages', async (req, res) => {
  try {
    const packages = await prisma.creditPackage.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    res.json({ success: true, packages });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get packages' });
  }
});

// ============================================================================
// USAGE ROUTES
// ============================================================================

// Get usage statistics
app.get('/api/usage/stats', requireAuth, async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [totalUsage, providerBreakdown, dailyUsage] = await Promise.all([
      // Total usage this month
      prisma.usageLog.aggregate({
        where: {
          userId: req.user.id,
          createdAt: { gte: thirtyDaysAgo },
        },
        _sum: {
          totalTokens: true,
          creditsCost: true,
        },
        _count: true,
      }),

      // Usage by provider
      prisma.usageLog.groupBy({
        by: ['provider'],
        where: {
          userId: req.user.id,
          createdAt: { gte: thirtyDaysAgo },
        },
        _sum: {
          totalTokens: true,
          creditsCost: true,
        },
        _count: true,
      }),

      // Daily usage for chart
      prisma.$queryRaw`
        SELECT 
          DATE(created_at) as date,
          SUM(total_tokens) as tokens,
          SUM(credits_cost) as credits,
          COUNT(*) as requests
        FROM usage_logs
        WHERE user_id = ${req.user.id}
          AND created_at >= ${thirtyDaysAgo}
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
      `,
    ]);

    res.json({
      success: true,
      stats: {
        total: {
          tokens: totalUsage._sum.totalTokens || 0,
          credits: totalUsage._sum.creditsCost || 0,
          requests: totalUsage._count || 0,
        },
        byProvider: providerBreakdown,
        daily: dailyUsage,
      },
    });
  } catch (error) {
    console.error('[Usage] Stats error:', error);
    res.status(500).json({ success: false, error: 'Failed to get stats' });
  }
});

// ============================================================================
// BILLING ROUTES (Stripe)
// ============================================================================

import Stripe from 'stripe';

const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

// Create checkout session for credit purchase
app.post('/api/billing/checkout', requireAuth, async (req, res) => {
  if (!stripe) {
    return res.status(500).json({ success: false, error: 'Stripe not configured' });
  }

  try {
    const { packageId } = req.body;

    const creditPackage = await prisma.creditPackage.findUnique({
      where: { id: packageId },
    });

    if (!creditPackage || !creditPackage.stripePriceId) {
      return res.status(400).json({ success: false, error: 'Invalid package' });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: req.user.email,
      line_items: [{
        price: creditPackage.stripePriceId,
        quantity: 1,
      }],
      success_url: `${process.env.NEURAL_LINK_FRONTEND_URL || 'https://maula.onelastai.co'}/billing?success=true`,
      cancel_url: `${process.env.NEURAL_LINK_FRONTEND_URL || 'https://maula.onelastai.co'}/billing?canceled=true`,
      metadata: {
        userId: req.user.id,
        packageId: creditPackage.id,
        credits: creditPackage.credits.toString(),
      },
    });

    res.json({ success: true, url: session.url });
  } catch (error) {
    console.error('[Billing] Checkout error:', error);
    res.status(500).json({ success: false, error: 'Failed to create checkout' });
  }
});

// Stripe webhook
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe) {
    return res.status(500).json({ success: false, error: 'Stripe not configured' });
  }

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.NEURAL_LINK_STRIPE_WEBHOOK_SECRET;

  try {
    const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const { userId, packageId, credits } = session.metadata;

      // Add credits to user
      await prisma.$transaction(async (tx) => {
        const userCredits = await tx.userCredits.update({
          where: { userId },
          data: {
            balance: { increment: parseFloat(credits) },
            lifetimeEarned: { increment: parseFloat(credits) },
          },
        });

        // Record transaction
        await tx.creditTransaction.create({
          data: {
            userCreditsId: userCredits.id,
            type: 'PURCHASE',
            amount: parseFloat(credits),
            balanceAfter: userCredits.balance,
            description: `Purchased ${credits} credits`,
            referenceId: session.payment_intent,
            referenceType: 'stripe',
          },
        });

        // Record billing history
        await tx.billingHistory.create({
          data: {
            userId,
            stripePaymentId: session.payment_intent,
            stripeCustomerId: session.customer,
            amount: session.amount_total / 100,
            creditsAdded: parseFloat(credits),
            status: 'SUCCEEDED',
          },
        });
      });

      console.log(`[Billing] Added ${credits} credits to user ${userId}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('[Billing] Webhook error:', error);
    res.status(400).json({ error: 'Webhook failed' });
  }
});

// Get billing history
app.get('/api/billing/history', requireAuth, async (req, res) => {
  try {
    const history = await prisma.billingHistory.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get history' });
  }
});

// ============================================================================
// CHAT ROUTES (placeholder - will be expanded)
// ============================================================================

// Import and mount chat routes
import chatRoutes from './routes/chat.js';
app.use('/api/chat', chatRoutes);

// ============================================================================
// ERROR HANDLING
// ============================================================================

app.use((err, req, res, next) => {
  console.error('[Error]', err);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message,
  });
});

// ============================================================================
// START SERVER
// ============================================================================

app.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('   🧠 NEURAL LINK BACKEND');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`   🚀 Server running on port ${PORT}`);
  console.log(`   📊 Health: http://localhost:${PORT}/health`);
  console.log(`   🔗 API: http://localhost:${PORT}/api`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
});

export default app;
