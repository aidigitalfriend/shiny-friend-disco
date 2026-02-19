import { NextResponse } from 'next/server';

export async function GET() {
  const templates = [
    {
      id: 'heros-journey',
      name: "Hero's Journey",
      description: 'Classic monomyth structure following a hero through transformation',
      genre: 'fantasy',
      structure: [
        { act: 'Act 1: Departure', chapters: ['The Ordinary World', 'The Call to Adventure', 'Crossing the Threshold'], keyEvents: ['Hero introduced', 'Inciting incident', 'Point of no return'], characterDevelopment: ['Establish normal life', 'Show reluctance', 'Commit to journey'] },
        { act: 'Act 2: Initiation', chapters: ['Tests & Allies', 'The Ordeal', 'The Reward'], keyEvents: ['Meet mentor', 'Face greatest fear', 'Gain wisdom'], characterDevelopment: ['Build relationships', 'Show growth', 'Transform beliefs'] },
        { act: 'Act 3: Return', chapters: ['The Road Back', 'Resurrection', 'Return with Elixir'], keyEvents: ['Chase/pursuit', 'Final test', 'Resolution'], characterDevelopment: ['Apply lessons', 'Ultimate sacrifice', 'Share wisdom'] },
      ],
      characters: [
        { role: 'Protagonist', archetype: 'The Hero', traits: ['brave', 'determined', 'flawed'], relationships: ['mentor', 'ally', 'love interest'] },
        { role: 'Mentor', archetype: 'The Sage', traits: ['wise', 'experienced', 'mysterious'], relationships: ['hero'] },
        { role: 'Antagonist', archetype: 'The Shadow', traits: ['powerful', 'cunning', 'motivated'], relationships: ['hero'] },
      ],
      prompts: ['A young farmhand discovers a magical artifact...', 'An outcast receives a mysterious summons...'],
      tags: ['classic', 'adventure', 'transformation'],
      difficulty: 'beginner',
      estimatedChapters: 9,
      popularity: 95,
    },
    {
      id: 'mystery-whodunit',
      name: 'Classic Whodunit',
      description: 'A detective investigates a crime with multiple suspects',
      genre: 'mystery',
      structure: [
        { act: 'Act 1: The Crime', chapters: ['Discovery', 'Initial Investigation', 'First Suspect'], keyEvents: ['Crime discovered', 'Clues gathered', 'Red herring introduced'], characterDevelopment: ['Establish detective', 'Show method', 'Meet suspects'] },
        { act: 'Act 2: Investigation', chapters: ['Deepening Mystery', 'Second Crime', 'The Twist'], keyEvents: ['Evidence contradicts', 'Stakes raised', 'Key revelation'], characterDevelopment: ['Detective challenged', 'Suspects develop', 'Alliances shift'] },
        { act: 'Act 3: Resolution', chapters: ['The Reveal', 'Confrontation', 'Justice'], keyEvents: ['Truth uncovered', 'Culprit confronted', 'Order restored'], characterDevelopment: ['Detective proves theory', 'Culprit exposed', 'Loose ends tied'] },
      ],
      characters: [
        { role: 'Detective', archetype: 'The Investigator', traits: ['observant', 'logical', 'persistent'], relationships: ['partner', 'suspect'] },
        { role: 'Suspect', archetype: 'The Trickster', traits: ['deceptive', 'motivated', 'complex'], relationships: ['victim', 'detective'] },
      ],
      prompts: ['A locked room murder in a luxury hotel...', 'A renowned art collector is found dead...'],
      tags: ['detective', 'puzzle', 'suspense'],
      difficulty: 'intermediate',
      estimatedChapters: 9,
      popularity: 88,
    },
    {
      id: 'romance-arc',
      name: 'Romance Arc',
      description: 'Two characters find love through conflict and connection',
      genre: 'romance',
      structure: [
        { act: 'Act 1: Meeting', chapters: ['First Encounter', 'The Spark', 'Growing Connection'], keyEvents: ['Meet-cute', 'Chemistry builds', 'Vulnerability shown'], characterDevelopment: ['Establish both leads', 'Show attraction', 'Reveal backstory'] },
        { act: 'Act 2: Conflict', chapters: ['The Obstacle', 'Misunderstanding', 'Separation'], keyEvents: ['External threat', 'Trust broken', 'Forced apart'], characterDevelopment: ['Test relationship', 'Face fears', 'Grow individually'] },
        { act: 'Act 3: Resolution', chapters: ['Grand Gesture', 'Reconciliation', 'Happy Ending'], keyEvents: ['Act of love', 'Forgiveness', 'Commitment'], characterDevelopment: ['Overcome flaws', 'Choose love', 'Transform together'] },
      ],
      characters: [
        { role: 'Lead 1', archetype: 'The Lover', traits: ['passionate', 'guarded', 'kind'], relationships: ['lead 2', 'confidant'] },
        { role: 'Lead 2', archetype: 'The Lover', traits: ['charming', 'wounded', 'brave'], relationships: ['lead 1', 'rival'] },
      ],
      prompts: ['Two rival bakery owners in a small town...', 'A second-chance romance at a reunion...'],
      tags: ['love', 'relationships', 'emotional'],
      difficulty: 'beginner',
      estimatedChapters: 9,
      popularity: 82,
    },
    {
      id: 'scifi-first-contact',
      name: 'First Contact',
      description: 'Humanity encounters alien intelligence for the first time',
      genre: 'sci-fi',
      structure: [
        { act: 'Act 1: Discovery', chapters: ['The Signal', 'First Response', 'The World Reacts'], keyEvents: ['Signal detected', 'Communication attempt', 'Global impact'], characterDevelopment: ['Introduce scientist', 'Show expertise', 'Personal stakes'] },
        { act: 'Act 2: Contact', chapters: ['Meeting', 'Cultural Exchange', 'The Crisis'], keyEvents: ['First meeting', 'Understanding grows', 'Conflict emerges'], characterDevelopment: ['Challenge assumptions', 'Build trust', 'Face ethical dilemma'] },
        { act: 'Act 3: Resolution', chapters: ['The Decision', 'New Dawn'], keyEvents: ['Crucial choice', 'Consequences'], characterDevelopment: ['Ultimate test', 'Transformed perspective'] },
      ],
      characters: [
        { role: 'Scientist', archetype: 'The Explorer', traits: ['curious', 'brilliant', 'isolated'], relationships: ['alien', 'military'] },
      ],
      prompts: ['A deep space signal changes everything...', 'An alien ship appears over a small town...'],
      tags: ['alien', 'space', 'philosophical'],
      difficulty: 'advanced',
      estimatedChapters: 8,
      popularity: 75,
    },
  ];

  return NextResponse.json({ templates });
}
