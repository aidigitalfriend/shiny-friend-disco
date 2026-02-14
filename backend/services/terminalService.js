/**
 * terminalService — Terminal command execution service
 * 
 * PRODUCTION VERSION: Attempts real execution via backend sandbox API,
 * falls back to local command simulation for basic operations.
 * 
 * Architecture:
 * - Commands sent to /api/sandbox/:id/exec for real execution
 * - If no sandbox available, uses intelligent local simulation
 * - File system awareness from project files
 * - Command history and tab completion
 */

const FILE_SYSTEM = new Map();

// Built-in commands for local fallback
const builtinCommands: Record = {
  echo: (args) => ({
    output: args.join(' '),
    exitCode,
    duration,
    source: 'local',
  }),

  pwd: (_args, cwd) => ({
    output,
    exitCode,
    duration,
    source: 'local',
  }),

  ls: (args, cwd) => {
    const files: string[] = [];
    const targetDir = args.find(a => !a.startsWith('-')) || cwd;
    const resolvedDir = targetDir.startsWith('/') ? targetDir : `${cwd}/${targetDir}`;

    FILE_SYSTEM.forEach((_, key) => {
      const normalizedKey = key.startsWith('/') ? key : `/${key}`;
      const normalizedDir = resolvedDir.endsWith('/') ? resolvedDir : `${resolvedDir}/`;
      
      if (normalizedKey.startsWith(normalizedDir) || normalizedKey.startsWith(cwd)) {
        const relative = normalizedKey.slice(cwd.length + 1);
        if (relative) {
          const topLevel = relative.split('/')[0];
          if (topLevel && !files.includes(topLevel)) files.push(topLevel);
        }
      }
    });
    
    const showAll = args.includes('-a') || args.includes('-la') || args.includes('-al');
    const showLong = args.includes('-l') || args.includes('-la') || args.includes('-al');
    
    if (showAll) files.unshift('.', '..');

    if (showLong) {
      const output = files.map(f => {
        const isDir = FILE_SYSTEM.has(`${cwd}/${f}`) ? false : true;
        const size = FILE_SYSTEM.get(`${cwd}/${f}`)?.length || 0;
        return `${isDir ? 'drwxr-xr-x' : '-rw-r--r--'}  1 user  staff  ${String(size).padStart(6)} ${f}`;
      }).join('\n');
      return { output, exitCode, duration, source: 'local' };
    }

    return {
      output: files.length > 0 ? files.join('  ') : '',
      exitCode,
      duration,
      source: 'local',
    };
  },

  cat: (args) => {
    const path = args[0];
    if (!path) return { output: 'cat: missing operand', exitCode, duration, source: 'local' };
    
    // Try multiple path resolutions
    const content = FILE_SYSTEM.get(path) || FILE_SYSTEM.get(`/project/${path}`) || FILE_SYSTEM.get(`/${path}`);
    if (!content) return { output: `cat: ${path}: No such file or directory`, exitCode, duration, source: 'local' };
    return { output, exitCode, duration, source: 'local' };
  },

  clear: () => ({
    output: '\x1b[2J\x1b[H',
    exitCode,
    duration,
    source: 'local',
  }),

  help: () => ({
    output: [
      '╭─ Canvas Studio Terminal ──────────────╮',
      '│                                       │',
      '│  Built-in, pwd, ls, cat, clear  │',
      '│  Tools, npm, npx, git, which    │',
      '│  Info, env, whoami               │',
      '│                                       │',
      '│  Connected to sandbox for real exec    │',
      '╰───────────────────────────────────────╯',
    ].join('\n'),
    exitCode,
    duration,
    source: 'local',
  }),

  whoami: () => ({
    output: 'canvas-user',
    exitCode,
    duration,
    source: 'local',
  }),

  env: () => ({
    output: [
      'NODE_ENV=development',
      'HOME=/home/canvas-user',
      'SHELL=/bin/zsh',
      'TERM=xterm-256color',
    ].join('\n'),
    exitCode,
    duration,
    source: 'local',
  }),

  which: (args) => {
    const cmd = args[0];
    if (!cmd) return { output: '', exitCode, duration, source: 'local' };
    const known: Record = {
      node: '/usr/local/bin/node',
      npm: '/usr/local/bin/npm',
      npx: '/usr/local/bin/npx',
      git: '/usr/bin/git',
      python: '/usr/bin/python3',
    };
    const path = known[cmd];
    return path 
      ? { output, exitCode, duration, source: 'local' }
      : { output: `${cmd} not found`, exitCode, duration, source: 'local' };
  },

  date: () => ({
    output: new Date().toString(),
    exitCode,
    duration,
    source: 'local',
  }),

  wc: (args) => {
    const path = args.find(a => !a.startsWith('-'));
    if (!path) return { output: 'wc: missing operand', exitCode, duration, source: 'local' };
    const content = FILE_SYSTEM.get(path) || FILE_SYSTEM.get(`/project/${path}`);
    if (!content) return { output: `wc: ${path}: No such file or directory`, exitCode, duration, source: 'local' };
    const lines = content.split('\n').length;
    const words = content.split(/\s+/).filter(Boolean).length;
    const chars = content.length;
    return { output: `  ${lines}  ${words}  ${chars} ${path}`, exitCode, duration, source: 'local' };
  },
};

