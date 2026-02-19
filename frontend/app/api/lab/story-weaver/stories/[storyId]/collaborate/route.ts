import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ storyId: string }> }
) {
  try {
    const { storyId } = await params;
    const { email, role, permissions } = await req.json();

    const record = await prisma.labExperiment.findUnique({
      where: { experimentId: storyId },
    });

    if (!record) {
      return NextResponse.json({ message: 'Story not found' }, { status: 404 });
    }

    const story = (record.output as any)?.story || {};
    const collaborators = story.collaborators || [];
    collaborators.push(email);
    story.collaborators = collaborators;

    await prisma.labExperiment.update({
      where: { experimentId: storyId },
      data: { output: { story } },
    });

    return NextResponse.json({ success: true, message: `Collaboration invite sent to ${email}` });
  } catch (error: any) {
    console.error('Collaborate error:', error);
    return NextResponse.json({ message: 'Failed to invite collaborator' }, { status: 500 });
  }
}
