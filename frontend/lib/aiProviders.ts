import type { AIProvider } from '../app/agents/agent-registry';

export interface ProviderModelOption {
  provider: AIProvider;
  label: string;
  models: {
    value: string;
    label: string;
  }[];
}

// ============================================================================
// AGENT-SPECIFIC AI PROVIDER OPTIONS (USER-FACING)
// ============================================================================
// Users see SIMPLE options - backend handles model fallback automatically:
// 1. [Agent Name] - Anthropic Claude (Character/Personality AI)
// 2. Maula AI - Mistral (Platform Branding)
// 3. Image Generator - OpenAI (Best for image generation/vision)
// 4. Code Builder - Cerebras (Fastest for code)
// 5. Fast Response - Groq (Ultra-fast inference)
// 6. Planner - xAI Grok (Strategic planning)
// 7. Research Helper - xAI Grok (Deep analysis & search)
//
// FALLBACK LOGIC (handled in backend):
// - When a model fails (rate limit, overloaded, etc.), system tries next model
// - Failed models are cached for 5 minutes to avoid repeated failures
// - Each provider cycles through all available models until one succeeds
// - 32K max tokens maintained across all providers
// ============================================================================

// Helper to create standard agent options with agent-specific name
// Users only see ONE default model per provider - backend handles fallbacks
function createAgentOptions(agentName: string): ProviderModelOption[] {
  return [
    // 1. Agent Character - Anthropic Claude
    {
      provider: 'anthropic',
      label: agentName,
      models: [
        { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
      ],
    },
    // 2. Maula AI - Mistral
    {
      provider: 'mistral',
      label: 'Maula AI',
      models: [
        { value: 'mistral-large-latest', label: 'Mistral Large' },
      ],
    },
    // 3. Image Generator - OpenAI
    {
      provider: 'openai',
      label: 'Image Generator',
      models: [
        { value: 'gpt-4o', label: 'GPT-4o' },
      ],
    },
    // 4. Code Builder - Cerebras
    {
      provider: 'cerebras',
      label: 'Code Builder',
      models: [
        { value: 'llama-3.3-70b', label: 'Llama 3.3 70B' },
      ],
    },
    // 5. Fast Response - Groq
    {
      provider: 'groq',
      label: 'Fast Response',
      models: [
        { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' },
      ],
    },
    // 6. Planner - xAI Grok
    {
      provider: 'xai',
      label: 'Planner',
      models: [
        { value: 'grok-2-latest', label: 'Grok 2' },
      ],
    },
    // 7. Research Helper - xAI Grok
    {
      provider: 'xai',
      label: 'Research Helper',
      models: [
        { value: 'grok-2-latest', label: 'Grok 2' },
      ],
    },
  ];
}

// ============================================================================
// 1. EINSTEIN - Theoretical Physicist (Education)
// ============================================================================
const EINSTEIN_OPTIONS = createAgentOptions('Albert Einstein');

// ============================================================================
// 2. CHESS PLAYER - Strategic Thinker (Business)
// ============================================================================
const CHESS_PLAYER_OPTIONS = createAgentOptions('Chess Player');

// ============================================================================
// 3. COMEDY KING - Humor & Entertainment
// ============================================================================
const COMEDY_KING_OPTIONS = createAgentOptions('Comedy King');

// ============================================================================
// 4. DRAMA QUEEN - Emotional Expression (Entertainment)
// ============================================================================
const DRAMA_QUEEN_OPTIONS = createAgentOptions('Drama Queen');

// ============================================================================
// 5. LAZY PAWN - Casual & Relaxed (Entertainment)
// ============================================================================
const LAZY_PAWN_OPTIONS = createAgentOptions('Lazy Pawn');

// ============================================================================
// 6. KNIGHT LOGIC - Problem Solver (Business)
// ============================================================================
const KNIGHT_LOGIC_OPTIONS = createAgentOptions('Knight Logic');

// ============================================================================
// 7. ROOK JOKEY - Direct Communication (Companion)
// ============================================================================
const ROOK_JOKEY_OPTIONS = createAgentOptions('Rook Jokey');

// ============================================================================
// 8. BISHOP BURGER - Culinary Arts (Home & Lifestyle)
// ============================================================================
const BISHOP_BURGER_OPTIONS = createAgentOptions('Bishop Burger');

// ============================================================================
// 9. EMMA EMOTIONAL - Emotional Intelligence (Health & Wellness)
// ============================================================================
const EMMA_EMOTIONAL_OPTIONS = createAgentOptions('Emma Emotional');

// ============================================================================
// 10. JULIE GIRLFRIEND - Companion & Chat
// ============================================================================
const JULIE_GIRLFRIEND_OPTIONS = createAgentOptions('Julie Girlfriend');

// ============================================================================
// 11. MRS BOSS - Leadership & Management (Business)
// ============================================================================
const MRS_BOSS_OPTIONS = createAgentOptions('Mrs Boss');

// ============================================================================
// 12. PROFESSOR ASTROLOGY - Mysticism (Entertainment)
// ============================================================================
const PROFESSOR_ASTROLOGY_OPTIONS = createAgentOptions('Professor Astrology');

// ============================================================================
// 13. NID GAMING - Gaming Expert (Entertainment)
// ============================================================================
const NID_GAMING_OPTIONS = createAgentOptions('Nid Gaming');

// ============================================================================
// 14. CHEF BIEW - Cooking Expert (Home & Lifestyle)
// ============================================================================
const CHEF_BIEW_OPTIONS = createAgentOptions('Chef Biew');

// ============================================================================
// 15. BEN SEGA - Retro Gaming (Entertainment)
// ============================================================================
const BEN_SEGA_OPTIONS = createAgentOptions('Ben Sega');

// ============================================================================
// 16. TECH WIZARD - Technology Expert (Technology)
// ============================================================================
const TECH_WIZARD_OPTIONS = createAgentOptions('Tech Wizard');

// ============================================================================
// 17. FITNESS GURU - Health & Fitness (Health & Wellness)
// ============================================================================
const FITNESS_GURU_OPTIONS = createAgentOptions('Fitness Guru');

// ============================================================================
// 18. TRAVEL BUDDY - Travel Expert (Home & Lifestyle)
// ============================================================================
const TRAVEL_BUDDY_OPTIONS = createAgentOptions('Travel Buddy');

// ============================================================================
// GET AGENT-SPECIFIC PROVIDER OPTIONS
// ============================================================================
export function getAgentProviderOptions(agentId: string): ProviderModelOption[] {
  switch (agentId) {
    // Education & Science
    case 'einstein':
      return EINSTEIN_OPTIONS;
    
    // Business & Strategy
    case 'chess-player':
      return CHESS_PLAYER_OPTIONS;
    case 'knight-logic':
      return KNIGHT_LOGIC_OPTIONS;
    case 'mrs-boss':
      return MRS_BOSS_OPTIONS;
    
    // Entertainment & Humor
    case 'comedy-king':
      return COMEDY_KING_OPTIONS;
    case 'drama-queen':
      return DRAMA_QUEEN_OPTIONS;
    case 'lazy-pawn':
      return LAZY_PAWN_OPTIONS;
    case 'rook-jokey':
      return ROOK_JOKEY_OPTIONS;
    case 'professor-astrology':
      return PROFESSOR_ASTROLOGY_OPTIONS;
    
    // Gaming
    case 'nid-gaming':
      return NID_GAMING_OPTIONS;
    case 'ben-sega':
      return BEN_SEGA_OPTIONS;
    
    // Companions
    case 'emma-emotional':
      return EMMA_EMOTIONAL_OPTIONS;
    case 'julie-girlfriend':
      return JULIE_GIRLFRIEND_OPTIONS;
    
    // Home & Lifestyle
    case 'bishop-burger':
      return BISHOP_BURGER_OPTIONS;
    case 'chef-biew':
      return CHEF_BIEW_OPTIONS;
    case 'travel-buddy':
      return TRAVEL_BUDDY_OPTIONS;
    
    // Technology
    case 'tech-wizard':
      return TECH_WIZARD_OPTIONS;
    
    // Health & Wellness
    case 'fitness-guru':
      return FITNESS_GURU_OPTIONS;
    
    // Default fallback
    default:
      return PROVIDER_MODEL_OPTIONS;
  }
}

// ============================================================================
// GET AGENT-SPECIFIC CANVAS PROVIDER OPTIONS
// ============================================================================
// For Canvas Build - xAI primary for code generation
// Order: xAI (default) → Anthropic (best code) → Cerebras (fast) → Gemini
// User-friendly names - no technical AI brand names exposed
// ============================================================================
export function getAgentCanvasProviders(agentId: string, agentName?: string): Record<string, { name: string; models: { id: string; name: string }[] }> {
  return {
    // 1. Grok - xAI (default, great for planning & reasoning)
    xai: {
      name: '🧠 Planner',
      models: [
        { id: 'auto', name: 'Auto (Best Available)' },
      ],
    },
    // 2. Anthropic - Claude (best code quality) 🔒 Pro
    anthropic: {
      name: '✨ Smart Code',
      models: [
        { id: 'auto', name: 'Auto (Best Available)' },
      ],
    },
    // 3. Code Builder - Cerebras (fastest for code generation) 🔒 Pro
    cerebras: {
      name: '⚡ Fast Code',
      models: [
        { id: 'auto', name: 'Auto (Best Available)' },
      ],
    },
    // 4. Gemini - Google (multimodal, good for UI) 🔒 Pro
    gemini: {
      name: '🎨 Designer',
      models: [
        { id: 'auto', name: 'Auto (Best Available)' },
      ],
    },
  };
}

// Canvas Build default provider is Anthropic (best quality code generation)
export function getCanvasDefaultProvider(): string {
  return 'anthropic';
}

// Canvas Build default model is auto (let backend pick best)
export function getCanvasDefaultModel(): string {
  return 'auto';
}

// ============================================================================
// HELPER: Get Agent Display Name
// ============================================================================
export function getAgentDisplayName(agentId: string): string {
  const names: Record<string, string> = {
    'einstein': 'Albert Einstein',
    'chess-player': 'Chess Player',
    'comedy-king': 'Comedy King',
    'drama-queen': 'Drama Queen',
    'lazy-pawn': 'Lazy Pawn',
    'knight-logic': 'Knight Logic',
    'rook-jokey': 'Rook Jokey',
    'bishop-burger': 'Bishop Burger',
    'emma-emotional': 'Emma Emotional',
    'julie-girlfriend': 'Julie Girlfriend',
    'mrs-boss': 'Mrs Boss',
    'professor-astrology': 'Professor Astrology',
    'nid-gaming': 'Nid Gaming',
    'chef-biew': 'Chef Biew',
    'ben-sega': 'Ben Sega',
    'tech-wizard': 'Tech Wizard',
    'fitness-guru': 'Fitness Guru',
    'travel-buddy': 'Travel Buddy',
  };
  return names[agentId] || 'AI Assistant';
}



// ============================================================================
// DEFAULT USER-FRIENDLY AI OPTIONS (Fallback for unknown agents)
// ============================================================================
// Users see SIMPLE options - backend handles model fallback automatically
// ============================================================================
export const PROVIDER_MODEL_OPTIONS: ProviderModelOption[] = [
  // 1. AI Agent Chat - OpenAI (best for conversation & roleplay)
  {
    provider: 'openai',
    label: 'AI Agent',
    models: [
      { value: 'gpt-4o', label: 'GPT-4o' },
    ],
  },
  // 2. Maula AI - Mistral
  {
    provider: 'mistral',
    label: 'Maula AI',
    models: [
      { value: 'mistral-large-latest', label: 'Mistral Large' },
    ],
  },
  // 3. xAI Grok - Research & Planning
  {
    provider: 'xai',
    label: 'Grok AI',
    models: [
      { value: 'grok-3', label: 'Grok 3' },
    ],
  },
  // 4. Fast Response - Groq
  {
    provider: 'groq',
    label: 'Fast Response',
    models: [
      { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' },
    ],
  },
  // 5. Code Builder - Cerebras
  {
    provider: 'cerebras',
    label: 'Code Builder',
    models: [
      { value: 'llama-3.3-70b', label: 'Llama 3.3 70B' },
    ],
  },
];

// ============================================================================
// LEGACY PROVIDER OPTIONS (for backend/admin use only)
// ============================================================================
export const LEGACY_PROVIDER_OPTIONS: ProviderModelOption[] = [
  {
    provider: 'openai',
    label: 'OpenAI',
    models: [
      { value: 'gpt-4o', label: 'GPT-4o' },
      { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    ],
  },
  {
    provider: 'anthropic',
    label: 'Anthropic',
    models: [
      { value: 'claude-3-5-haiku-20241022', label: 'Claude Haiku' },
    ],
  },
  {
    provider: 'mistral',
    label: 'Mistral',
    models: [
      { value: 'mistral-small-latest', label: 'Mistral Small' },
      { value: 'mistral-large-latest', label: 'Mistral Large' },
    ],
  },
  {
    provider: 'groq',
    label: 'Groq',
    models: [
      { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' },
      { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B' },
    ],
  },
  {
    provider: 'cerebras',
    label: 'Cerebras',
    models: [
      { value: 'llama-3.3-70b', label: 'Llama 3.3 70B' },
    ],
  },
  {
    provider: 'xai',
    label: 'xAI',
    models: [
      { value: 'grok-3', label: 'Grok 3' },
    ],
  },
  {
    provider: 'gemini',
    label: 'Google',
    models: [
      { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    ],
  },
];
