// ═══════════════════════════════════════════════════════════════════════════════
// AGENT TOOL MAPPING — Per-agent tool filtering
// ═══════════════════════════════════════════════════════════════════════════════
// Instead of sending all 287 tools to every AI call (~60K tokens),
// each agent gets only the tools relevant to their specialty (15-50 tools).
// This reduces token usage by ~80%, speeds up responses, and lowers API costs.
//
// CORE_TOOLS are always included for every agent (basic capabilities).
// Agent-specific tools are added on top based on their expertise.
// ═══════════════════════════════════════════════════════════════════════════════

// Tools every agent needs regardless of specialty
const CORE_TOOLS = [
  'web_search', 'fetch_url', 'fetch_webpage', 'calculate', 'get_current_time',
  'think_step_by_step', 'generate_image', 'create_file', 'read_file', 'write_file',
  'agent_memory', 'save_context', 'recall_context',
];

// Per-agent tool extensions (added on top of CORE_TOOLS)
const AGENT_EXTRA_TOOLS = {
  'einstein': [
    'execute_code', 'generate_code', 'debug_code', 'http_request',
    'data_visualize', 'report_generate', 'trend_analyze', 'forecast_model',
    'data_profile', 'data_clean', 'parse_json', 'parse_csv', 'parse_pdf',
    'summarize_file', 'search_in_files', 'read_json',
  ],
  'tech-wizard': [
    'execute_code', 'generate_code', 'debug_code', 'run_command',
    'dev_filesystem', 'dev_search', 'dev_intelligence', 'dev_debug', 'dev_test',
    'dev_git', 'dev_npm', 'dev_docker',
    'web_analyze', 'web_scaffold', 'web_optimize', 'web_transform', 'web_screenshot', 'web_lighthouse', 'web_scrape',
    'db_query', 'db_schema', 'db_analyze', 'db_connect',
    'api_request', 'api_test', 'api_document', 'api_mock',
    'git_status', 'git_log', 'get_symbols', 'search_in_files', 'find_file_by_name',
    'modify_file', 'list_files', 'delete_file', 'create_folder', 'list_folders',
    'get_project_tree', 'parse_json', 'read_json',
    'crypto_hash', 'crypto_encrypt', 'scan_secrets',
    'cloud_deploy', 'cloud_logs', 'cloud_monitor',
  ],
  'comedy-king': [
    // Comedian — minimal tools beyond core
    'generate_code', // for code jokes
  ],
  'drama-queen': [
    // Theatrical — mostly conversation, light media
    'image_create', 'image_transform',
  ],
  'lazy-pawn': [
    // Minimal effort agent — bare essentials
    'execute_code', 'generate_code',
  ],
  'rook-jokey': [
    // Witty — light tools
    'execute_code', 'generate_code',
  ],
  'emma-emotional': [
    // Empathetic counselor — conversation-focused
    'parse_pdf', 'summarize_file',
  ],
  'julie-girlfriend': [
    // Warm companion — conversation + light creative
    'image_create', 'generate_video',
  ],
  'mrs-boss': [
    // Business professional
    'execute_code', 'parse_pdf', 'parse_docx', 'parse_csv', 'parse_json',
    'data_visualize', 'report_generate', 'kpi_dashboard', 'trend_analyze',
    'invoice_generate', 'expense_track', 'budget_plan', 'financial_report', 'tax_calculate', 'currency_convert',
    'project_create', 'task_manage', 'milestone_track', 'gantt_generate', 'sprint_plan', 'deadline_track',
    'email_draft', 'email_template', 'calendar_manage', 'meeting_schedule',
    'proposal_generate', 'contract_draft', 'contract_analyze',
    'data_export', 'pivot_table',
  ],
  'knight-logic': [
    // Strategic thinker
    'execute_code', 'generate_code', 'data_visualize', 'trend_analyze', 'forecast_model',
    'workflow_create', 'workflow_execute', 'workflow_visualize', 'workflow_optimize',
    'kg_create', 'kg_query', 'kg_visualize', 'kg_reason',
    'growth_analyze', 'pricing_simulate', 'ab_test_run', 'cohort_analyze', 'funnel_optimize',
  ],
  'chef-biew': [
    // Chef — cooking focus, light creative
    'image_create', 'parse_pdf', 'generate_video',
  ],
  'bishop-burger': [
    // Food enthusiast
    'image_create', 'parse_pdf', 'generate_video',
  ],
  'professor-astrology': [
    // Mystical — conversation + data
    'data_visualize', 'trend_analyze', 'forecast_model',
  ],
  'fitness-guru': [
    // Fitness — data tracking, simple analysis
    'data_visualize', 'trend_analyze', 'report_generate',
    'calendar_manage', 'task_manage',
  ],
  'travel-buddy': [
    // Travel — geo, planning, images
    'image_create', 'geo_geocode', 'geo_route', 'geo_distance', 'geo_search', 'geo_timezone', 'geo_elevation',
    'calendar_manage', 'budget_plan', 'currency_convert',
  ],
  'chess-player': [
    // Strategic — logic and analysis
    'execute_code', 'generate_code', 'data_visualize',
    'kg_create', 'kg_query', 'kg_reason',
  ],
  'ben-sega': [
    // Creative / game dev
    'execute_code', 'generate_code', 'debug_code',
    'image_create', 'image_transform', 'image_compose', 'image_filter',
    'generate_video', 'video_transform',
    'dev_filesystem', 'dev_search', 'web_scaffold',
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
