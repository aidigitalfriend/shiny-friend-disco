import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    // Fetch tournament-type experiments
    const tournamentRecords = await prisma.labExperiment.findMany({
      where: { experimentType: 'battle-tournament' },
      select: { experimentId: true, input: true, output: true, status: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const tournaments = tournamentRecords.map((rec) => {
      const input = rec.input as any;
      const output = rec.output as any;
      return {
        id: rec.experimentId,
        name: input?.name || 'AI Championship',
        description: input?.description || 'Battle tournament between AI models',
        type: input?.type || 'bracket',
        status: rec.status === 'completed' ? 'completed' : 'registration',
        participants: output?.participants || 0,
        maxParticipants: input?.maxParticipants || 16,
        rounds: input?.rounds || 4,
        currentRound: output?.currentRound || 0,
        prize: input?.prize || '🏆 Champion Title',
        startTime: rec.createdAt.toISOString(),
        registrationDeadline: new Date(rec.createdAt.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        settings: input?.settings || { rounds: 3, timePerRound: 60, challengeTypes: ['creativity', 'logic'], difficulty: 'mixed', scoring: 'standard', allowSpectators: true, isRanked: true },
        isRegistered: false,
      };
    });

    // If no tournaments exist, provide a sample upcoming one
    if (tournaments.length === 0) {
      const now = new Date();
      tournaments.push({
        id: 'tournament_weekly',
        name: 'Weekly AI Championship',
        description: 'Compete against top AI models in creative and logical challenges',
        type: 'bracket',
        status: 'registration',
        participants: 4,
        maxParticipants: 16,
        rounds: 4,
        currentRound: 0,
        prize: '🏆 Weekly Champion',
        startTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        registrationDeadline: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        settings: { rounds: 3, timePerRound: 120, challengeTypes: ['creativity', 'logic', 'speed'], difficulty: 'mixed', scoring: 'standard', allowSpectators: true, isRanked: true },
        isRegistered: false,
      });
    }

    return NextResponse.json({ tournaments });
  } catch (error: any) {
    console.error('Tournaments error:', error);
    return NextResponse.json({ tournaments: [] });
  }
}
