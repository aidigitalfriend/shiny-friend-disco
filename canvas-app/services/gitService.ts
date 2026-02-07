/**
 * gitService — Virtual Git operations for canvas projects
 * Staging, commits, diffs, history
 */
export interface GitFile {
  path: string;
  status: 'modified' | 'added' | 'deleted' | 'renamed' | 'untracked';
  staged: boolean;
  originalContent?: string;
  currentContent?: string;
}

export interface GitCommit {
  id: string;
  hash: string;
  message: string;
  author: string;
  date: string;
  files: string[];
  snapshot: Record<string, string>;
}

export interface GitState {
  branch: string;
  commits: GitCommit[];
  workingTree: GitFile[];
  staged: GitFile[];
}

/** In-memory virtual git for canvas projects */
class GitService {
  private state: GitState = {
    branch: 'main',
    commits: [],
    workingTree: [],
    staged: [],
  };

  private baseSnapshot: Record<string, string> = {};

  getState(): GitState {
    return { ...this.state };
  }

  /** Initialize with base files */
  init(files: Record<string, string>): void {
    this.baseSnapshot = { ...files };
    this.state = {
      branch: 'main',
      commits: [
        {
          id: crypto.randomUUID(),
          hash: this.generateHash(),
          message: 'Initial commit',
          author: 'GenCraft Pro',
          date: new Date().toISOString(),
          files: Object.keys(files),
          snapshot: { ...files },
        },
      ],
      workingTree: [],
      staged: [],
    };
  }

  /** Detect changes between current files and last snapshot */
  detectChanges(currentFiles: Record<string, string>): GitFile[] {
    const lastSnapshot = this.getLastSnapshot();
    const changes: GitFile[] = [];

    // Modified & deleted
    for (const [path, content] of Object.entries(lastSnapshot)) {
      if (!(path in currentFiles)) {
        changes.push({ path, status: 'deleted', staged: false, originalContent: content });
      } else if (currentFiles[path] !== content) {
        changes.push({
          path,
          status: 'modified',
          staged: false,
          originalContent: content,
          currentContent: currentFiles[path],
        });
      }
    }

    // Added
    for (const path of Object.keys(currentFiles)) {
      if (!(path in lastSnapshot)) {
        changes.push({
          path,
          status: 'added',
          staged: false,
          currentContent: currentFiles[path],
        });
      }
    }

    this.state.workingTree = changes.filter((c) => !c.staged);
    return changes;
  }

  /** Stage a file */
  stage(path: string): void {
    const file = this.state.workingTree.find((f) => f.path === path);
    if (file) {
      file.staged = true;
      this.state.staged.push(file);
      this.state.workingTree = this.state.workingTree.filter((f) => f.path !== path);
    }
  }

  /** Unstage a file */
  unstage(path: string): void {
    const file = this.state.staged.find((f) => f.path === path);
    if (file) {
      file.staged = false;
      this.state.workingTree.push(file);
      this.state.staged = this.state.staged.filter((f) => f.path !== path);
    }
  }

  /** Stage all files */
  stageAll(): void {
    this.state.workingTree.forEach((f) => {
      f.staged = true;
      this.state.staged.push(f);
    });
    this.state.workingTree = [];
  }

  /** Unstage all files */
  unstageAll(): void {
    this.state.staged.forEach((f) => {
      f.staged = false;
      this.state.workingTree.push(f);
    });
    this.state.staged = [];
  }

  /** Commit staged files */
  commit(message: string, currentFiles: Record<string, string>): GitCommit {
    if (this.state.staged.length === 0) throw new Error('Nothing to commit');

    const commit: GitCommit = {
      id: crypto.randomUUID(),
      hash: this.generateHash(),
      message,
      author: 'You',
      date: new Date().toISOString(),
      files: this.state.staged.map((f) => f.path),
      snapshot: { ...currentFiles },
    };

    this.state.commits.unshift(commit);
    this.state.staged = [];
    return commit;
  }

  /** Get diff for a file */
  getDiff(path: string): { additions: number; deletions: number } {
    const lastSnapshot = this.getLastSnapshot();
    const original = lastSnapshot[path] || '';
    const file = [...this.state.workingTree, ...this.state.staged].find((f) => f.path === path);
    const current = file?.currentContent || '';

    const origLines = original.split('\n');
    const currLines = current.split('\n');

    return {
      additions: Math.max(0, currLines.length - origLines.length),
      deletions: Math.max(0, origLines.length - currLines.length),
    };
  }

  /** Discard changes to a file */
  discard(path: string): string | null {
    const lastSnapshot = this.getLastSnapshot();
    this.state.workingTree = this.state.workingTree.filter((f) => f.path !== path);
    return lastSnapshot[path] || null;
  }

  /** Restore a commit snapshot */
  restore(commitId: string): Record<string, string> | null {
    const commit = this.state.commits.find((c) => c.id === commitId);
    return commit ? { ...commit.snapshot } : null;
  }

  private getLastSnapshot(): Record<string, string> {
    return this.state.commits.length > 0
      ? { ...this.state.commits[0].snapshot }
      : { ...this.baseSnapshot };
  }

  private generateHash(): string {
    return Array.from(crypto.getRandomValues(new Uint8Array(20)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
}

export const gitService = new GitService();
export default gitService;
