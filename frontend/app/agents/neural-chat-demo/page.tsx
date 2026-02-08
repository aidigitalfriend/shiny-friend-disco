'use client';

import UniversalAgentChat from '../../../components/UniversalAgentChat';
import { getAgentConfig } from '../agent-registry';

const agentConfig = getAgentConfig('neural-demo')!;

export default function NeuralChatDemoPage() {
  return <UniversalAgentChat agent={agentConfig} />;
}
