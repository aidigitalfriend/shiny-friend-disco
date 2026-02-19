import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '50');

    const experiments = await prisma.labExperiment.findMany({
      where: { userId, experimentType: 'battle-arena', status: 'completed' },
      select: {
        experimentId: true,
        input: true,
        output: true,
        processingTime: true,
        tokensUsed: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    const history = experiments.map((exp) => {
      const input = exp.input as any;
      const output = exp.output as any;
      const result = output?.result;

      return {
        id: exp.experimentId,
        type: input?.settings?.battleType || 'duel',
        opponent: result?.model2?.name || input?.settings?.model2 || 'AI',
        result: output?.userVote ? 'won' : 'completed',
        score: result?.model1?.tokens || 0,
        opponentScore: result?.model2?.tokens || 0,
        rounds: input?.settings?.round || 1,
        duration: (exp.processingTime || 0) / 1000,
        challenges: [input?.settings?.challengeType || 'general'],
        completedAt: exp.createdAt.toISOString(),
      };
    });

    return NextResponse.json({ history });
  } catch (error: any) {
    console.error('Battle history error:', error);
    return NextResponse.json({ history: [] });
  }
}
