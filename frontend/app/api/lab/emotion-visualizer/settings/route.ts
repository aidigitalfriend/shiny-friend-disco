import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// PUT: Update visualizer settings
export async function PUT(req: NextRequest) {
  try {
    const settings = await req.json();
    const userId = settings.userId || 'anonymous';

    // Upsert settings using UserPreferences toolState
    await prisma.userPreferences.upsert({
      where: { visitorId: userId },
      create: {
        visitorId: userId,
        toolState: { emotion_visualizer_settings: settings },
      },
      update: {
        toolState: {
          ...(await prisma.userPreferences.findUnique({ where: { visitorId: userId }, select: { toolState: true } }).then(r => (r?.toolState as any) || {})),
          emotion_visualizer_settings: settings,
        },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Save settings error:', error);
    return NextResponse.json({ message: 'Failed to save settings' }, { status: 500 });
  }
}
