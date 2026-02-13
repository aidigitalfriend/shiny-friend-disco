import { NextRequest, NextResponse } from 'next/server';
import { verifyRequest, unauthorizedResponse } from '@/lib/validateAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/realtime/token
 * Get ephemeral token for OpenAI Realtime API
 * Requires authentication — realtime voice sessions are premium.
 */
export async function POST(request: NextRequest) {
  // Require auth — voice sessions cost money
  const authResult = verifyRequest(request);
  if (!authResult.ok) {
    return unauthorizedResponse('Authentication required for voice sessions');
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: 'OpenAI API key not configured' },
      { status: 500 }
    );
  }

  try {
    const { systemPrompt } = await request.json();

    // Create ephemeral token for client-side Realtime API access
    // Using the latest gpt-4o-realtime-preview model
    const response = await fetch('https://api.openai.com/v1/realtime/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-realtime-preview',
        voice: 'alloy',
        instructions: systemPrompt || 'You are a helpful AI assistant. Be conversational, friendly, and concise.',
        input_audio_format: 'pcm16',
        output_audio_format: 'pcm16',
        input_audio_transcription: {
          model: 'whisper-1',
        },
        turn_detection: {
          type: 'server_vad',
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 500,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('[Realtime Token] Error:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to create session' },
        { status: response.status }
      );
    }

    const session = await response.json();

    return NextResponse.json({
      token: session.client_secret?.value,
      wsUrl: 'wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview',
      sessionId: session.id,
    });

  } catch (error: any) {
    console.error('[Realtime Token] Error:', error);

    // NEVER fall back to raw API key
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
