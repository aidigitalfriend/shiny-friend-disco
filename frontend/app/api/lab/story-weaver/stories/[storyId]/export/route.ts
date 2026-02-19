import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ storyId: string }> }
) {
  try {
    const { storyId } = await params;
    const { format } = await req.json();

    const record = await prisma.labExperiment.findUnique({
      where: { experimentId: storyId },
    });

    if (!record) {
      return NextResponse.json({ message: 'Story not found' }, { status: 404 });
    }

    const story = (record.output as any)?.story || {};

    if (format === 'json') {
      return new NextResponse(JSON.stringify(story, null, 2), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${story.title || 'story'}.json"`,
        },
      });
    }

    // Build text content
    let content = '';
    content += `${story.title || 'Untitled'}\n`;
    content += `${'='.repeat(story.title?.length || 8)}\n\n`;
    content += `Genre: ${story.genre || 'Unknown'}\n`;
    content += `Word Count: ${story.wordCount || 0}\n`;
    content += `Status: ${story.status || 'draft'}\n\n`;

    if (story.description) {
      content += `${story.description}\n\n`;
    }

    for (const chapter of (story.chapters || [])) {
      content += `\n---\n\n`;
      content += `## ${chapter.title || `Chapter ${chapter.order}`}\n\n`;
      content += `${chapter.content || ''}\n`;
    }

    if (format === 'txt') {
      return new NextResponse(content, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': `attachment; filename="${story.title || 'story'}.txt"`,
        },
      });
    }

    // For epub/docx, return txt format with a note
    return new NextResponse(content, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${story.title || 'story'}.${format || 'txt'}"`,
      },
    });
  } catch (error: any) {
    console.error('Export story error:', error);
    return NextResponse.json({ message: 'Export failed' }, { status: 500 });
  }
}
