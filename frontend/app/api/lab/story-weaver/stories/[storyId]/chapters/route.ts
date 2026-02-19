import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// POST: Add a chapter to a story
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ storyId: string }> }
) {
  try {
    const { storyId } = await params;
    const chapterData = await req.json();

    const record = await prisma.labExperiment.findUnique({
      where: { experimentId: storyId },
    });

    if (!record) {
      return NextResponse.json({ message: 'Story not found' }, { status: 404 });
    }

    const story = (record.output as any)?.story || {};
    const chapters = story.chapters || [];

    const chapter = {
      id: `chapter_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      title: chapterData.title || `Chapter ${chapters.length + 1}`,
      content: chapterData.content || '',
      summary: chapterData.summary || '',
      wordCount: (chapterData.content || '').split(/\s+/).filter(Boolean).length,
      order: chapters.length + 1,
      status: chapterData.status || 'draft',
      authorId: chapterData.authorId || story.authorId || 'anonymous',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      comments: [],
      revisions: [],
    };

    chapters.push(chapter);
    story.chapters = chapters;
    story.wordCount = chapters.reduce((c: number, ch: any) => c + (ch.wordCount || 0), 0);
    story.estimatedReadTime = Math.ceil(story.wordCount / 200);
    story.updatedAt = new Date().toISOString();

    await prisma.labExperiment.update({
      where: { experimentId: storyId },
      data: { output: { story } },
    });

    return NextResponse.json({ success: true, chapter });
  } catch (error: any) {
    console.error('Add chapter error:', error);
    return NextResponse.json({ message: error.message || 'Failed to add chapter' }, { status: 500 });
  }
}
