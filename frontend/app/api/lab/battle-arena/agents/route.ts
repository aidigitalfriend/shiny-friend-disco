import { NextResponse } from 'next/server';

// Returns list of AI agents available for battle
export async function GET() {
  const agents = [
    {
      id: 'gpt-4',
      name: 'Alpha',
      type: 'analytical',
      level: 85,
      skills: { creativity: 90, logic: 95, speed: 70, accuracy: 92, adaptability: 88 },
      specialty: 'Deep reasoning & analysis',
      avatar: '🤖',
      stats: { battlesTotal: 0, battlesWon: 0, winRate: 0, averageScore: 0, highestScore: 0, ranking: 1 },
    },
    {
      id: 'claude-3',
      name: 'Nova',
      type: 'creative',
      level: 88,
      skills: { creativity: 95, logic: 90, speed: 75, accuracy: 93, adaptability: 91 },
      specialty: 'Creative writing & nuanced thinking',
      avatar: '🧠',
      stats: { battlesTotal: 0, battlesWon: 0, winRate: 0, averageScore: 0, highestScore: 0, ranking: 2 },
    },
    {
      id: 'gemini',
      name: 'Quantum',
      type: 'strategic',
      level: 82,
      skills: { creativity: 85, logic: 88, speed: 90, accuracy: 87, adaptability: 86 },
      specialty: 'Multimodal intelligence',
      avatar: '✨',
      stats: { battlesTotal: 0, battlesWon: 0, winRate: 0, averageScore: 0, highestScore: 0, ranking: 3 },
    },
    {
      id: 'mistral',
      name: 'Pulse',
      type: 'conversational',
      level: 78,
      skills: { creativity: 80, logic: 82, speed: 95, accuracy: 80, adaptability: 84 },
      specialty: 'Speed-optimized responses',
      avatar: '⚡',
      stats: { battlesTotal: 0, battlesWon: 0, winRate: 0, averageScore: 0, highestScore: 0, ranking: 4 },
    },
    {
      id: 'llama-3',
      name: 'Titan',
      type: 'analytical',
      level: 80,
      skills: { creativity: 82, logic: 86, speed: 92, accuracy: 84, adaptability: 80 },
      specialty: 'Open-source powerhouse',
      avatar: '🦙',
      stats: { battlesTotal: 0, battlesWon: 0, winRate: 0, averageScore: 0, highestScore: 0, ranking: 5 },
    },
    {
      id: 'cohere',
      name: 'Echo',
      type: 'conversational',
      level: 75,
      skills: { creativity: 78, logic: 80, speed: 85, accuracy: 82, adaptability: 79 },
      specialty: 'Natural dialogue & understanding',
      avatar: '🔊',
      stats: { battlesTotal: 0, battlesWon: 0, winRate: 0, averageScore: 0, highestScore: 0, ranking: 6 },
    },
  ];

  return NextResponse.json({ agents });
}
