import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET: Load a specific story by storyId OR list user stories by userId
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ storyId: string }> }
) {
  try {
    const { storyId } = await params;

    // First try to find a specific story
    const storyRecord = await prisma.labExperiment.findUnique({
      where: { experimentId: storyId },
    });

    if (storyRecord && storyRecord.experimentType === 'story-weaver-story') {
      const story = (storyRecord.output as any)?.story;
      return NextResponse.json({ story });
    }

    // If not a storyId, treat as userId — list all user stories
    const records = await prisma.labExperiment.findMany({
      where: { userId: storyId, experimentType: 'story-weaver-story' },
      select: { output: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const stories = records.map((r: any) => (r.output as any)?.story).filter(Boolean);
    return NextResponse.json({ stories });
  } catch (error: any) {
    console.error('Load story/stories error:', error);
    return NextResponse.json({ stories: [], story: null });
  }
}

// PUT: Update a story
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ storyId: string }> }
) {
  try {
    const { storyId } = await params;
    const updates = await req.json();

    const record = await prisma.labExperiment.findUnique({
      where: { experimentId: storyId },
    });

    if (!record) {
      return NextResponse.json({ message: 'Story not found' }, { status: 404 });
    }

    const existingStory = (record.output as any)?.story || {};
    const updatedStory = { ...existingStory, ...updates, updatedAt: new Date().toISOString() };

    // Recalculate word count
    if (updatedStory.chapters) {
      updatedStory.wordCount = updatedStory.chapters.reduce((c: number, ch: any) => c + (ch.content?.split(/\s+/).length || 0), 0);
      updatedStory.estimatedReadTime = Math.ceil(updatedStory.wordCount / 200);
    }

    await prisma.labExperiment.update({
      where: { experimentId: storyId },
      data: { output: { story: updatedStory } },
    });

    return NextResponse.json({ success: true, story: updatedStory });
  } catch (error: any) {
    console.error('Update story error:', error);
    return NextResponse.json({ message: error.message || 'Failed to update story' }, { status: 500 });
  }
}
