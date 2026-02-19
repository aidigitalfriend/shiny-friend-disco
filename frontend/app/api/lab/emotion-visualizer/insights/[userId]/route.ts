import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET: Fetch existing insights
// POST: Generate new insights from analysis history
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    // Find most recent insights
    const record = await prisma.labExperiment.findFirst({
      where: { userId, experimentType: 'emotion-insights' },
      select: { output: true },
      orderBy: { createdAt: 'desc' },
    });

    const insights = (record?.output as any)?.insights || null;
    return NextResponse.json({ insights });
  } catch (error: any) {
    return NextResponse.json({ insights: null });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const { analysisHistory, sessions } = await req.json();

    // Generate insights using AI
    const historyCount = (analysisHistory || []).length;
    const sessionCount = (sessions || []).length;

    // Collect emotions from history for pattern analysis
    const emotionCounts: Record<string, number> = {};
    for (const a of (analysisHistory || []).slice(0, 50)) {
      const emotion = a.primaryEmotion || 'neutral';
      emotionCounts[emotion] = (emotionCounts[emotion] || 0) + 1;
    }
    const topEmotions = Object.entries(emotionCounts).sort(([,a], [,b]) => b - a);

    const insights = {
      personalPatterns: topEmotions.slice(0, 3).map(([emotion, count]) => ({
        type: 'frequency',
        description: `${emotion} appears ${count} times in recent analyses`,
        frequency: `${Math.round((count / Math.max(historyCount, 1)) * 100)}%`,
        confidence: Math.min(0.9, 0.5 + count * 0.05),
        examples: [],
      })),
      recommendations: [
        { category: 'wellbeing', title: 'Emotional Balance', description: 'Practice mindfulness to maintain emotional balance', actions: ['Try 5-minute breathing exercises', 'Journal your feelings daily'], priority: 'medium', evidence: [] },
        { category: 'mindfulness', title: 'Self-Awareness', description: 'Continue analyzing your emotions to build self-awareness', actions: ['Use the emotion tracker regularly', 'Review your emotion patterns weekly'], priority: 'medium', evidence: [] },
      ],
      triggers: topEmotions.slice(0, 2).map(([emotion]) => ({
        trigger: `${emotion}-related content`,
        emotions: [emotion],
        frequency: emotionCounts[emotion],
        intensity: 0.6,
        context: ['text analysis'],
      })),
      wellnessScore: Math.min(100, 50 + historyCount * 2 + sessionCount * 5),
      emotionalIntelligence: {
        overall: 65 + Math.min(20, historyCount),
        selfAwareness: 60 + Math.min(25, historyCount * 2),
        selfRegulation: 55 + Math.min(20, sessionCount * 3),
        empathy: 70,
        socialSkills: 65,
        breakdown: [
          { skill: 'Self-Awareness', score: 60 + Math.min(25, historyCount * 2), strengths: ['Regular self-reflection'], improvements: ['Try voice analysis for deeper insights'] },
          { skill: 'Self-Regulation', score: 55 + Math.min(20, sessionCount * 3), strengths: ['Consistent tracking'], improvements: ['Practice emotional regulation techniques'] },
        ],
      },
      comparisons: { avgUser: [], ageGroup: [], timeOfDay: [], seasonal: [] },
    };

    const experimentId = `insights_${Date.now()}`;
    await prisma.labExperiment.create({
      data: {
        experimentId,
        experimentType: 'emotion-insights',
        userId,
        output: { insights },
        status: 'completed',
        completedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, insights });
  } catch (error: any) {
    console.error('Generate insights error:', error);
    return NextResponse.json({ message: 'Failed to generate insights' }, { status: 500 });
  }
}
