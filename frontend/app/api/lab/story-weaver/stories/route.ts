import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// POST: Create a new story
export async function POST(req: NextRequest) {
  try {
    const { userId, storyData, templateId } = await req.json();

    const storyId = `story_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const now = new Date().toISOString();

    const story = {
      id: storyId,
      title: storyData?.title || 'Untitled Story',
      description: storyData?.description || '',
      genre: storyData?.genre || 'fantasy',
      status: 'draft',
      visibility: storyData?.visibility || 'private',
      chapters: [],
      characters: [],
      settings: [],
      themes: storyData?.themes || [],
      tags: storyData?.tags || [],
      wordCount: 0,
      estimatedReadTime: 0,
      createdAt: now,
      updatedAt: now,
      authorId: userId || 'anonymous',
      collaborators: [],
      metadata: storyData?.metadata || { targetAudience: 'general', contentWarnings: [], language: 'en', inspiration: '', estimatedLength: 'short' },
    };

    await prisma.labExperiment.create({
      data: {
        experimentId: storyId,
        experimentType: 'story-weaver-story',
        userId: userId || null,
        input: { templateId },
        output: { story },
        status: 'completed',
        startedAt: new Date(),
        completedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, story });
  } catch (error: any) {
    console.error('Create story error:', error);
    return NextResponse.json({ message: error.message || 'Failed to create story' }, { status: 500 });
  }
}
