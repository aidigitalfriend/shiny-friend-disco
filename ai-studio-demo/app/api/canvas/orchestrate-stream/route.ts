import { NextResponse } from 'next/server';

// Stub: Canvas orchestration not available in demo
export async function POST() {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ token: '🚫 Canvas build is not available in the demo version. Visit [onelastai.co](https://onelastai.co) and sign up for full access to the AI Canvas Builder with multi-agent orchestration.' })}\n\n`
        )
      );
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
