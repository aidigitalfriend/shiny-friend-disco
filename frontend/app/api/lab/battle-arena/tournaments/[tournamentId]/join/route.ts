import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ tournamentId: string }> }
) {
  try {
    const { tournamentId } = await params;
    const { userId, agentId } = await req.json();

    if (!agentId) {
      return NextResponse.json({ message: 'Agent ID required' }, { status: 400 });
    }

    // Find or create tournament record
    let tournament = await prisma.labExperiment.findUnique({
      where: { experimentId: tournamentId },
    });

    if (!tournament) {
      return NextResponse.json({ message: 'Tournament not found' }, { status: 404 });
    }

    const output = (tournament.output as any) || {};
    const participants = output.participants || 0;
    const registrations = output.registrations || [];

    // Check if already registered
    if (registrations.some((r: any) => r.userId === userId)) {
      return NextResponse.json({ message: 'Already registered for this tournament' }, { status: 400 });
    }

    registrations.push({ userId, agentId, joinedAt: new Date().toISOString() });

    await prisma.labExperiment.update({
      where: { experimentId: tournamentId },
      data: {
        output: { ...output, participants: participants + 1, registrations },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Successfully joined tournament',
    });
  } catch (error: any) {
    console.error('Join tournament error:', error);
    return NextResponse.json({ message: error.message || 'Failed to join tournament' }, { status: 500 });
  }
}
