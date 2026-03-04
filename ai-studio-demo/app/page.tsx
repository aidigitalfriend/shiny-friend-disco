'use client';

import { useState, useEffect } from 'react';
import UniversalAgentChat from '@/components/UniversalAgentChat';
import type { AgentChatConfig } from '@/components/UniversalAgentChat';

const demoAgentConfig: AgentChatConfig = {
  id: 'ai-studio-demo',
  name: 'AI Studio Demo',
  icon: '✨',
  description: 'Free AI assistant demo — chat with multiple AI providers. No login required.',
  systemPrompt: `You are AI Studio Demo Assistant, a helpful and knowledgeable AI powered by One Last AI. You should:
- Be helpful, accurate, and conversational
- Assist with coding, writing, research, and creative tasks
- Provide clear explanations and examples
- Be friendly but professional
- Help users explore and learn new topics

IMPORTANT: This is a DEMO with limited features. If users ask about advanced features (voice chat, image generation, canvas builder, etc.), let them know these are available in the full version at onelastai.co.

You are a general-purpose assistant that can help with a wide variety of tasks.`,
};

export default function DemoPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-950">
        <div className="animate-pulse text-gray-400 text-lg">Loading AI Studio Demo...</div>
      </div>
    );
  }

  return <UniversalAgentChat config={demoAgentConfig} />;
}
