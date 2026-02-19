import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    const records = await prisma.labExperiment.findMany({
      where: { userId, experimentType: 'story-weaver-character' },
      select: { output: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const characters = records.map((r) => (r.output as any)?.character).filter(Boolean);
    return NextResponse.json({ characters });
  } catch (error: any) {
    return NextResponse.json({ characters: [] });
  }
}
