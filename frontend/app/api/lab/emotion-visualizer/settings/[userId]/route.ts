import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    const prefs = await prisma.userPreferences.findUnique({
      where: { visitorId: userId },
      select: { toolState: true },
    });

    const settings = (prefs?.toolState as any)?.emotion_visualizer_settings || null;
    return NextResponse.json({ settings });
  } catch (error: any) {
    return NextResponse.json({ settings: null });
  }
}
