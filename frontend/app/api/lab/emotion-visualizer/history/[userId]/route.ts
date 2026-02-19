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

    const records = await prisma.labExperiment.findMany({
      where: {
        userId,
        experimentType: { in: ['emotion-visualizer', 'emotion-voice-analysis', 'emotion-facial-analysis'] },
        status: 'completed',
      },
      select: { output: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    const analyses = records.map((r) => (r.output as any)?.analysis).filter(Boolean);

    return NextResponse.json({ analyses });
  } catch (error: any) {
    console.error('Fetch history error:', error);
    return NextResponse.json({ analyses: [] });
  }
}
