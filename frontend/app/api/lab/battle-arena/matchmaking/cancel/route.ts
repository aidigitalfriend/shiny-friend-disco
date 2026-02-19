import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    // Find and cancel any pending matchmaking records
    const pending = await prisma.labExperiment.findMany({
      where: { experimentType: 'battle-matchmaking', status: 'processing' },
      select: { experimentId: true },
      take: 5,
    });

    for (const record of pending) {
      await prisma.labExperiment.update({
        where: { experimentId: record.experimentId },
        data: { status: 'failed', errorMessage: 'Cancelled by user', completedAt: new Date() },
      });
    }

    return NextResponse.json({ success: true, message: 'Matchmaking cancelled' });
  } catch (error: any) {
    console.error('Cancel matchmaking error:', error);
    return NextResponse.json({ message: 'Failed to cancel' }, { status: 500 });
  }
}
