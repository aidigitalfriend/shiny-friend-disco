import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { userId, agentId, battleType, settings } = await req.json();

    if (!agentId) {
      return NextResponse.json({ message: 'Agent ID required' }, { status: 400 });
    }

    const matchId = `match_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // Create matchmaking record
    await prisma.labExperiment.create({
      data: {
        experimentId: matchId,
        experimentType: 'battle-matchmaking',
        userId: userId || null,
        input: { agentId, battleType: battleType || 'duel', settings: settings || {} },
        status: 'processing',
        startedAt: new Date(),
      },
    });

    // Simulate matchmaking (in production this would use WebSocket + queue)
    await prisma.labExperiment.update({
      where: { experimentId: matchId },
      data: {
        status: 'completed',
        output: {
          matched: true,
          opponent: {
            id: `ai_${Math.random().toString(36).substring(2, 9)}`,
            type: 'ai',
            name: ['Alpha', 'Nova', 'Quantum', 'Pulse', 'Titan'][Math.floor(Math.random() * 5)],
          },
        },
        completedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      matchId,
      status: 'matched',
      message: 'Match found! Preparing battle...',
    });
  } catch (error: any) {
    console.error('Matchmaking error:', error);
    return NextResponse.json({ message: error.message || 'Matchmaking failed' }, { status: 500 });
  }
}
