import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// Create a custom battle with specific settings
export async function POST(req: NextRequest) {
  try {
    const { userId, agentId, settings } = await req.json();

    if (!agentId) {
      return NextResponse.json({ message: 'Agent ID required' }, { status: 400 });
    }

    const battleId = `battle_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const now = new Date().toISOString();

    const battleSettings = {
      rounds: settings?.rounds || 3,
      timePerRound: settings?.timePerRound || 120,
      challengeTypes: settings?.challengeTypes || ['creativity', 'logic'],
      difficulty: settings?.difficulty || 'mixed',
      scoring: settings?.scoring || 'standard',
      allowSpectators: settings?.allowSpectators ?? true,
      isRanked: settings?.isRanked ?? false,
    };

    const battle = {
      id: battleId,
      type: settings?.isRanked ? 'ranked' : 'practice',
      status: 'preparing',
      participants: [
        {
          id: userId || 'user',
          type: 'user',
          name: 'You',
          agent: { id: agentId, name: agentId },
          score: 0,
          status: 'ready',
        },
        {
          id: `ai_${agentId}`,
          type: 'ai',
          name: ['Alpha', 'Nova', 'Quantum', 'Pulse', 'Titan'].find((_, i) =>
            ['gpt-4', 'claude-3', 'gemini', 'mistral', 'llama-3'][i] === agentId
          ) || agentId,
          agent: { id: agentId, name: agentId },
          score: 0,
          status: 'ready',
        },
      ],
      rounds: [],
      currentRound: 0,
      totalRounds: battleSettings.rounds,
      startedAt: now,
      settings: battleSettings,
    };

    await prisma.labExperiment.create({
      data: {
        experimentId: battleId,
        experimentType: 'battle-arena',
        userId: userId || null,
        input: { agentId, settings: battleSettings },
        output: { battle },
        status: 'processing',
        startedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, battle });
  } catch (error: any) {
    console.error('Create battle error:', error);
    return NextResponse.json({ message: error.message || 'Failed to create battle' }, { status: 500 });
  }
}
