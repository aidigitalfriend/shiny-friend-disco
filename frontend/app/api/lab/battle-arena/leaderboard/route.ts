import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    // Aggregate battle stats per user to build leaderboard
    const recentBattles = await prisma.labExperiment.findMany({
      where: {
        experimentType: 'battle-arena',
        status: 'completed',
        userId: { not: null },
      },
      select: { userId: true, output: true, tokensUsed: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    });

    const userStats: Record<string, { wins: number; losses: number; total: number; streak: number; lastActive: string }> = {};

    for (const battle of recentBattles) {
      const uid = battle.userId || 'anonymous';
      if (!userStats[uid]) {
        userStats[uid] = { wins: 0, losses: 0, total: 0, streak: 0, lastActive: battle.createdAt.toISOString() };
      }
      userStats[uid].total++;
      const output = battle.output as any;
      if (output?.userVote) {
        userStats[uid].wins++;
      } else {
        userStats[uid].losses++;
      }
    }

    const leaderboard = Object.entries(userStats)
      .map(([userId, s], idx) => ({
        rank: 0,
        userId,
        username: `Player_${userId.slice(-6)}`,
        rating: Math.round(1000 + s.wins * 25 - s.losses * 15),
        wins: s.wins,
        losses: s.losses,
        winRate: s.total > 0 ? (s.wins / s.total) * 100 : 0,
        streak: s.streak,
        favoriteAgent: '',
        lastActive: s.lastActive,
      }))
      .sort((a, b) => b.rating - a.rating)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
      .slice(0, 50);

    return NextResponse.json({ leaderboard });
  } catch (error: any) {
    console.error('Leaderboard error:', error);
    return NextResponse.json({ leaderboard: [] });
  }
}
