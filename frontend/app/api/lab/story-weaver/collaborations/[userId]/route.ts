import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    // Find stories where user is a collaborator
    const records = await prisma.labExperiment.findMany({
      where: { experimentType: 'story-weaver-story', status: 'completed' },
      select: { output: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const collaborations = records
      .map((r) => {
        const story = (r.output as any)?.story;
        if (!story) return null;

        // Check if user is in collaborators list
        const isCollaborator = (story.collaborators || []).includes(userId) ||
          story.authorId === userId;
        if (!isCollaborator || story.authorId === userId) return null; // Skip own stories

        return {
          id: story.id,
          storyId: story.id,
          storyTitle: story.title,
          role: 'co-author',
          permissions: { canEdit: true, canAddChapters: true, canEditCharacters: true, canInviteOthers: false, canPublish: false },
          invitedBy: story.authorId,
          joinedAt: r.createdAt.toISOString(),
          lastActive: r.createdAt.toISOString(),
          contributions: 0,
        };
      })
      .filter(Boolean);

    return NextResponse.json({ collaborations });
  } catch (error: any) {
    return NextResponse.json({ collaborations: [] });
  }
}
