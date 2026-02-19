import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// PUT: Update a specific chapter in a story
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ storyId: string; chapterId: string }> }
) {
  try {
    const { storyId, chapterId } = await params;
    const updates = await req.json();

    const record = await prisma.labExperiment.findUnique({
      where: { experimentId: storyId },
    });

    if (!record) {
      return NextResponse.json({ message: 'Story not found' }, { status: 404 });
    }

    const story = (record.output as any)?.story || {};
    const chapters = story.chapters || [];
    const chapterIdx = chapters.findIndex((c: any) => c.id === chapterId);

    if (chapterIdx === -1) {
      return NextResponse.json({ message: 'Chapter not found' }, { status: 404 });
    }

    chapters[chapterIdx] = {
      ...chapters[chapterIdx],
      ...updates,
      wordCount: updates.content ? updates.content.split(/\s+/).filter(Boolean).length : chapters[chapterIdx].wordCount,
      updatedAt: new Date().toISOString(),
    };

    story.chapters = chapters;
    story.wordCount = chapters.reduce((c: number, ch: any) => c + (ch.wordCount || 0), 0);
    story.estimatedReadTime = Math.ceil(story.wordCount / 200);
    story.updatedAt = new Date().toISOString();

    await prisma.labExperiment.update({
      where: { experimentId: storyId },
      data: { output: { story } },
    });

    return NextResponse.json({ success: true, chapter: chapters[chapterIdx] });
  } catch (error: any) {
    console.error('Update chapter error:', error);
    return NextResponse.json({ message: error.message || 'Failed to update chapter' }, { status: 500 });
  }
}
