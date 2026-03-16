export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createCheckoutSession } from '../../../../lib/stripe-client';
import {
  verifyRequest,
  unauthorizedResponse,
} from '../../../../lib/validateAuth';

// Use chat backend for subscription routes (port 3008 in production)
const BACKEND_BASE = process.env.CHAT_BACKEND_URL || process.env.BACKEND_BASE_URL || 'http://127.0.0.1:3005';

export async function POST(request: NextRequest) {
  try {
    // Require authentication
    const authResult = verifyRequest(request);
    if (!authResult.ok) return unauthorizedResponse(authResult.error);

    const body = await request.json();
    const { agentId, agentName, plan, userId, userEmail } = body;

    // Validate required fields
    if (!agentId || !agentName || !plan || !userId || !userEmail) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Missing required fields: agentId, agentName, plan, userId, userEmail',
        },
        { status: 400 }
      );
    }

    // Validate plan type
    if (!['daily', 'weekly', 'monthly', 'yearly'].includes(plan)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid plan. Must be daily, weekly, monthly, or yearly',
        },
        { status: 400 }
      );
    }

    // ✅ CRITICAL: Check if user already has active subscription for this agent
    // For gencraft-pro/canvas-studio (same product, two agentIds), check both so we
    // don't charge the user twice if they already purchased under the alternate agentId.
    const ALIAS_PAIRS: Record<string, string> = {
      'gencraft-pro': 'canvas-studio',
      'canvas-studio': 'gencraft-pro',
    };
    const agentIdAlias = ALIAS_PAIRS[agentId];

    const checkSubscription = async (id: string) => {
      const res = await fetch(
        `${BACKEND_BASE}/api/agent/subscriptions/check/${userId}/${id}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            cookie: request.headers.get('cookie') || '',
          },
          cache: 'no-store',
        }
      );
      if (!res.ok) return null;
      return res.json();
    };

    const checkData = await checkSubscription(agentId);
    const aliasCheckData = agentIdAlias ? await checkSubscription(agentIdAlias) : null;

    const primaryActive = checkData && (checkData.hasAccess || checkData.hasActiveSubscription);
    const aliasActive = aliasCheckData && (aliasCheckData.hasAccess || aliasCheckData.hasActiveSubscription);
    const activeSub = primaryActive ? checkData.subscription : aliasActive ? aliasCheckData.subscription : null;

    if (activeSub) {
      return NextResponse.json(
        {
          success: false,
          error: `You already have an active ${activeSub.plan} subscription for ${agentName}`,
          alreadySubscribed: true,
          existingSubscription: {
            plan: activeSub.plan,
            expiryDate: activeSub.expiryDate,
            daysRemaining: activeSub.daysRemaining,
          },
        },
        { status: 400 }
      );
    }

    // Build success and cancel URLs
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://onelastai.co';

    let successUrl: string;
    let cancelUrl: string;

    if (agentId === 'gencraft-pro') {
      // GenCraft Pro redirects to pricing success page
      successUrl = `${baseUrl}/subscription-success?session_id={CHECKOUT_SESSION_ID}&agent=${encodeURIComponent(agentName)}&slug=${agentId}`;
      cancelUrl = `${baseUrl}/overview/pricing?cancelled=true`;
    } else if (agentId === 'canvas') {
      // Canvas redirects to canvas pricing page on cancel
      successUrl = `${baseUrl}/subscription-success?session_id={CHECKOUT_SESSION_ID}&agent=${encodeURIComponent(agentName)}&slug=${agentId}`;
      cancelUrl = `${baseUrl}/overview/canvas-pricing?cancelled=true`;
    } else {
      // Standard agent subscription redirects
      successUrl = `${baseUrl}/subscription-success?session_id={CHECKOUT_SESSION_ID}&agent=${encodeURIComponent(agentName)}&slug=${agentId}`;
      cancelUrl = `${baseUrl}/subscribe?agent=${encodeURIComponent(agentName)}&slug=${agentId}&plan=${plan}&cancelled=true`;
    }

    // Create Stripe checkout session
    console.log('[Stripe Checkout] Creating session:', { agentId, agentName, plan, userId, userEmail });
    const session = await createCheckoutSession({
      agentId,
      agentName,
      plan,
      userId,
      userEmail,
      successUrl,
      cancelUrl,
    });

    return NextResponse.json({
      success: true,
      url: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    console.error('Checkout session creation error:', error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to create checkout session',
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}
