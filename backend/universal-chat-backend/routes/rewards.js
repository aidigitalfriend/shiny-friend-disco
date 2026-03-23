import express from 'express';
import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';

const router = express.Router();

// ============================================
// HELPERS
// ============================================

function generateReferralCode() {
  return 'OLA-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

function generateRedemptionCode(rewardId) {
  return `RDM-${rewardId.toUpperCase().slice(0, 8)}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

const LEVELS = [
  { name: 'Bronze', minPoints: 0, maxPoints: 999, bonus: 5 },
  { name: 'Silver', minPoints: 1000, maxPoints: 2499, bonus: 10 },
  { name: 'Gold', minPoints: 2500, maxPoints: 4999, bonus: 15 },
  { name: 'Platinum', minPoints: 5000, maxPoints: 9999, bonus: 25 },
  { name: 'Diamond', minPoints: 10000, maxPoints: Infinity, bonus: 50 },
];

function calculateLevel(totalPoints) {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalPoints >= LEVELS[i].minPoints) {
      return { level: i + 1, levelName: LEVELS[i].name, bonus: LEVELS[i].bonus };
    }
  }
  return { level: 1, levelName: 'Bronze', bonus: 5 };
}

const POINT_VALUES = {
  signup: 100,
  daily_login: 25,
  message_sent: 2,
  tool_usage: 10,
  lab_experiment: 15,
  subscription_daily: 50,
  subscription_weekly: 250,
  subscription_monthly: 800,
  subscription_yearly: 3000,
  referral_signup: 300,
  referral_bonus: 200,
  streak_7: 150,
  streak_30: 500,
  streak_90: 1500,
  all_agents_bonus: 2000,
  perfect_response: 5,
  high_score: 3,
};

const REWARDS_CATALOG = [
  { id: 'discount_10', name: '10% Off Next Month', description: 'Get 10% discount on your next subscription', category: 'discount', cost: 500 },
  { id: 'discount_25', name: '25% Off Next Month', description: 'Get 25% discount on your next subscription', category: 'discount', cost: 1000 },
  { id: 'extra_tokens_1000', name: '1,000 Bonus Tokens', description: 'Add 1,000 extra tokens to your account', category: 'feature', cost: 300 },
  { id: 'extra_tokens_5000', name: '5,000 Bonus Tokens', description: 'Add 5,000 extra tokens to your account', category: 'feature', cost: 1200 },
  { id: 'priority_support', name: 'Priority Support (1 Month)', description: 'Priority response on support tickets for 1 month', category: 'feature', cost: 800 },
  { id: 'early_access', name: 'Early Access Pass', description: 'Early access to new features for 3 months', category: 'exclusive', cost: 1500, minLevel: 3 },
  { id: 'custom_agent', name: 'Custom Agent Training', description: 'One custom agent trained on your needs', category: 'exclusive', cost: 5000, minLevel: 4 },
  { id: 'free_month', name: 'Free Month Subscription', description: 'One month of subscription completely free', category: 'upgrade', cost: 2500, minLevel: 2 },
  { id: 'agent_day', name: '1 Day Agent Access', description: 'Free access to any agent for 1 day', category: 'access', cost: 200 },
  { id: 'agent_week', name: '1 Week Agent Access', description: 'Free access to any agent for 1 week', category: 'access', cost: 1000 },
];

// Helper: ensure UserPoints row exists
async function getOrCreateUserPoints(userId) {
  let up = await prisma.userPoints.findUnique({ where: { userId } });
  if (!up) {
    up = await prisma.userPoints.create({
      data: {
        userId,
        referralCode: generateReferralCode(),
      },
    });
  }
  return up;
}

// Helper: award points and create transaction
async function awardPoints(userId, category, points, description, metadata = {}) {
  const up = await getOrCreateUserPoints(userId);
  const { level, levelName } = calculateLevel(up.totalPoints + points);

  const [updated] = await prisma.$transaction([
    prisma.userPoints.update({
      where: { userId },
      data: {
        totalPoints: { increment: points },
        availablePoints: { increment: points },
        lifetimePoints: { increment: points },
        level,
        levelName,
      },
    }),
    prisma.pointTransaction.create({
      data: {
        userId,
        type: 'earned',
        category,
        points,
        description,
        metadata,
      },
    }),
  ]);

  return updated;
}

// ============================================
// GET /api/rewards/profile/:userId — Get user's points, level, referral code
// ============================================
router.get('/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) return res.status(400).json({ success: false, error: 'User ID required' });

    const up = await getOrCreateUserPoints(userId);
    const { level, levelName, bonus } = calculateLevel(up.totalPoints);
    const nextLevel = LEVELS.find(l => l.minPoints > up.totalPoints);

    // Count referrals
    const referralCount = await prisma.referral.count({
      where: { referrerId: userId, status: 'rewarded' },
    });

    // Count subscriptions
    const subscriptionCount = await prisma.agentSubscription.count({
      where: { userId, status: 'active' },
    });

    // Recent transactions (last 20)
    const recentTransactions = await prisma.pointTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // Count redemptions
    const redemptionCount = await prisma.rewardRedemption.count({
      where: { userId },
    });

    res.json({
      success: true,
      data: {
        userId,
        totalPoints: up.totalPoints,
        availablePoints: up.availablePoints,
        lifetimePoints: up.lifetimePoints,
        level,
        levelName,
        bonusPercent: bonus,
        referralCode: up.referralCode,
        referredBy: up.referredBy,
        nextLevel: nextLevel ? { name: nextLevel.name, pointsNeeded: nextLevel.minPoints - up.totalPoints, minPoints: nextLevel.minPoints } : null,
        progress: nextLevel ? Math.min(((up.totalPoints - (LEVELS[level - 1]?.minPoints || 0)) / (nextLevel.minPoints - (LEVELS[level - 1]?.minPoints || 0))) * 100, 100) : 100,
        stats: { referralCount, subscriptionCount, redemptionCount },
        recentTransactions,
        levels: LEVELS.map(l => ({ ...l, isCurrent: l.name === levelName })),
      },
    });
  } catch (error) {
    console.error('Rewards profile error:', error);
    res.status(500).json({ success: false, error: 'Failed to get rewards profile' });
  }
});

// ============================================
// POST /api/rewards/award — Award points for an action
// ============================================
router.post('/award', async (req, res) => {
  try {
    const { userId, action, metadata } = req.body;
    if (!userId || !action) return res.status(400).json({ success: false, error: 'userId and action required' });

    const pointValue = POINT_VALUES[action];
    if (!pointValue) return res.status(400).json({ success: false, error: `Unknown action: ${action}` });

    // Prevent duplicate daily login awards
    if (action === 'daily_login') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const existing = await prisma.pointTransaction.findFirst({
        where: { userId, category: 'daily_login', createdAt: { gte: today } },
      });
      if (existing) {
        return res.json({ success: true, data: { alreadyAwarded: true, message: 'Daily login already awarded today' } });
      }
    }

    const descriptions = {
      signup: 'Welcome bonus for signing up',
      daily_login: 'Daily login reward',
      message_sent: 'Sent a message to an agent',
      tool_usage: 'Used a platform tool',
      lab_experiment: 'Ran an AI Lab experiment',
      subscription_daily: `Subscribed to agent (daily plan)${metadata?.agentName ? ': ' + metadata.agentName : ''}`,
      subscription_weekly: `Subscribed to agent (weekly plan)${metadata?.agentName ? ': ' + metadata.agentName : ''}`,
      subscription_monthly: `Subscribed to agent (monthly plan)${metadata?.agentName ? ': ' + metadata.agentName : ''}`,
      subscription_yearly: `Subscribed to agent (yearly plan)${metadata?.agentName ? ': ' + metadata.agentName : ''}`,
      referral_signup: 'Referral bonus — friend signed up',
      referral_bonus: 'Referral welcome bonus',
      streak_7: '7-day streak bonus',
      streak_30: '30-day streak bonus',
      streak_90: '90-day streak bonus',
      all_agents_bonus: 'Subscribed to all agents — complete collection bonus!',
      perfect_response: 'Got a perfect response from an agent',
      high_score: 'Got a high-quality response',
    };

    const updated = await awardPoints(userId, action, pointValue, descriptions[action] || `Earned points: ${action}`, metadata || {});

    res.json({
      success: true,
      data: {
        pointsAwarded: pointValue,
        totalPoints: updated.totalPoints,
        availablePoints: updated.availablePoints,
        level: updated.level,
        levelName: updated.levelName,
      },
    });
  } catch (error) {
    console.error('Award points error:', error);
    res.status(500).json({ success: false, error: 'Failed to award points' });
  }
});

// ============================================
// GET /api/rewards/transactions/:userId — Transaction history
// ============================================
router.get('/transactions/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const category = req.query.category;

    const where = { userId };
    if (category) where.category = category;

    const [transactions, total] = await Promise.all([
      prisma.pointTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.pointTransaction.count({ where }),
    ]);

    res.json({
      success: true,
      data: { transactions, total, page, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Transactions error:', error);
    res.status(500).json({ success: false, error: 'Failed to get transactions' });
  }
});

// ============================================
// POST /api/rewards/referral/apply — Apply a referral code during signup
// ============================================
router.post('/referral/apply', async (req, res) => {
  try {
    const { userId, referralCode } = req.body;
    if (!userId || !referralCode) return res.status(400).json({ success: false, error: 'userId and referralCode required' });

    // Find the referrer
    const referrer = await prisma.userPoints.findUnique({ where: { referralCode } });
    if (!referrer) return res.status(404).json({ success: false, error: 'Invalid referral code' });
    if (referrer.userId === userId) return res.status(400).json({ success: false, error: 'Cannot refer yourself' });

    // Check if user already has a referral
    const existing = await prisma.referral.findUnique({ where: { referredUserId: userId } });
    if (existing) return res.status(400).json({ success: false, error: 'Referral already applied' });

    // Ensure referred user has a points row
    await getOrCreateUserPoints(userId);

    // Create referral record
    await prisma.referral.create({
      data: {
        referrerId: referrer.userId,
        referredUserId: userId,
        status: 'completed',
        referrerPoints: POINT_VALUES.referral_signup,
        referredPoints: POINT_VALUES.referral_bonus,
        completedAt: new Date(),
      },
    });

    // Award points to both
    await awardPoints(referrer.userId, 'referral_signup', POINT_VALUES.referral_signup, `Referral bonus — a friend signed up with your code`);
    await awardPoints(userId, 'referral_bonus', POINT_VALUES.referral_bonus, 'Welcome bonus from referral code');

    // Mark referral as rewarded
    await prisma.referral.update({
      where: { referredUserId: userId },
      data: { status: 'rewarded' },
    });

    // Update referredBy
    await prisma.userPoints.update({
      where: { userId },
      data: { referredBy: referrer.userId },
    });

    res.json({
      success: true,
      data: {
        referrerPointsAwarded: POINT_VALUES.referral_signup,
        referredPointsAwarded: POINT_VALUES.referral_bonus,
        message: 'Referral code applied successfully!',
      },
    });
  } catch (error) {
    console.error('Referral apply error:', error);
    res.status(500).json({ success: false, error: 'Failed to apply referral code' });
  }
});

// ============================================
// GET /api/rewards/referrals/:userId — Get user's referral stats
// ============================================
router.get('/referrals/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const up = await getOrCreateUserPoints(userId);

    const referrals = await prisma.referral.findMany({
      where: { referrerId: userId },
      orderBy: { createdAt: 'desc' },
    });

    const totalEarned = referrals.reduce((sum, r) => sum + r.referrerPoints, 0);

    res.json({
      success: true,
      data: {
        referralCode: up.referralCode,
        totalReferrals: referrals.length,
        completedReferrals: referrals.filter(r => r.status === 'rewarded').length,
        totalPointsEarned: totalEarned,
        referrals: referrals.map(r => ({
          id: r.id,
          status: r.status,
          pointsEarned: r.referrerPoints,
          createdAt: r.createdAt,
          completedAt: r.completedAt,
        })),
      },
    });
  } catch (error) {
    console.error('Referrals error:', error);
    res.status(500).json({ success: false, error: 'Failed to get referrals' });
  }
});

// ============================================
// GET /api/rewards/catalog — Rewards catalog
// ============================================
router.get('/catalog', async (req, res) => {
  try {
    res.json({ success: true, data: { rewards: REWARDS_CATALOG, pointValues: POINT_VALUES } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get catalog' });
  }
});

// ============================================
// POST /api/rewards/redeem — Redeem a reward
// ============================================
router.post('/redeem', async (req, res) => {
  try {
    const { userId, rewardId } = req.body;
    if (!userId || !rewardId) return res.status(400).json({ success: false, error: 'userId and rewardId required' });

    const reward = REWARDS_CATALOG.find(r => r.id === rewardId);
    if (!reward) return res.status(404).json({ success: false, error: 'Invalid reward' });

    const up = await getOrCreateUserPoints(userId);

    // Check level requirement
    if (reward.minLevel && up.level < reward.minLevel) {
      return res.status(400).json({
        success: false,
        error: `Requires level ${reward.minLevel} (${LEVELS[reward.minLevel - 1]?.name}). You are level ${up.level} (${up.levelName}).`,
      });
    }

    // Check balance
    if (up.availablePoints < reward.cost) {
      return res.status(400).json({
        success: false,
        error: `Insufficient points. You have ${up.availablePoints}, need ${reward.cost}.`,
      });
    }

    const code = generateRedemptionCode(rewardId);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // Deduct points and create records in a transaction
    const { level, levelName } = calculateLevel(up.totalPoints);

    await prisma.$transaction([
      prisma.userPoints.update({
        where: { userId },
        data: {
          availablePoints: { decrement: reward.cost },
          level,
          levelName,
        },
      }),
      prisma.pointTransaction.create({
        data: {
          userId,
          type: 'spent',
          category: 'redemption',
          points: -reward.cost,
          description: `Redeemed: ${reward.name}`,
          metadata: { rewardId, code },
        },
      }),
      prisma.rewardRedemption.create({
        data: {
          userId,
          rewardId,
          rewardName: reward.name,
          pointsCost: reward.cost,
          status: 'completed',
          code,
          expiresAt,
        },
      }),
    ]);

    const updated = await prisma.userPoints.findUnique({ where: { userId } });

    res.json({
      success: true,
      data: {
        redemptionCode: code,
        rewardName: reward.name,
        pointsSpent: reward.cost,
        remainingPoints: updated.availablePoints,
        expiresAt: expiresAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Redeem error:', error);
    res.status(500).json({ success: false, error: 'Failed to redeem reward' });
  }
});

// ============================================
// GET /api/rewards/redemptions/:userId — User's redemption history
// ============================================
router.get('/redemptions/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const redemptions = await prisma.rewardRedemption.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: { redemptions } });
  } catch (error) {
    console.error('Redemptions error:', error);
    res.status(500).json({ success: false, error: 'Failed to get redemptions' });
  }
});

// ============================================
// GET /api/rewards/leaderboard — Top users by lifetime points
// ============================================
router.get('/leaderboard', async (req, res) => {
  try {
    const period = req.query.period || 'all'; // all, weekly, monthly

    let dateFilter = {};
    if (period === 'weekly') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      dateFilter = { createdAt: { gte: weekAgo } };
    } else if (period === 'monthly') {
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      dateFilter = { createdAt: { gte: monthAgo } };
    }

    if (period === 'all') {
      // Use UserPoints table directly
      const topUsers = await prisma.userPoints.findMany({
        orderBy: { lifetimePoints: 'desc' },
        take: 20,
      });

      // Get usernames
      const userIds = topUsers.map(u => u.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, avatar: true },
      });
      const userMap = Object.fromEntries(users.map(u => [u.id, u]));

      const leaderboard = topUsers.map((up, idx) => ({
        rank: idx + 1,
        userId: up.userId,
        username: userMap[up.userId]?.name || 'Anonymous',
        avatar: userMap[up.userId]?.avatar || null,
        points: up.lifetimePoints,
        level: up.level,
        levelName: up.levelName,
      }));

      return res.json({ success: true, data: { leaderboard, period } });
    }

    // Period-based: aggregate from transactions
    const grouped = await prisma.pointTransaction.groupBy({
      by: ['userId'],
      where: { type: 'earned', ...dateFilter },
      _sum: { points: true },
      orderBy: { _sum: { points: 'desc' } },
      take: 20,
    });

    const userIds = grouped.map(g => g.userId);
    const [users, pointsData] = await Promise.all([
      prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, avatar: true },
      }),
      prisma.userPoints.findMany({
        where: { userId: { in: userIds } },
        select: { userId: true, level: true, levelName: true },
      }),
    ]);

    const userMap = Object.fromEntries(users.map(u => [u.id, u]));
    const pointsMap = Object.fromEntries(pointsData.map(p => [p.userId, p]));

    const leaderboard = grouped.map((g, idx) => ({
      rank: idx + 1,
      userId: g.userId,
      username: userMap[g.userId]?.name || 'Anonymous',
      avatar: userMap[g.userId]?.avatar || null,
      points: g._sum.points || 0,
      level: pointsMap[g.userId]?.level || 1,
      levelName: pointsMap[g.userId]?.levelName || 'Bronze',
    }));

    res.json({ success: true, data: { leaderboard, period } });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ success: false, error: 'Failed to get leaderboard' });
  }
});

// ============================================
// POST /api/rewards/check-subscription — Check and award subscription points
// ============================================
router.post('/check-subscription', async (req, res) => {
  try {
    const { userId, agentId, agentName, plan } = req.body;
    if (!userId || !agentId || !plan) return res.status(400).json({ success: false, error: 'userId, agentId, and plan required' });

    const actionKey = `subscription_${plan}`;
    const pointValue = POINT_VALUES[actionKey];
    if (!pointValue) return res.status(400).json({ success: false, error: `Unknown plan: ${plan}` });

    // Award subscription points
    const updated = await awardPoints(userId, actionKey, pointValue, `Subscribed to ${agentName || agentId} (${plan} plan)`, { agentId, plan });

    // Check if user has subscribed to ALL agents (all_agents_bonus)
    const totalAgents = await prisma.agent.count();
    const userAgentCount = await prisma.agentSubscription.count({
      where: { userId, status: 'active' },
    });

    let allAgentsBonus = false;
    if (totalAgents > 0 && userAgentCount >= totalAgents) {
      // Check if bonus already given
      const bonusExists = await prisma.pointTransaction.findFirst({
        where: { userId, category: 'all_agents_bonus' },
      });
      if (!bonusExists) {
        await awardPoints(userId, 'all_agents_bonus', POINT_VALUES.all_agents_bonus, 'Complete collection bonus — subscribed to all agents!');
        allAgentsBonus = true;
      }
    }

    res.json({
      success: true,
      data: {
        pointsAwarded: pointValue,
        totalPoints: updated.totalPoints + (allAgentsBonus ? POINT_VALUES.all_agents_bonus : 0),
        allAgentsBonus,
        allAgentsBonusPoints: allAgentsBonus ? POINT_VALUES.all_agents_bonus : 0,
      },
    });
  } catch (error) {
    console.error('Check subscription error:', error);
    res.status(500).json({ success: false, error: 'Failed to process subscription reward' });
  }
});

// ============================================
// GET /api/rewards/point-values — Get all point values
// ============================================
router.get('/point-values', async (req, res) => {
  res.json({ success: true, data: POINT_VALUES });
});

export default router;
