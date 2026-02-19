import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { format, dateRange, analysisHistory, sessions } = await req.json();

    if (!format) {
      return NextResponse.json({ message: 'Format is required' }, { status: 400 });
    }

    const data = { analysisHistory: analysisHistory || [], sessions: sessions || [], exportDate: new Date().toISOString(), dateRange };

    if (format === 'json') {
      return new NextResponse(JSON.stringify(data, null, 2), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="emotion-analysis.json"`,
        },
      });
    }

    if (format === 'csv') {
      let csv = 'Timestamp,Source,Primary Emotion,Confidence,Intensity,Sentiment\n';
      for (const a of (analysisHistory || [])) {
        csv += `"${a.timestamp || ''}","${a.source || ''}","${a.primaryEmotion || ''}",${a.confidence || 0},${a.intensity || 0},"${a.sentiment?.label || ''}"\n`;
      }
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="emotion-analysis.csv"`,
        },
      });
    }

    // txt format
    let text = '=== Emotion Analysis Export ===\n\n';
    text += `Date: ${new Date().toLocaleDateString()}\n`;
    text += `Total Analyses: ${(analysisHistory || []).length}\n`;
    text += `Total Sessions: ${(sessions || []).length}\n\n`;

    for (const a of (analysisHistory || []).slice(0, 20)) {
      text += `--- ${a.timestamp || 'Unknown'} ---\n`;
      text += `Source: ${a.source || 'text'}\n`;
      text += `Primary Emotion: ${a.primaryEmotion || 'unknown'}\n`;
      text += `Confidence: ${((a.confidence || 0) * 100).toFixed(0)}%\n`;
      text += `Intensity: ${((a.intensity || 0) * 100).toFixed(0)}%\n\n`;
    }

    return new NextResponse(text, {
      headers: {
        'Content-Type': 'text/plain',
        'Content-Disposition': `attachment; filename="emotion-analysis.txt"`,
      },
    });
  } catch (error: any) {
    console.error('Export error:', error);
    return NextResponse.json({ message: 'Export failed' }, { status: 500 });
  }
}
