import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    const experiments = await prisma.labExperiment.findMany({
      where: { userId, experimentType: 'battle-arena', status: 'completed' },
      select: { output: true, processingTime: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    let battlesWon = 0;
    let battlesLost = 0;
    let totalScore = 0;
    let highestScore = 0;
    let currentStreak = 0;
    let longestStreak = 0;
    let streakBroken = false;
    const agentCounts: Record<string, number> = {};
    const challengeCounts: Record<string, number> = {};

    for (const exp of experiments) {
      const output = exp.output as any;
      const result = output?.result;
      if (!result) continue;

      // Track agents used
      const m1 = result?.model1?.name || result?.model1;
      const m2 = result?.model2?.name || result?.model2;
      if (m1) agentCounts[m1] = (agentCounts[m1] || 0) + 1;
      if (m2) agentCounts[m2] = (agentCounts[m2] || 0) + 1;

      // For simple battles, "won" if the user voted
      const userVote = output?.userVote;
      if (userVote === 'model1') {
        battlesWon++;
        if (!streakBroken) currentStreak++;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        if (!streakBroken) { streakBroken = true; }
        battlesLost++;
      }

      const score = output?.metadata?.totalTokens || 0;
      totalScore += score;
      highestScore = Math.max(highestScore, score);
    }

    const battlesTotal = experiments.length;
    const favoriteAgent = Object.entries(agentCounts).sort(([,a], [,b]) => b - a)[0]?.[0] || '';

    const stats = {
      battlesTotal,
      battlesWon,
      battlesLost,
      winRate: battlesTotal > 0 ? (battlesWon / battlesTotal) * 100 : 0,
      currentStreak,
      longestStreak,
      totalScore,
      averageScore: battlesTotal > 0 ? totalScore / battlesTotal : 0,
      highestScore,
      ranking: 0,
      favoriteAgent,
      favoriteChallenge: '',
    };

    return NextResponse.json({ stats });
  } catch (error: any) {
    console.error('Battle stats error:', error);
    return NextResponse.json({ stats: {} }, { status: 200 });
  }
}
