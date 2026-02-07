/**
 * terminalService — Virtual terminal command execution
 * Handles command parsing, output generation, and simulated execution
 */
export interface CommandResult {
  output: string;
  exitCode: number;
  duration: number;
}

type CommandHandler = (args: string[], cwd: string) => CommandResult;

const FILE_SYSTEM = new Map<string, string>();

const builtinCommands: Record<string, CommandHandler> = {
  echo: (args) => ({
    output: args.join(' '),
    exitCode: 0,
    duration: 5,
  }),

  pwd: (_args, cwd) => ({
    output: cwd,
    exitCode: 0,
    duration: 5,
  }),

  ls: (args, cwd) => {
    const files: string[] = [];
    FILE_SYSTEM.forEach((_, key) => {
      if (key.startsWith(cwd)) {
        const relative = key.slice(cwd.length + 1);
        const topLevel = relative.split('/')[0];
        if (!files.includes(topLevel)) files.push(topLevel);
      }
    });
    const showAll = args.includes('-a') || args.includes('-la');
    if (showAll) files.unshift('.', '..');
    return {
      output: files.length > 0 ? files.join('\n') : '',
      exitCode: 0,
      duration: 10,
    };
  },

  cat: (args) => {
    const path = args[0];
    if (!path) return { output: 'cat: missing operand', exitCode: 1, duration: 5 };
    const content = FILE_SYSTEM.get(path);
    if (!content) return { output: `cat: ${path}: No such file or directory`, exitCode: 1, duration: 5 };
    return { output: content, exitCode: 0, duration: 10 };
  },

  clear: () => ({
    output: '\x1b[2J\x1b[H',
    exitCode: 0,
    duration: 1,
  }),

  help: () => ({
    output: [
      '╭─ GenCraft Pro Terminal ─╮',
      '│                         │',
      '│  Available commands:     │',
      '│  echo, pwd, ls, cat,    │',
      '│  clear, help, node,     │',
      '│  npm, npx, git          │',
      '│                         │',
      '╰─────────────────────────╯',
    ].join('\n'),
    exitCode: 0,
    duration: 5,
  }),

  node: (args) => ({
    output: args.length === 0
      ? 'Welcome to Node.js v20.10.0\nType ".help" for more information.'
      : `Executing ${args.join(' ')}...`,
    exitCode: 0,
    duration: 200,
  }),

  npm: (args) => {
    const subcommand = args[0] || 'help';
    switch (subcommand) {
      case 'install':
      case 'i': {
        const pkg = args[1] || '';
        if (!pkg) {
          return {
            output: 'added 0 packages, and audited 0 packages in 1s\nfound 0 vulnerabilities',
            exitCode: 0,
            duration: 3000,
          };
        }
        return {
          output: `added 1 package (${pkg}), and audited packages in 2s\nfound 0 vulnerabilities`,
          exitCode: 0,
          duration: 2000,
        };
      }
      case 'run': {
        const script = args[1] || '';
        return {
          output: script
            ? `> ${script}\n> Running script...`
            : 'Lifecycle scripts included in project:\n  dev\n  build\n  preview',
          exitCode: 0,
          duration: 500,
        };
      }
      default:
        return { output: `npm ${subcommand}: unknown command`, exitCode: 1, duration: 10 };
    }
  },

  git: (args) => {
    const sub = args[0] || 'help';
    switch (sub) {
      case 'status':
        return { output: 'On branch main\nnothing to commit, working tree clean', exitCode: 0, duration: 50 };
      case 'log':
        return {
          output: 'commit abc1234 (HEAD -> main)\nAuthor: You\nDate: Now\n\n    Initial commit',
          exitCode: 0,
          duration: 50,
        };
      default:
        return { output: `git ${sub}: simulated`, exitCode: 0, duration: 50 };
    }
  },
};

class TerminalService {
  private cwd = '/project';
  private history: string[] = [];
  private historyIndex = -1;

  /** Initialize with project files */
  setFiles(files: Record<string, string>): void {
    FILE_SYSTEM.clear();
    for (const [path, content] of Object.entries(files)) {
      FILE_SYSTEM.set(`${this.cwd}/${path}`, content);
    }
  }

  /** Execute a command string */
  async execute(commandStr: string): Promise<CommandResult> {
    const trimmed = commandStr.trim();
    if (!trimmed) return { output: '', exitCode: 0, duration: 0 };

    this.history.push(trimmed);
    this.historyIndex = this.history.length;

    const parts = trimmed.split(/\s+/);
    const command = parts[0];
    const args = parts.slice(1);

    const handler = builtinCommands[command];
    if (handler) {
      const result = handler(args, this.cwd);
      // Simulate execution time
      await new Promise((r) => setTimeout(r, Math.min(result.duration, 100)));
      return result;
    }

    return {
      output: `zsh: command not found: ${command}`,
      exitCode: 127,
      duration: 5,
    };
  }

  /** Get command history */
  getHistory(): string[] {
    return [...this.history];
  }

  /** Navigate history (up = -1, down = 1) */
  navigateHistory(direction: -1 | 1): string | null {
    this.historyIndex += direction;
    if (this.historyIndex < 0) {
      this.historyIndex = 0;
      return this.history[0] || null;
    }
    if (this.historyIndex >= this.history.length) {
      this.historyIndex = this.history.length;
      return null; // clear input
    }
    return this.history[this.historyIndex];
  }

  /** Get current working directory */
  getCwd(): string {
    return this.cwd;
  }

  /** Tab completion */
  tabComplete(partial: string): string[] {
    const completions: string[] = [];
    // Command completion
    if (!partial.includes(' ')) {
      for (const cmd of Object.keys(builtinCommands)) {
        if (cmd.startsWith(partial)) completions.push(cmd);
      }
    }
    // File completion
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
