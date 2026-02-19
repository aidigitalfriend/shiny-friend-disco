import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// AI emotion analysis with fallback chain
async function analyzeTextEmotions(text: string, context?: any) {
  const prompt = `Analyze the emotions in this text with deep nuance. Return a JSON object with:
- primaryEmotion: the dominant emotion
- confidence: 0-1 confidence score
- intensity: 0-1 intensity level
- emotions: array of {emotion, score (0-1), confidence (0-1), category ("primary"|"secondary"), description}
- sentiment: {polarity (-1 to 1), magnitude (0-1), label ("positive"|"negative"|"neutral"), confidence, aspects: [{aspect, sentiment, keywords}]}
- visualization: {colorMap: [{emotion, color, intensity}], emotionWheel: {segments: [{emotion, value, color}]}}

Text: "${text.slice(0, 2000)}"

Respond with valid JSON only.`;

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
            { role: 'system', content: 'You are an expert emotion/sentiment analyst. Return valid JSON only.' },
            { role: 'user', content: prompt },
          ],
          max_tokens: 1000,
          temperature: 0.3,
        }),
      });
      if (!response.ok) continue;
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return buildAnalysisResult(parsed, text, data.usage?.total_tokens || 0);
      }
    } catch { continue; }
  }

  // Fallback: basic analysis
  return buildFallbackAnalysis(text);
}

function buildAnalysisResult(parsed: any, text: string, tokens: number) {
  const emotionColors: Record<string, string> = {
    joy: '#FFD700', happiness: '#FFA500', sadness: '#4169E1', anger: '#DC143C',
    fear: '#9932CC', surprise: '#00CED1', disgust: '#228B22', love: '#FF69B4',
    trust: '#20B2AA', anticipation: '#FF6347', neutral: '#808080', anxiety: '#8A2BE2',
    calm: '#20B2AA', confidence: '#32CD32', frustration: '#B22222',
  };

  const emotions = (parsed.emotions || []).map((e: any) => ({
    emotion: e.emotion || 'neutral',
    score: Math.min(1, Math.max(0, e.score || 0)),
    confidence: Math.min(1, Math.max(0, e.confidence || 0.7)),
    category: e.category || 'primary',
    description: e.description || `${e.emotion} detected`,
  }));

  const primaryEmotion = parsed.primaryEmotion || emotions[0]?.emotion || 'neutral';

  return {
    id: `analysis_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    timestamp: new Date().toISOString(),
    source: 'text' as const,
    inputData: text.slice(0, 500),
    emotions,
    primaryEmotion,
    confidence: parsed.confidence || 0.8,
    intensity: parsed.intensity || 0.6,
    sentiment: {
      polarity: parsed.sentiment?.polarity || 0,
      magnitude: parsed.sentiment?.magnitude || 0.5,
      label: parsed.sentiment?.label || 'neutral',
      confidence: parsed.sentiment?.confidence || 0.7,
      aspects: parsed.sentiment?.aspects || [],
    },
    context: { timeOfDay: getTimeOfDay(), environment: 'web' },
    visualization: {
      colorMap: emotions.map((e: any) => ({ emotion: e.emotion, color: emotionColors[e.emotion] || '#808080', intensity: e.score })),
      chartData: emotions.map((e: any) => ({ timestamp: new Date().toISOString(), emotion: e.emotion, value: e.score, label: e.emotion })),
      emotionWheel: {
        segments: emotions.map((e: any, i: number) => ({
          emotion: e.emotion, startAngle: (360 / emotions.length) * i, endAngle: (360 / emotions.length) * (i + 1),
          value: e.score, color: emotionColors[e.emotion] || '#808080', innerRadius: 40, outerRadius: 40 + e.score * 60,
        })),
        center: { primaryEmotion, intensity: parsed.intensity || 0.6, color: emotionColors[primaryEmotion] || '#808080' },
        radius: 100,
      },
      timeline: [],
      heatmap: { matrix: [], emotions: [], timeLabels: [], maxValue: 1 },
      patterns: [],
    },
    tokens,
    userId: '',
  };
}

function buildFallbackAnalysis(text: string) {
  const words = text.toLowerCase();
  const joy = (words.match(/happy|joy|love|great|amazing|wonderful|excited/g) || []).length * 15;
  const sadness = (words.match(/sad|sorry|miss|lost|cry|pain|hurt/g) || []).length * 15;
  const anger = (words.match(/angry|hate|furious|mad|rage|frustrated/g) || []).length * 15;
  const fear = (words.match(/fear|scared|afraid|worry|anxious|nervous/g) || []).length * 15;

  const emotions = [
    { emotion: 'joy', score: Math.min(1, joy / 100), confidence: 0.5, category: 'primary' as const, description: 'Joy detected' },
    { emotion: 'sadness', score: Math.min(1, sadness / 100), confidence: 0.5, category: 'primary' as const, description: 'Sadness detected' },
    { emotion: 'anger', score: Math.min(1, anger / 100), confidence: 0.5, category: 'primary' as const, description: 'Anger detected' },
    { emotion: 'fear', score: Math.min(1, fear / 100), confidence: 0.5, category: 'primary' as const, description: 'Fear detected' },
    { emotion: 'neutral', score: 0.3, confidence: 0.5, category: 'secondary' as const, description: 'Neutral baseline' },
  ].sort((a, b) => b.score - a.score);

  return buildAnalysisResult({ primaryEmotion: emotions[0].emotion, confidence: 0.5, intensity: 0.5, emotions, sentiment: { polarity: 0, magnitude: 0.3, label: 'neutral', confidence: 0.5 } }, text, 0);
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 6) return 'night';
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const experimentId = `exp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  try {
    const { text, context } = await req.json();
    if (!text) return NextResponse.json({ message: 'Text is required' }, { status: 400 });

    await prisma.labExperiment.create({
      data: { experimentId, experimentType: 'emotion-visualizer', input: { text: text.slice(0, 2000), context }, status: 'processing', startedAt: new Date() },
    });

    const analysis = await analyzeTextEmotions(text, context);
    analysis.userId = context?.userId || '';
    const processingTime = Date.now() - startTime;

    await prisma.labExperiment.update({
      where: { experimentId },
      data: { output: { analysis }, status: 'completed', processingTime, tokensUsed: analysis.tokens || 0, completedAt: new Date() },
    });

    return NextResponse.json({ success: true, analysis, experimentId });
  } catch (error: any) {
    console.error('Emotion analysis error:', error);
    try { await prisma.labExperiment.update({ where: { experimentId }, data: { status: 'failed', errorMessage: error.message } }); } catch {}
    return NextResponse.json({ message: error.message || 'Analysis failed' }, { status: 500 });
  }
}