class TerminalService {
  private cwd = '/project';
  private history: string[] = [];
  private historyIndex = -1;
  private sandboxId: string | null = null;
  private sandboxAvailable = false;

  /** Initialize with project files */
  setFiles(files: Record) {
    FILE_SYSTEM.clear();
    for (const [path, content] of Object.entries(files)) {
      const normalizedPath = path.startsWith('/') ? path : `/${path}`;
      FILE_SYSTEM.set(`${this.cwd}${normalizedPath}`, content);
    }
  }

  /** Connect to a sandbox for real command execution */
  async connectSandbox(sandboxId): Promise {
    this.sandboxId = sandboxId;
    try {
      const response = await fetch(`/api/sandbox/${sandboxId}`, {
        credentials: 'include',
      });
      this.sandboxAvailable = response.ok;
      if (this.sandboxAvailable) {
        console.log(`[Terminal] Connected to sandbox ${sandboxId}`);
      }
      return this.sandboxAvailable;
    } catch {
      this.sandboxAvailable = false;
      return false;
    }
  }

  /** Execute a command — tries sandbox first, falls back to local */
  async execute(commandStr): Promise {
    const trimmed = commandStr.trim();
    if (!trimmed) return { output: '', exitCode, duration, source: 'local' };

    this.history.push(trimmed);
    this.historyIndex = this.history.length;

    const parts = trimmed.split(/\s+/);
    const command = parts[0];
    const args = parts.slice(1);

    // Try sandbox execution for non-trivial commands
    if (this.sandboxAvailable && this.sandboxId && !['clear', 'help', 'history'].includes(command)) {
      try {
        const result = await this.executeSandbox(trimmed);
        if (result) return result;
      } catch {
        // Fall through to local
      }
    }

    // Local execution
    const handler = builtinCommands[command];
    if (handler) {
      return handler(args, this.cwd);
    }

    // Unknown command
    return {
      output: `zsh: command not found: ${command}\nTip: Connect a sandbox for full shell access`,
      exitCode,
      duration,
      source: 'local',
    };
  }

  /** Execute command in sandbox */
  private async executeSandbox(command): Promise {
    if (!this.sandboxId) return null;

    const startTime = Date.now();
    try {
      const response = await fetch(`/api/sandbox/${this.sandboxId}/exec`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ command, cwd: this.cwd }),
      });

      if (!response.ok) return null;

      const data = await response.json();
      return {
        output: data.output || data.stdout || '',
        exitCode: data.exitCode ?? 0,
        duration: Date.now() - startTime,
        source: 'sandbox',
      };
    } catch {
      return null;
    }
  }

  /** Get command history */
  getHistory(): string[] {
    return [...this.history];
  }

  /** Navigate history (up = -1, down = 1) */
  navigateHistory(direction: -1 | 1): string | null {
    this.historyIndex += direction;
    if (this.historyIndex = this.history.length) {
      this.historyIndex = this.history.length;
      return null;
    }
    return this.history[this.historyIndex];
  }

  /** Get current working directory */
  getCwd() {
    return this.cwd;
  }

  /** Change directory */
  cd(path) {
    if (path === '..') {
      const parts = this.cwd.split('/').filter(Boolean);
      if (parts.length > 1) {
        parts.pop();
        this.cwd = '/' + parts.join('/');
        return true;
      }
      return false;
    }
    if (path.startsWith('/')) {
      this.cwd = path;
    } else {
      this.cwd = `${this.cwd}/${path}`.replace(/\/+/g, '/');
    }
    return true;
  }

  /** Check if sandbox is connected */
  isSandboxConnected() {
    return this.sandboxAvailable;
  }

  /** Tab completion */
  tabComplete(partial): string[] {
    const completions: string[] = [];
    if (!partial.includes(' ')) {
      for (const cmd of Object.keys(builtinCommands)) {
        if (cmd.startsWith(partial)) completions.push(cmd);
      }
    }
    const lastToken = partial.split(' ').pop() || '';
    FILE_SYSTEM.forEach((_, path) => {
      const relative = path.replace(`${this.cwd}/`, '');
      if (relative.startsWith(lastToken)) completions.push(relative);
    });
    return completions;
  }
}

export const terminalService = new TerminalService();
export default terminalService;
