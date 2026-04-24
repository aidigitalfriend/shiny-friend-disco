// ═══════════════════════════════════════════════════════════════════════════════
// AGENT TOOL MAPPING — knight-logic
// This file contains ONLY this agent's own tool set.
// (Slimmed from the shared registry — do not add other agents' data here.)
// ═══════════════════════════════════════════════════════════════════════════════

// Tools every agent needs regardless of specialty
const CORE_TOOLS = [
  'web_search', 'fetch_url', 'fetch_webpage', 'calculate', 'get_current_time',
  'think_step_by_step', 'generate_image', 'create_file', 'read_file', 'write_file',
  'agent_memory', 'save_context', 'recall_context',
];

// This agent's extra tools (added on top of CORE_TOOLS)
const AGENT_EXTRA_TOOLS = {
  'knight-logic': [
    // Strategic thinker
    'execute_code', 'generate_code', 'data_visualize', 'trend_analyze', 'forecast_model',
    'workflow_create', 'workflow_execute', 'workflow_visualize', 'workflow_optimize',
    'kg_create', 'kg_query', 'kg_visualize', 'kg_reason',
    'growth_analyze', 'pricing_simulate', 'ab_test_run', 'cohort_analyze', 'funnel_optimize',
  ],
};

// Pre-computed tool sets per agent (built once at startup)
const _agentToolSets = new Map();

function _buildToolSet(agentId) {
  const extra = AGENT_EXTRA_TOOLS[agentId] || [];
  return new Set([...CORE_TOOLS, ...extra]);
}

/**
 * Get filtered TOOL_DEFINITIONS for a specific agent.
 * Falls back to full tool list for unknown agents.
 * @param {string|null} agentId - The agent slug (e.g. 'einstein', 'tech-wizard')
 * @param {Array} allTools - Full TOOL_DEFINITIONS array
 * @returns {Array} Filtered tool definitions
 */
export function getToolsForAgent(agentId, allTools) {
  if (!agentId) return allTools; // No agent specified → full catalog

  // Check if this agent has a mapping
  if (!AGENT_EXTRA_TOOLS[agentId] && !CORE_TOOLS.length) return allTools;

  // Get or build cached tool set
  if (!_agentToolSets.has(agentId)) {
    if (!AGENT_EXTRA_TOOLS[agentId]) {
      // Unknown agent — give them core tools + common utilities
      _agentToolSets.set(agentId, new Set([
        ...CORE_TOOLS,
        'execute_code', 'generate_code', 'parse_pdf', 'parse_csv', 'parse_json',
        'image_create', 'data_visualize', 'summarize_file',
      ]));
    } else {
      _agentToolSets.set(agentId, _buildToolSet(agentId));
    }
  }

  const toolSet = _agentToolSets.get(agentId);
  return allTools.filter(t => toolSet.has(t.name));
}

/**
 * Get tool count for a specific agent (for logging).
 */
export function getAgentToolCount(agentId) {
  if (!agentId || !_agentToolSets.has(agentId)) {
    const set = agentId ? _buildToolSet(agentId) : null;
    return set ? set.size : null;
  }
  return _agentToolSets.get(agentId).size;
}
