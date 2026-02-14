/**
 * AGENT INTELLIGENCE SERVICE
 * Phase 7 — Memory, Safety, UI Interaction, Agent Control, Editor Selection
 *
 * 5 consolidated tools, ~25 actions total:
 *   agent_memory    — save, get, clear, stats, search
 *   agent_safety    — request_approval, check_permission, validate_action, audit_log
 *   agent_ui        — show_message, show_warning, show_error, ask_user, show_toast, show_progress
 *   agent_control   — set_mode, get_state, cancel_task, plan_task, delegate_task, set_context
 *   editor_select   — get_selection, insert_at_cursor, replace_selection, get_cursor_position
 *
 * Golden Rule: A powerful editor API makes a powerful agent.
 * The LLM comes second.
 */

import AgentFile from '../models/AgentFile.js';

// ═══════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════

/**
 * Destructive actions that always require user approval
 */
const DESTRUCTIVE_ACTIONS = new Set([
  'delete_file',
  'delete_folder',
  'format_disk',
  'drop_database',
  'rm_rf',
  'git_force_push',
  'deploy_production',
  'reset_migrations',
  'truncate_table',
  'revoke_permissions',
  'uninstall_package',
  'overwrite_config',
]);

/**
 * Permission levels
 */
const PERMISSION_LEVELS = {
  read: 1,
  write: 2,
  execute: 3,
  admin: 4,
  destructive: 5,
};

/**
 * Agent mode definitions
 */
const AGENT_MODES = {
  chat: {
    name: 'chat',
    description: 'Conversational mode — answer questions, explain concepts',
    allowedTools: ['web_search', 'fetch_url', 'calculate', 'get_current_time'],
    restrictions: ['No file modifications', 'No code execution'],
  },
  dev: {
    name: 'dev',
    description: 'Development mode — full access to file, code, and dev tools',
    allowedTools: '*', // All tools
    restrictions: [],
  },
  review: {
    name: 'review',
    description: 'Code review mode — read-only analysis, suggestions only',
    allowedTools: [
      'read_file',
      'list_files',
      'list_folders',
      'analyze_code',
      'lint_code',
      'dev_intelligence',
      'web_analyze',
    ],
    restrictions: ['No file writes', 'No code execution', 'Suggestions only'],
  },
  plan: {
    name: 'plan',
    description: 'Planning mode — task breakdown, no execution',
    allowedTools: ['web_search', 'read_file', 'list_files', 'analyze_code'],
    restrictions: ['No modifications', 'Planning and analysis only'],
  },
  safe: {
    name: 'safe',
    description: 'Safe mode — read-only, all destructive actions blocked',
    allowedTools: [
      'read_file',
      'list_files',
      'list_folders',
      'web_search',
      'fetch_url',
      'calculate',
      'get_current_time',
      'analyze_code',
    ],
    restrictions: ['Read-only', 'No writes', 'No execution'],
  },
};

// ═══════════════════════════════════════════════════════════════════
// IN-MEMORY STATE STORES (per userId)
// ═══════════════════════════════════════════════════════════════════

/** Agent state per user session: { mode, context, tasks, ... } */
const agentStates = new Map();

/** Audit log per user session */
const auditLogs = new Map();

/** Pending approval requests per user session */
const pendingApprovals = new Map();

/** Editor state per user session (cursor, selection) */
const editorStates = new Map();

/**
 * Get or create agent state for a user
 */
function getOrCreateState(userId) {
  if (!agentStates.has(userId)) {
    agentStates.set(userId, {
      mode: 'dev',
      context: {},
      activeTasks: [],
      taskHistory: [],
      createdAt: new Date().toISOString(),
      lastActivity: new Date().toISOString(),
    });
  }
  const state = agentStates.get(userId);
  state.lastActivity = new Date().toISOString();
  return state;
}

/**
 * Append to audit log
 */
