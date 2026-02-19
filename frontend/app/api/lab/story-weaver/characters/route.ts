import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// POST: Create a character
export async function POST(req: NextRequest) {
  try {
    const { userId, characterData, storyId } = await req.json();

    const characterId = `char_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const now = new Date().toISOString();

    const character = {
      id: characterId,
      name: characterData?.name || 'Unnamed Character',
      description: characterData?.description || '',
      personality: characterData?.personality || [],
      appearance: characterData?.appearance || '',
      background: characterData?.background || '',
      motivations: characterData?.motivations || [],
      relationships: characterData?.relationships || [],
      role: characterData?.role || 'supporting',
      arc: characterData?.arc || '',
      avatar: characterData?.avatar,
      traits: characterData?.traits || [],
      createdAt: now,
      updatedAt: now,
    };

    await prisma.labExperiment.create({
      data: {
        experimentId: characterId,
        experimentType: 'story-weaver-character',
        userId: userId || null,
        input: { storyId },
        output: { character },
        status: 'completed',
        completedAt: new Date(),
      },
    });

    // If storyId provided, add character to story
    if (storyId) {
      try {
        const storyRecord = await prisma.labExperiment.findUnique({ where: { experimentId: storyId } });
        if (storyRecord) {
          const story = (storyRecord.output as any)?.story || {};
          story.characters = [...(story.characters || []), character];
          await prisma.labExperiment.update({ where: { experimentId: storyId }, data: { output: { story } } });
        }
      } catch { /* non-critical */ }
    }

    return NextResponse.json({ success: true, character });
  } catch (error: any) {
    console.error('Create character error:', error);
    return NextResponse.json({ message: error.message || 'Failed to create character' }, { status: 500 });
  }
}
