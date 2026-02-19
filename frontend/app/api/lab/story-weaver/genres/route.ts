import { NextResponse } from 'next/server';

export async function GET() {
  const genres = [
    {
      id: 'fantasy',
      name: 'Fantasy',
      description: 'Stories set in magical worlds with supernatural elements',
      subgenres: ['High Fantasy', 'Urban Fantasy', 'Dark Fantasy', 'Fairy Tale', 'Mythic Fantasy'],
      characteristics: ['Magic systems', 'Mythical creatures', 'Epic quests', 'World-building', 'Good vs Evil'],
      examples: ['Lord of the Rings', 'Harry Potter', 'A Song of Ice and Fire'],
      popularTropes: ['Chosen one', 'Hidden heir', 'Ancient prophecy', 'Magic school', 'Dark lord'],
      writingTips: ['Build consistent magic rules', 'Create detailed worlds', 'Balance exposition with action'],
    },
    {
      id: 'sci-fi',
      name: 'Science Fiction',
      description: 'Speculative fiction exploring futuristic technology and science',
      subgenres: ['Space Opera', 'Cyberpunk', 'Hard Sci-Fi', 'Post-Apocalyptic', 'Time Travel'],
      characteristics: ['Advanced technology', 'Space exploration', 'AI & robots', 'Social commentary', 'Scientific concepts'],
      examples: ['Dune', 'Foundation', 'Neuromancer'],
      popularTropes: ['AI rebellion', 'First contact', 'Dystopian society', 'Time paradox', 'Virtual reality'],
      writingTips: ['Ground technology in real science', 'Focus on human impact', 'Explore ethical implications'],
    },
    {
      id: 'mystery',
      name: 'Mystery',
      description: 'Stories centered around solving a crime or puzzle',
      subgenres: ['Cozy Mystery', 'Noir', 'Police Procedural', 'Psychological Thriller', 'Legal Thriller'],
      characteristics: ['Clues & red herrings', 'Suspects', 'Plot twists', 'Logical deduction', 'Tension building'],
      examples: ['And Then There Were None', 'Gone Girl', 'The Girl with the Dragon Tattoo'],
      popularTropes: ['Locked room', 'Unreliable narrator', 'Red herring', 'The detective', 'Hidden identity'],
      writingTips: ['Plant clues fairly', 'Develop multiple suspects', 'Keep the reader guessing but satisfied'],
    },
    {
      id: 'romance',
      name: 'Romance',
      description: 'Stories focused on romantic relationships and love',
      subgenres: ['Contemporary', 'Historical', 'Paranormal', 'Romantic Comedy', 'Romantic Suspense'],
      characteristics: ['Emotional depth', 'Character chemistry', 'Conflict & resolution', 'HEA/HFN ending', 'Relationship development'],
      examples: ['Pride and Prejudice', 'The Notebook', 'Outlander'],
      popularTropes: ['Enemies to lovers', 'Second chance', 'Fake dating', 'Slow burn', 'Forbidden love'],
      writingTips: ['Develop both characters equally', 'Create genuine chemistry', 'Make obstacles meaningful'],
    },
    {
      id: 'horror',
      name: 'Horror',
      description: 'Stories designed to frighten and unsettle the reader',
      subgenres: ['Psychological Horror', 'Gothic', 'Cosmic Horror', 'Supernatural', 'Body Horror'],
      characteristics: ['Atmosphere & dread', 'Suspense', 'The unknown', 'Vulnerability', 'Isolation'],
      examples: ['The Shining', 'It', 'House of Leaves'],
      popularTropes: ['Haunted house', 'Ancient evil', 'Isolation', 'Unreliable perception', 'Cosmic dread'],
      writingTips: ['Build atmosphere slowly', 'What you don\'t show is scarier', 'Use sensory details'],
    },
    {
      id: 'adventure',
      name: 'Adventure',
      description: 'Action-packed stories of exploration and daring feats',
      subgenres: ['Action', 'Survival', 'Historical Adventure', 'Treasure Hunt', 'Exploration'],
      characteristics: ['Fast pacing', 'Physical challenges', 'Exotic locations', 'Brave protagonists', 'High stakes'],
      examples: ['Treasure Island', 'Indiana Jones', 'The Count of Monte Cristo'],
      popularTropes: ['Lost treasure', 'Race against time', 'Unlikely hero', 'Ancient map', 'Betrayal'],
      writingTips: ['Keep the pace moving', 'Raise stakes progressively', 'Make settings vivid and immersive'],
    },
  ];

  return NextResponse.json({ genres });
}
