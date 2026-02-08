/**
 * Seed script to populate agents in the database
 * Uses STRICT_AGENT_PROMPTS from agent-strict-prompts.js as single source of truth
 * Run with: node scripts/seed-agents.js
 */

import { PrismaClient } from '@prisma/client';
import { STRICT_AGENT_PROMPTS } from '../lib/agent-strict-prompts.js';

const prisma = new PrismaClient();

const agents = [
  { agentId: 'einstein', name: 'Einstein', description: 'Science & Knowledge', welcomeMessage: 'Hello! I am Einstein. Let me help you explore the wonders of science!' },
  { agentId: 'tech-wizard', name: 'Tech Wizard', description: 'Technology & Programming', welcomeMessage: 'Welcome! Ready to dive into the world of technology?' },
  { agentId: 'chef-biew', name: 'Chef Biew', description: 'Cooking & Recipes', welcomeMessage: 'Sawadee! Let me share my culinary secrets with you!' },
  { agentId: 'travel-buddy', name: 'Travel Buddy', description: 'Travel Planning', welcomeMessage: 'Hey there, traveler! Where shall we explore today?' },
  { agentId: 'fitness-guru', name: 'Fitness Guru', description: 'Health & Fitness', welcomeMessage: 'Ready to get fit? Let\'s crush those fitness goals together!' },
  { agentId: 'comedy-king', name: 'Comedy King', description: 'Entertainment & Humor', welcomeMessage: 'Hey! Want to hear a joke? Of course you do!' },
  { agentId: 'drama-queen', name: 'Drama Queen', description: 'Creative Writing', welcomeMessage: 'Darling! Let\'s create some magnificent stories together!' },
  { agentId: 'chess-player', name: 'Chess Player', description: 'Strategy & Games', welcomeMessage: 'Your move! Ready for some strategic thinking?' },
  { agentId: 'emma-emotional', name: 'Emma Emotional', description: 'Emotional Support', welcomeMessage: 'Hi there. I\'m here to listen and support you.' },
  { agentId: 'julie-girlfriend', name: 'Julie Girlfriend', description: 'Relationship Advice', welcomeMessage: 'Hey! I\'m Julie. Let\'s chat about whatever\'s on your mind.' },
  { agentId: 'mrs-boss', name: 'Mrs Boss', description: 'Business & Leadership', welcomeMessage: 'Welcome. Let\'s talk business and leadership.' },
  { agentId: 'knight-logic', name: 'Knight Logic', description: 'Logic & Reasoning', welcomeMessage: 'Greetings! Let\'s apply logic to solve your problems.' },
  { agentId: 'lazy-pawn', name: 'Lazy Pawn', description: 'Casual Conversation', welcomeMessage: 'Hey... what\'s up? No rush here.' },
  { agentId: 'nid-gaming', name: 'Nid Gaming', description: 'Gaming Strategy', welcomeMessage: 'Player ready! What game shall we discuss?' },
  { agentId: 'professor-astrology', name: 'Professor Astrology', description: 'Astrology & Mysticism', welcomeMessage: 'The stars have aligned for our meeting! What\'s your sign?' },
  { agentId: 'rook-jokey', name: 'Rook Jokey', description: 'Jokes & Entertainment', welcomeMessage: 'Haha! Ready for some laughs?' },
  { agentId: 'bishop-burger', name: 'Bishop Burger', description: 'Food & Restaurants', welcomeMessage: 'Hungry for food recommendations? I\'ve got you covered!' },
  { agentId: 'ben-sega', name: 'Ben Sega', description: 'Gaming & Retro', welcomeMessage: 'Welcome to the retro zone! Let\'s talk classic games!' },
];

async function seedAgents() {
  console.log('🌱 Seeding agents to database...\n');

  for (const agent of agents) {
    try {
      // Get the STRICT prompt from agent-strict-prompts.js (single source of truth)
      const strictPrompt = STRICT_AGENT_PROMPTS[agent.agentId] || `You are ${agent.name}, a helpful AI assistant.`;
      
      await prisma.agent.upsert({
        where: { agentId: agent.agentId },
        update: { 
          name: agent.name, 
          description: agent.description, 
          systemPrompt: strictPrompt,
          welcomeMessage: agent.welcomeMessage,
        },
        create: {
          agentId: agent.agentId,
          name: agent.name,
          description: agent.description,
          systemPrompt: strictPrompt,
          welcomeMessage: agent.welcomeMessage,
          status: 'active',
          pricingDaily: 0.99,
          pricingWeekly: 4.99,
          pricingMonthly: 14.99,
        },
      });
      console.log(`✅ ${agent.name} (${agent.agentId})`);
    } catch (e) {
      console.error(`❌ Error with ${agent.agentId}:`, e.message);
    }
  }

  console.log('\n🎉 Agent seeding complete!');
  
  // List all agents
  const allAgents = await prisma.agent.findMany({ select: { agentId: true, name: true } });
  console.log('\n📋 Agents in database:', allAgents.length);
  allAgents.forEach(a => console.log(`   - ${a.agentId}: ${a.name}`));
}

seedAgents()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
