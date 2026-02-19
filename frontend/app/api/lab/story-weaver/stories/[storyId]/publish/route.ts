import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ storyId: string }> }
) {
  try {
    const { storyId } = await params;
    const body = await req.json();

    const record = await prisma.labExperiment.findUnique({
      where: { experimentId: storyId },
    });

    if (!record) {
      return NextResponse.json({ message: 'Story not found' }, { status: 404 });
    }

    const story = (record.output as any)?.story || {};
    story.status = 'published';
    story.visibility = 'public';
    story.updatedAt = new Date().toISOString();
    if (body?.publicMetadata) {
      story.metadata = { ...story.metadata, ...body.publicMetadata };
    }

    await prisma.labExperiment.update({
      where: { experimentId: storyId },
      data: { output: { story } },
    });

    return NextResponse.json({ success: true, message: 'Story published successfully' });
  } catch (error: any) {
    console.error('Publish error:', error);
    return NextResponse.json({ message: 'Failed to publish story' }, { status: 500 });
  }
}
