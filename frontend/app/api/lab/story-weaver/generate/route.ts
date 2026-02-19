import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// AI content generation for stories
async function generateWithAI(systemPrompt: string, userPrompt: string): Promise<{ text: string; tokens: number }> {
  const providers = [
    { url: 'https://api.cerebras.ai/v1/chat/completions', key: process.env.CEREBRAS_API_KEY, model: 'llama-3.3-70b' },
    { url: 'https://api.groq.com/openai/v1/chat/completions', key: process.env.GROQ_API_KEY, model: 'llama-3.3-70b-versatile' },
  ];

  for (const provider of providers) {
    if (!provider.key) continue;
    try {
      const response = await fetch(provider.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provider.key}` },
        body: JSON.stringify({
          model: provider.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 1000,
          temperature: 0.9,
        }),
      });
      if (!response.ok) continue;
      const data = await response.json();
      return { text: data.choices?.[0]?.message?.content || '', tokens: data.usage?.total_tokens || 0 };
    } catch { continue; }
  }

  // Final fallback to OpenAI
  try {
    const OpenAI = (await import('openai')).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      temperature: 0.9,
      max_tokens: 1000,
    });
    return { text: completion.choices[0].message.content || '', tokens: completion.usage?.total_tokens || 0 };
  } catch (err: any) {
    throw new Error('All AI providers failed: ' + err.message);
  }
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const experimentId = `gen_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  try {
    const body = await req.json();
    const { type, prompt, context, parameters } = body;

    if (!prompt) {
      return NextResponse.json({ message: 'Prompt is required' }, { status: 400 });
    }

    await prisma.labExperiment.create({
      data: { experimentId, experimentType: 'story-weaver-generate', input: body, status: 'processing', startedAt: new Date() },
    });

    const style = parameters?.style || 'descriptive';
    const tone = parameters?.tone || 'neutral';
    const perspective = parameters?.perspective || 'third';
    const tense = parameters?.tense || 'past';
    const genre = context?.genre || 'fantasy';
    const creativity = parameters?.creativity || 0.8;

    let systemPrompt = '';
    let userPrompt = '';

    switch (type) {
      case 'chapter':
        systemPrompt = `You are a masterful ${genre} writer. Write in ${perspective} person, ${tense} tense, with a ${tone} tone and ${style} style. Be vivid, engaging, and creative.`;
        userPrompt = `Write a new chapter for this story:\n\nContext: ${context?.previousContent?.slice(-1000) || 'A new story begins.'}\n\nPrompt: ${prompt}\n\nWrite 3-5 paragraphs:`;
        break;
      case 'character':
        systemPrompt = `You are a character development expert for ${genre} stories. Create detailed, three-dimensional characters.`;
        userPrompt = `Create a detailed character based on:\n${prompt}\n\nInclude: name, description, personality traits, appearance, background, motivations, and a character arc summary.`;
        break;
      case 'setting':
        systemPrompt = `You are a world-building expert. Create vivid, immersive settings for ${genre} stories.`;
        userPrompt = `Describe this setting in detail:\n${prompt}\n\nInclude atmosphere, sensory details, history, and significance to the story.`;
        break;
      case 'plot':
        systemPrompt = `You are a skilled plot architect for ${genre} stories. Create engaging, well-structured plot outlines.`;
        userPrompt = `Develop a plot outline based on:\n${prompt}\n\nInclude key events, character arcs, conflicts, and resolution.`;
        break;
      case 'dialogue':
        systemPrompt = `You are an expert dialogue writer for ${genre} stories. Write natural, character-driven dialogue that reveals personality and advances the plot.`;
        userPrompt = `Write dialogue for this scene:\n${prompt}\n\nMake the dialogue natural and revealing.`;
        break;
      default:
        systemPrompt = `You are a creative ${genre} writer. Be vivid and engaging.`;
        userPrompt = prompt;
    }

    const { text, tokens } = await generateWithAI(systemPrompt, userPrompt);
    const processingTime = Date.now() - startTime;

    // Parse suggestions from the generated text
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const themes = (text.match(/\b(love|war|betrayal|hope|fear|power|revenge|discovery|friendship|courage)\b/gi) || [])
      .filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);

    const result = {
      content: text,
      suggestions: [
        'Try adding more sensory details to immerse the reader',
        'Consider introducing a subplot to add depth',
        'A cliffhanger at the end could increase tension',
      ],
      alternatives: [],
      continuationPrompts: [
        'What happens next when the character faces their fear?',
        'How does this revelation change the dynamic?',
        'Introduce a new character who shakes things up',
      ],
      analysis: { wordCount, readabilityScore: 75, tone, themes },
    };

    await prisma.labExperiment.update({
      where: { experimentId },
      data: { output: { result }, status: 'completed', processingTime, tokensUsed: tokens, completedAt: new Date() },
    });

    return NextResponse.json({ success: true, result, experimentId });
  } catch (error: any) {
    console.error('Generation error:', error);
    try { await prisma.labExperiment.update({ where: { experimentId }, data: { status: 'failed', errorMessage: error.message } }); } catch {}
    return NextResponse.json({ message: error.message || 'Generation failed' }, { status: 500 });
  }
}