function appendAuditLog(userId, entry) {
  if (!auditLogs.has(userId)) {
    auditLogs.set(userId, []);
  }
  const log = auditLogs.get(userId);
  log.push({
    ...entry,
    timestamp: new Date().toISOString(),
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  });
  // Keep last 500 entries
  if (log.length > 500) {
    log.splice(0, log.length - 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// TOOL 1: agent_memory
// Actions: save, get, clear, stats, search
// ═══════════════════════════════════════════════════════════════════

export async function agentMemory(params, userId = 'default') {
  const action = params.action;
  const agentId = params.agentId || 'general';

  try {
    switch (action) {
      // ── save ──────────────────────────────────────────────────
      case 'save': {
        const key = params.key;
        const value = params.value || params.content;
        const tags = params.tags || [];
        const importance = params.importance || 5;

        if (!key || !value) {
          return { success: false, error: 'Missing required: key and value' };
        }

        const memoryData = {
          key,
          value,
          tags,
          importance,
          type: params.type || 'user_fact',
          timestamp: new Date().toISOString(),
          userId,
          agentId,
        };

        const memoryFile = new AgentFile({
          userId,
          agentId,
          filename: `memory-${key}.json`,
          folder: '/.memory',
          path: `/.memory/memory-${key}.json`,
          mimeType: 'application/json',
          size: JSON.stringify(memoryData).length,
          storageType: 'database',
          content: JSON.stringify(memoryData),
        });

        await AgentFile.findOneAndUpdate(
          { userId, path: `/.memory/memory-${key}.json` },
          memoryFile.toObject(),
          { upsert: true }
        );

        appendAuditLog(userId, {
          action: 'memory_save',
          key,
          tags,
          importance,
        });

        return {
          success: true,
          key,
          tags,
          importance,
          message: `Memory saved: "${key}"`,
        };
      }

      // ── get ───────────────────────────────────────────────────
      case 'get': {
        const key = params.key;
        const query = { userId, folder: '/.memory', isDeleted: false };

        if (key) {
          query.path = `/.memory/memory-${key}.json`;
        }

        const memories = await AgentFile.find(query);
        const results = memories
          .map((m) => {
            try {
              return JSON.parse(m.content);
            } catch {
              return { key: m.filename, value: m.content };
            }
          })
          .filter((m) => {
            if (!params.tags || params.tags.length === 0) return true;
            return params.tags.some((t) => m.tags?.includes(t));
          });

        return {
          success: true,
          memories: results,
          count: results.length,
          message: key
            ? `Found memory for key: "${key}"`
            : `Found ${results.length} memories`,
        };
      }

      // ── clear ─────────────────────────────────────────────────
      case 'clear': {
        const clearQuery = { userId, folder: '/.memory' };

        if (params.key) {
          clearQuery.path = `/.memory/memory-${params.key}.json`;
        }
        if (params.tags && params.tags.length > 0) {
          // Clear by tag — fetch, filter, delete matching
          const all = await AgentFile.find({
            userId,
            folder: '/.memory',
            isDeleted: false,
          });
          let cleared = 0;
          for (const m of all) {
            try {
              const data = JSON.parse(m.content);
              if (params.tags.some((t) => data.tags?.includes(t))) {
                await AgentFile.findByIdAndDelete(m._id);
                cleared++;
              }
            } catch {
              // Skip unparseable
            }
          }
          appendAuditLog(userId, {
            action: 'memory_clear',
            tags: params.tags,
            cleared,
          });
          return {
            success: true,
            cleared,
            message: `Cleared ${cleared} memories matching tags: ${params.tags.join(', ')}`,
          };
        }

        const result = await AgentFile.deleteMany(clearQuery);
        const cleared = result.deletedCount || 0;

        appendAuditLog(userId, {
          action: 'memory_clear',
          key: params.key || 'ALL',
          cleared,
        });

        return {
          success: true,
          cleared,
          message: params.key
            ? `Cleared memory: "${params.key}"`
            : `Cleared all ${cleared} memories`,
        };
      }

      // ── stats ─────────────────────────────────────────────────
      case 'stats': {
        const allMemories = await AgentFile.find({
          userId,
          folder: '/.memory',
          isDeleted: false,
        });

        const typeCount = {};
        const tagCount = {};
        let totalSize = 0;

        for (const m of allMemories) {
          totalSize += m.size || 0;
          try {
            const data = JSON.parse(m.content);
            const type = data.type || 'unknown';
            typeCount[type] = (typeCount[type] || 0) + 1;
            (data.tags || []).forEach((t) => {
              tagCount[t] = (tagCount[t] || 0) + 1;
            });
          } catch {
            typeCount['unparseable'] = (typeCount['unparseable'] || 0) + 1;
          }
        }

        return {
          success: true,
          totalMemories: allMemories.length,
          totalSizeBytes: totalSize,
          byType: typeCount,
          byTag: tagCount,
          message: `${allMemories.length} memories stored (${(totalSize / 1024).toFixed(1)} KB)`,
        };
      }

      // ── search ────────────────────────────────────────────────
      case 'search': {
        const searchQuery = params.query || params.keyword;
        if (!searchQuery) {
          return { success: false, error: 'Missing required: query' };
        }

        const allMemories = await AgentFile.find({
          userId,
          folder: '/.memory',
          isDeleted: false,
        });

        const queryLower = searchQuery.toLowerCase();
        const results = [];

        for (const m of allMemories) {
          try {
            const data = JSON.parse(m.content);
            const searchable = JSON.stringify(data).toLowerCase();
            if (searchable.includes(queryLower)) {
              results.push(data);
            }
          } catch {
            if (m.content?.toLowerCase().includes(queryLower)) {
              results.push({ key: m.filename, value: m.content });
            }
          }
        }

        return {
          success: true,
          query: searchQuery,
          results,
          count: results.length,
          message: `Found ${results.length} memories matching "${searchQuery}"`,
        };
      }

      default:
        return {
          success: false,
          error: `Unknown agent_memory action: "${action}". Valid: save, get, clear, stats, search`,
        };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// TOOL 2: agent_safety
// Actions: request_approval, check_permission, validate_action, audit_log
// ═══════════════════════════════════════════════════════════════════

export async function agentSafety(params, userId = 'default') {
  const action = params.action;

  try {
    switch (action) {
      // ── request_approval ──────────────────────────────────────
      case 'request_approval': {
        const targetAction = params.target_action;
        const reason = params.reason || 'No reason provided';
        const severity = params.severity || 'medium';

        if (!targetAction) {
          return { success: false, error: 'Missing required: target_action' };
        }

        const isDestructive = DESTRUCTIVE_ACTIONS.has(targetAction);
        const approvalId = `approval_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        // Store pending approval
        if (!pendingApprovals.has(userId)) {
          pendingApprovals.set(userId, new Map());
        }
        pendingApprovals.get(userId).set(approvalId, {
          id: approvalId,
          action: targetAction,
          reason,
          severity,
          isDestructive,
          status: 'pending',
          createdAt: new Date().toISOString(),
        });

        appendAuditLog(userId, {
          action: 'approval_requested',
          target: targetAction,
          severity,
          isDestructive,
          approvalId,
        });

        return {
          success: true,
          approvalId,
          status: 'pending',
          isDestructive,
          severity,
          message: isDestructive
            ? `⚠️ DESTRUCTIVE ACTION: "${targetAction}" requires explicit user approval. Reason: ${reason}`
            : `Approval requested for "${targetAction}". Reason: ${reason}`,
          requiresUserConfirmation: true,
          suggestedPrompt: `Do you approve: ${targetAction}? (Reason: ${reason})`,
        };
      }

      // ── check_permission ──────────────────────────────────────
      case 'check_permission': {
        const targetAction = params.target_action;
        if (!targetAction) {
          return { success: false, error: 'Missing required: target_action' };
        }

        const state = getOrCreateState(userId);
        const mode = AGENT_MODES[state.mode] || AGENT_MODES.dev;
        const isDestructive = DESTRUCTIVE_ACTIONS.has(targetAction);

        // Check if action is allowed in current mode
        let allowed = true;
        let reason = '';

        if (isDestructive && state.mode !== 'dev') {
          allowed = false;
          reason = `Destructive action "${targetAction}" is only allowed in dev mode (current: ${state.mode})`;
        } else if (mode.allowedTools !== '*') {
          // Check if the tool category is allowed
          const toolCategory = targetAction.split('_')[0];
          const isToolAllowed = mode.allowedTools.some(
            (t) => t === targetAction || t.startsWith(toolCategory)
          );
          if (!isToolAllowed) {
            allowed = false;
            reason = `Action "${targetAction}" is not allowed in ${state.mode} mode`;
          }
        }

        // Check mode restrictions
        const restrictions = mode.restrictions || [];

        appendAuditLog(userId, {
          action: 'permission_check',
          target: targetAction,
          allowed,
          mode: state.mode,
        });

        return {
          success: true,
          action: targetAction,
          allowed,
          isDestructive,
          currentMode: state.mode,
          restrictions,
          reason: allowed
            ? `Action "${targetAction}" is permitted in ${state.mode} mode`
            : reason,
        };
      }

      // ── validate_action ───────────────────────────────────────
      case 'validate_action': {
        const targetAction = params.target_action;
        const targetParams = params.target_params || {};

        if (!targetAction) {
          return { success: false, error: 'Missing required: target_action' };
        }

        const warnings = [];
        const blocked = [];
        const isDestructive = DESTRUCTIVE_ACTIONS.has(targetAction);

        // Check for dangerous patterns
        if (targetAction === 'execute_code') {
          const code = targetParams.code || '';
          if (/rm\s+-rf\s+\//.test(code)) {
            blocked.push('Blocked: rm -rf / detected — catastrophic delete');
          }
          if (/drop\s+database/i.test(code)) {
            blocked.push('Blocked: DROP DATABASE detected');
          }
          if (/:(){ :|:& };:/.test(code)) {
            blocked.push('Blocked: Fork bomb detected');
          }
          if (/curl.*\|.*sh/.test(code)) {
            warnings.push(
              'Warning: Piping curl output to shell — potential security risk'
            );
          }
          if (/eval\s*\(/.test(code)) {
            warnings.push('Warning: eval() usage detected');
          }
          if (/process\.env/.test(code)) {
            warnings.push('Warning: Accessing environment variables');
          }
        }

        if (
          targetAction === 'delete_file' ||
          targetAction === 'delete_folder'
        ) {
          const path = targetParams.path || targetParams.file || '';
          if (path === '/' || path === '~' || path === '*') {
            blocked.push(`Blocked: Cannot delete root/home path: "${path}"`);
          }
          if (/\.(env|key|pem|cert|secret)$/i.test(path)) {
            warnings.push(`Warning: Deleting sensitive file: ${path}`);
          }
        }

        if (targetAction === 'modify_file') {
          const path = targetParams.path || targetParams.file || '';
          if (/\.(env|config|secret|key|pem)$/i.test(path)) {
            warnings.push(`Warning: Modifying sensitive file: ${path}`);
          }
        }

        const safe = blocked.length === 0;

        appendAuditLog(userId, {
          action: 'action_validated',
          target: targetAction,
          safe,
          warnings: warnings.length,
          blocked: blocked.length,
        });

        return {
          success: true,
          action: targetAction,
          safe,
          isDestructive,
          warnings,
          blocked,
          message: safe
            ? warnings.length > 0
              ? `Action "${targetAction}" is allowed with ${warnings.length} warning(s)`
              : `Action "${targetAction}" is safe to execute`
            : `Action "${targetAction}" BLOCKED: ${blocked.join('; ')}`,
        };
      }

      // ── audit_log ─────────────────────────────────────────────
      case 'audit_log': {
        const logs = auditLogs.get(userId) || [];
        const limit = params.limit || 50;
        const filterAction = params.filter_action;

        let filtered = logs;
        if (filterAction) {
          filtered = logs.filter((l) => l.action === filterAction);
        }

        const recent = filtered.slice(-limit);

        return {
          success: true,
          logs: recent,
          totalEntries: logs.length,
          showing: recent.length,
          message: `Showing ${recent.length} of ${logs.length} audit log entries`,
        };
      }

      default:
        return {
          success: false,
          error: `Unknown agent_safety action: "${action}". Valid: request_approval, check_permission, validate_action, audit_log`,
        };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// TOOL 3: agent_ui
// Actions: show_message, show_warning, show_error, ask_user, show_toast, show_progress
// ═══════════════════════════════════════════════════════════════════

export async function agentUI(params, userId = 'default') {
  const action = params.action;

  try {
    switch (action) {
      // ── show_message ──────────────────────────────────────────
      case 'show_message': {
        const text = params.text || params.message;
        if (!text) return { success: false, error: 'Missing required: text' };

        return {
          success: true,
          type: 'message',
          text,
          title: params.title || 'Info',
          icon: 'info',
          dismissable: true,
          ui_event: 'show_notification',
          ui_payload: {
            type: 'info',
            title: params.title || 'Info',
            message: text,
            duration: params.duration || 5000,
          },
          message: text,
        };
      }

      // ── show_warning ──────────────────────────────────────────
      case 'show_warning': {
        const text = params.text || params.message;
        if (!text) return { success: false, error: 'Missing required: text' };

        appendAuditLog(userId, { action: 'warning_shown', text });

        return {
          success: true,
          type: 'warning',
          text,
          title: params.title || 'Warning',
          icon: 'warning',
          dismissable: true,
          ui_event: 'show_notification',
          ui_payload: {
            type: 'warning',
            title: params.title || '⚠️ Warning',
            message: text,
            duration: params.duration || 8000,
          },
          message: `⚠️ ${text}`,
        };
      }

      // ── show_error ────────────────────────────────────────────
      case 'show_error': {
        const text = params.text || params.message;
        if (!text) return { success: false, error: 'Missing required: text' };

        appendAuditLog(userId, { action: 'error_shown', text });

        return {
          success: true,
          type: 'error',
          text,
          title: params.title || 'Error',
          icon: 'error',
          dismissable: true,
          ui_event: 'show_notification',
          ui_payload: {
            type: 'error',
            title: params.title || '❌ Error',
            message: text,
            duration: params.duration || 0, // Errors stay until dismissed
          },
          message: `❌ ${text}`,
        };
      }

      // ── ask_user ──────────────────────────────────────────────
      case 'ask_user': {
        const question = params.question || params.text;
        if (!question)
          return { success: false, error: 'Missing required: question' };

        const options = params.options || [];
        const inputType =
          params.input_type || (options.length > 0 ? 'choice' : 'text');

        return {
          success: true,
          type: 'user_prompt',
          question,
          inputType,
          options,
          placeholder: params.placeholder || '',
          defaultValue: params.default_value || '',
          required: params.required !== false,
          ui_event: 'ask_user',
          ui_payload: {
            question,
            type: inputType,
            options,
            placeholder: params.placeholder || '',
            defaultValue: params.default_value || '',
          },
          message:
            options.length > 0
              ? `❓ ${question}\nOptions: ${options.join(', ')}`
              : `❓ ${question}`,
          requiresUserResponse: true,
        };
      }

      // ── show_toast ────────────────────────────────────────────
      case 'show_toast': {
        const text = params.text || params.message;
        if (!text) return { success: false, error: 'Missing required: text' };

        return {
          success: true,
          type: 'toast',
          text,
          severity: params.severity || 'info',
          position: params.position || 'bottom-right',
          duration: params.duration || 3000,
          ui_event: 'show_toast',
          ui_payload: {
            message: text,
            severity: params.severity || 'info',
            position: params.position || 'bottom-right',
            duration: params.duration || 3000,
          },
          message: text,
        };
      }

      // ── show_progress ─────────────────────────────────────────
      case 'show_progress': {
        const label = params.label || params.text || 'Processing...';
        const percent = params.percent ?? params.progress ?? -1; // -1 = indeterminate
        const taskId = params.task_id || `task_${Date.now()}`;

        return {
          success: true,
          type: 'progress',
          label,
          percent,
          taskId,
          indeterminate: percent < 0,
          ui_event: 'show_progress',
          ui_payload: {
            taskId,
            label,
            percent: percent < 0 ? null : percent,
            indeterminate: percent < 0,
          },
          message: percent >= 0 ? `⏳ ${label} (${percent}%)` : `⏳ ${label}`,
        };
      }

      default:
        return {
          success: false,
          error: `Unknown agent_ui action: "${action}". Valid: show_message, show_warning, show_error, ask_user, show_toast, show_progress`,
        };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// TOOL 4: agent_control
// Actions: set_mode, get_state, cancel_task, plan_task, delegate_task, set_context
// ═══════════════════════════════════════════════════════════════════

export async function agentControl(params, userId = 'default') {
  const action = params.action;

  try {
    switch (action) {
      // ── set_mode ──────────────────────────────────────────────
      case 'set_mode': {
        const mode = params.mode;
        if (!mode) return { success: false, error: 'Missing required: mode' };

        if (!AGENT_MODES[mode]) {
          return {
            success: false,
            error: `Unknown mode: "${mode}". Valid: ${Object.keys(AGENT_MODES).join(', ')}`,
          };
        }

        const state = getOrCreateState(userId);
        const previousMode = state.mode;
        state.mode = mode;

        appendAuditLog(userId, {
          action: 'mode_changed',
          from: previousMode,
          to: mode,
        });

        const modeInfo = AGENT_MODES[mode];
        return {
          success: true,
          previousMode,
          currentMode: mode,
          description: modeInfo.description,
          allowedTools:
            modeInfo.allowedTools === '*' ? 'All tools' : modeInfo.allowedTools,
          restrictions: modeInfo.restrictions,
          message: `Mode changed: ${previousMode} → ${mode}. ${modeInfo.description}`,
        };
      }

      // ── get_state ─────────────────────────────────────────────
      case 'get_state': {
        const state = getOrCreateState(userId);
        const modeInfo = AGENT_MODES[state.mode] || AGENT_MODES.dev;
        const pending = pendingApprovals.get(userId);
        const pendingCount = pending ? pending.size : 0;

        return {
          success: true,
          mode: state.mode,
          modeDescription: modeInfo.description,
          restrictions: modeInfo.restrictions,
          context: state.context,
          activeTasks: state.activeTasks.length,
          taskHistory: state.taskHistory.length,
          pendingApprovals: pendingCount,
          createdAt: state.createdAt,
          lastActivity: state.lastActivity,
          availableModes: Object.keys(AGENT_MODES),
          message: `Agent in "${state.mode}" mode. ${state.activeTasks.length} active tasks. ${pendingCount} pending approvals.`,
        };
      }

      // ── cancel_task ───────────────────────────────────────────
      case 'cancel_task': {
        const taskId = params.task_id;
        const state = getOrCreateState(userId);

        if (taskId) {
          const idx = state.activeTasks.findIndex((t) => t.id === taskId);
          if (idx === -1) {
            return {
              success: false,
              error: `Task not found: "${taskId}"`,
              activeTasks: state.activeTasks.map((t) => t.id),
            };
          }
          const cancelled = state.activeTasks.splice(idx, 1)[0];
          cancelled.status = 'cancelled';
          cancelled.cancelledAt = new Date().toISOString();
          state.taskHistory.push(cancelled);

          appendAuditLog(userId, { action: 'task_cancelled', taskId });
          return {
            success: true,
            cancelled,
            remainingTasks: state.activeTasks.length,
            message: `Task "${taskId}" cancelled`,
          };
        }

        // Cancel all
        const count = state.activeTasks.length;
        for (const task of state.activeTasks) {
          task.status = 'cancelled';
          task.cancelledAt = new Date().toISOString();
          state.taskHistory.push(task);
        }
        state.activeTasks = [];

        appendAuditLog(userId, { action: 'all_tasks_cancelled', count });
        return {
          success: true,
          cancelledCount: count,
          message: `All ${count} active tasks cancelled`,
        };
      }

      // ── plan_task ─────────────────────────────────────────────
      case 'plan_task': {
        const task = params.task;
        const context = params.context || '';
        if (!task) return { success: false, error: 'Missing required: task' };

        const state = getOrCreateState(userId);
        const taskId = `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        const taskPlan = {
          id: taskId,
          task,
          context,
          status: 'planned',
          createdAt: new Date().toISOString(),
          steps: [
            { step: 1, action: 'Analyze requirements', status: 'pending' },
            { step: 2, action: 'Break into subtasks', status: 'pending' },
            { step: 3, action: 'Execute sequentially', status: 'pending' },
            { step: 4, action: 'Verify results', status: 'pending' },
          ],
        };

        state.activeTasks.push(taskPlan);

        appendAuditLog(userId, { action: 'task_planned', taskId, task });
        return {
          success: true,
          taskId,
          task,
          context,
          steps: taskPlan.steps,
          message: `Task planned: "${task}" (${taskId}). 4 steps queued.`,
          suggestedApproach:
            'Use plan → user approval → apply changes flow for safe execution.',
        };
      }

      // ── delegate_task ─────────────────────────────────────────
      case 'delegate_task': {
        const task = params.task;
        const targetAgent = params.agent || params.agent_type || 'general';
        if (!task) return { success: false, error: 'Missing required: task' };

        const taskId = `delegate_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        appendAuditLog(userId, {
          action: 'task_delegated',
          taskId,
          task,
          targetAgent,
        });

        return {
          success: true,
          taskId,
          task,
          delegatedTo: targetAgent,
          status: 'delegated',
          message: `Task delegated to ${targetAgent} agent: "${task}"`,
          availableAgents: [
            'tech-wizard',
            'code-generation-agent',
            'debug-agent',
            'test-agent',
            'build-agent',
            'deploy-agent',
            'ui-agent',
            'design-agent',
            'creative-agent',
            'documentation-agent',
            'writing-agent',
            'research-agent',
            'general-assistant',
          ],
        };
      }

      // ── set_context ───────────────────────────────────────────
      case 'set_context': {
        const key = params.key;
        const value = params.value;
        if (!key) return { success: false, error: 'Missing required: key' };

        const state = getOrCreateState(userId);
        state.context[key] = value;

        return {
          success: true,
          key,
          value,
          contextKeys: Object.keys(state.context),
          message: `Context set: ${key} = ${JSON.stringify(value)}`,
        };
      }

      default:
        return {
          success: false,
          error: `Unknown agent_control action: "${action}". Valid: set_mode, get_state, cancel_task, plan_task, delegate_task, set_context`,
        };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// TOOL 5: editor_select
// Actions: get_selection, insert_at_cursor, replace_selection, get_cursor_position
// ═══════════════════════════════════════════════════════════════════

export async function editorSelect(params, userId = 'default') {
  const action = params.action;

  try {
    switch (action) {
      // ── get_selection ─────────────────────────────────────────
      case 'get_selection': {
        const state = editorStates.get(userId) || {};
        const filePath = params.file || state.activeFile;

        // If an active file is set, read the selection from state
        if (state.selection) {
          return {
            success: true,
            file: state.activeFile || filePath || '(unknown)',
            selectedText: state.selection.text || '',
            startLine: state.selection.startLine || 0,
            endLine: state.selection.endLine || 0,
            startCol: state.selection.startCol || 0,
            endCol: state.selection.endCol || 0,
            isEmpty: !state.selection.text,
            message: state.selection.text
              ? `Selection: ${state.selection.text.length} chars (lines ${state.selection.startLine}-${state.selection.endLine})`
              : 'No text selected',
          };
        }

        // No selection in state — return empty
        return {
          success: true,
          file: filePath || '(no active file)',
          selectedText: '',
          startLine: 0,
          endLine: 0,
          isEmpty: true,
          message:
            'No active selection. User can highlight text and try again.',
          hint: 'The frontend should push selection state via Socket.IO or API to enable this.',
        };
      }

      // ── insert_at_cursor ──────────────────────────────────────
      case 'insert_at_cursor': {
        const text = params.text || params.content;
        if (!text) return { success: false, error: 'Missing required: text' };

        const state = editorStates.get(userId) || {};
        const filePath = params.file || state.activeFile;
        const cursorLine = params.line || state.cursorLine || 1;
        const cursorCol = params.column || state.cursorCol || 0;

        // This returns an instruction for the frontend to apply
        return {
          success: true,
          type: 'editor_action',
          action: 'insert',
          file: filePath || '(active file)',
          text,
          position: {
            line: cursorLine,
            column: cursorCol,
          },
          ui_event: 'editor_insert',
          ui_payload: {
            file: filePath,
            text,
            line: cursorLine,
            column: cursorCol,
          },
          message: `Insert ${text.length} chars at line ${cursorLine}, col ${cursorCol}`,
        };
      }

      // ── replace_selection ─────────────────────────────────────
      case 'replace_selection': {
        const newText = params.text || params.content || params.replacement;
        if (newText === undefined) {
          return {
            success: false,
            error: 'Missing required: text (replacement)',
          };
        }

        const state = editorStates.get(userId) || {};
        const filePath = params.file || state.activeFile;

        if (!state.selection || !state.selection.text) {
          return {
            success: false,
            error:
              'No active selection to replace. User must select text first.',
          };
        }

        return {
          success: true,
          type: 'editor_action',
          action: 'replace_selection',
          file: filePath || '(active file)',
          oldText: state.selection.text,
          newText,
          range: {
            startLine: state.selection.startLine,
            endLine: state.selection.endLine,
            startCol: state.selection.startCol,
            endCol: state.selection.endCol,
          },
          ui_event: 'editor_replace',
          ui_payload: {
            file: filePath,
            oldText: state.selection.text,
            newText,
            range: {
              startLine: state.selection.startLine,
              endLine: state.selection.endLine,
              startCol: state.selection.startCol,
              endCol: state.selection.endCol,
            },
          },
          message: `Replace ${state.selection.text.length} chars with ${newText.length} chars`,
        };
      }

      // ── get_cursor_position ───────────────────────────────────
      case 'get_cursor_position': {
        const state = editorStates.get(userId) || {};

        return {
          success: true,
          file: state.activeFile || '(no active file)',
          line: state.cursorLine || 0,
          column: state.cursorCol || 0,
          hasSelection: !!(state.selection && state.selection.text),
          message: state.activeFile
            ? `Cursor at line ${state.cursorLine || 0}, col ${state.cursorCol || 0} in ${state.activeFile}`
            : 'No active editor. Open a file to track cursor position.',
        };
      }

      default:
        return {
          success: false,
          error: `Unknown editor_select action: "${action}". Valid: get_selection, insert_at_cursor, replace_selection, get_cursor_position`,
        };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// EDITOR STATE API (called by frontend/socket to push state)
// ═══════════════════════════════════════════════════════════════════

/**
 * Update editor state from frontend — called via Socket.IO or REST
 * Frontend pushes: activeFile, cursorLine, cursorCol, selection
 */
export function updateEditorState(userId, state) {
  const current = editorStates.get(userId) || {};
  editorStates.set(userId, { ...current, ...state });
  return { success: true };
}

/**
 * Get current editor state
 */
export function getEditorState(userId) {
  return editorStates.get(userId) || null;
}

// ═══════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════

export default {
  agentMemory,
  agentSafety,
  agentUI,
  agentControl,
  editorSelect,
  updateEditorState,
  getEditorState,
  AGENT_MODES,
  DESTRUCTIVE_ACTIONS,
  PERMISSION_LEVELS,
};
