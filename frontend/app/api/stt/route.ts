import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * POST /api/stt
 * Speech-to-Text using OpenAI Whisper
 * Accepts audio file and returns transcription
 */
export async function POST(request: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { success: false, message: 'OpenAI API key not configured' },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const audioFile = formData.get('audio') as File | null;
    const language = (formData.get('language') as string) || 'en';

    if (!audioFile) {
      return NextResponse.json(
        { success: false, message: 'Audio file is required' },
        { status: 400 }
      );
    }

    // Convert File to buffer for OpenAI API
    const buffer = Buffer.from(await audioFile.arrayBuffer());
    
    // Create a File-like object for OpenAI
    const file = new File([buffer], audioFile.name || 'audio.webm', {
      type: audioFile.type || 'audio/webm',
    });

    console.log('[STT] Transcribing audio:', {
      size: audioFile.size,
      type: audioFile.type,
      name: audioFile.name,
    });

    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: 'whisper-1',
      language: language,
      response_format: 'verbose_json',
    });

    console.log('[STT] Transcription complete:', transcription.text?.slice(0, 100));

    return NextResponse.json({
      success: true,
      text: transcription.text,
      language: transcription.language,
      duration: transcription.duration,
      segments: transcription.segments,
    });
  } catch (error: any) {
    console.error('[STT] Transcription error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Transcription failed', 
        error: error.message || String(error) 
      },
      { status: 500 }
    );
  }
}
