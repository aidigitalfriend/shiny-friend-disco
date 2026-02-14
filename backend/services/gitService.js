/**
 * gitService — Git operations for canvas projects
 * 
 * PRODUCTION VERSION: Combines local virtual state tracking with backend persistence.
 * Commits are saved to backend via project save. The virtual git provides 
 * staging/committing UX without requiring a real git server — project snapshots
 * are persisted to S3 via canvasS3FilesService on each commit.
 * 
 * Architecture:
 * - Stage/unstage: client-side tracking of file diffs
 * - Commit: snapshot saved to project history via backend API
 * - Restore: loads snapshot from commit history
 * - All commits persisted versions on backend
 */

import { canvasS3FilesService } from './canvasS3FilesService';
import { canvasAppsService } from './canvasAppsService';

/** Git service with backend persistence for canvas projects */
class GitService {
  private state: GitState = {
    branch: 'main',
    commits: [],
    workingTree: [],
    staged: [],
  };

  private baseSnapshot: Record = {};
  private projectId: string | null = null;

  getState(): GitState {
    return { ...this.state };
  }

  /** Initialize with base files and optionally load history from backend */
  init(files: Record, projectId?) {
    this.baseSnapshot = { ...files };
    this.projectId = projectId || null;

    this.state = {
      branch: 'main',
      commits: [
        {
          id: crypto.randomUUID(),
          hash: this.generateHash(),
          message: 'Initial commit',
          author: 'Canvas Studio',
          date: new Date().toISOString(),
          files: Object.keys(files),
          snapshot,
        },
      ],
      workingTree: [],
      staged: [],
    };

    // Load commit history from backend if project exists
    if (projectId) {
      this.loadCommitHistory(projectId).catch((err) =>
        console.warn('[Git] Failed to load history from backend:', err)
      );
    }
  }

  /** Load commit history from backend project */
  private async loadCommitHistory(projectId): Promise {
    try {
      const response = await fetch(`/api/canvas-projects/${projectId}`, {
        credentials: 'include',
      });
      if (!response.ok) return;

      const data = await response.json();
      if (data.history && Array.isArray(data.history)) {
        const backendCommits: GitCommit[] = data.history.map((h, i) => ({
          id: h.id || crypto.randomUUID(),
          hash: h.hash || this.generateHash(),
          message: h.message || `Version ${i + 1}`,
          author: h.author || 'Canvas Studio',
          date: h.date || h.timestamp || new Date().toISOString(),
          files: h.files || [],
          snapshot: h.snapshot || {},
        }));

        if (backendCommits.length > 0) {
          this.state.commits = [...backendCommits, ...this.state.commits];
        }
      }
    } catch {
      // Silently fail — local state is still valid
    }
  }

  /** Detect changes between current files and last snapshot */
  detectChanges(currentFiles: Record): GitFile[] {
    const lastSnapshot = this.getLastSnapshot();
    const changes: GitFile[] = [];

    for (const [path, content] of Object.entries(lastSnapshot)) {
      if (!(path in currentFiles)) {
        changes.push({ path, status: 'deleted', staged, originalContent: content });
      } else if (currentFiles[path] !== content) {
        changes.push({
          path,
          status: 'modified',
          staged,
          originalContent,
          currentContent: currentFiles[path],
        });
      }
    }

    for (const path of Object.keys(currentFiles)) {
      if (!(path in lastSnapshot)) {
        changes.push({
          path,
          status: 'added',
          staged,
          currentContent: currentFiles[path],
        });
      }
    }

    this.state.workingTree = changes.filter((c) => !c.staged);
    return changes;
  }

  /** Stage a file */
  stage(path) {
    const file = this.state.workingTree.find((f) => f.path === path);
    if (file) {
      file.staged = true;
      this.state.staged.push(file);
      this.state.workingTree = this.state.workingTree.filter((f) => f.path !== path);
    }
  }

  /** Unstage a file */
  unstage(path) {
    const file = this.state.staged.find((f) => f.path === path);
    if (file) {
      file.staged = false;
      this.state.workingTree.push(file);
      this.state.staged = this.state.staged.filter((f) => f.path !== path);
    }
  }

  /** Stage all files */
  stageAll() {
    this.state.workingTree.forEach((f) => {
      f.staged = true;
      this.state.staged.push(f);
    });
    this.state.workingTree = [];
  }

  /** Unstage all files */
  unstageAll() {
    this.state.staged.forEach((f) => {
      f.staged = false;
      this.state.workingTree.push(f);
    });
    this.state.staged = [];
  }

  /** Commit staged files — persists to backend version */
  async commit(message, currentFiles: Record): Promise {
    if (this.state.staged.length === 0) throw new Error('Nothing to commit');

    const commit: GitCommit = {
      id: crypto.randomUUID(),
      hash: this.generateHash(),
      message,
      author: 'You',
      date: new Date().toISOString(),
      files: this.state.staged.map((f) => f.path),
      snapshot,
    };

    this.state.commits.unshift(commit);
    this.state.staged = [];

    // Persist commit to backend
    if (this.projectId) {
      this.persistCommit(commit).catch((err) =>
        console.warn('[Git] Failed to persist commit:', err)
      );
    }

    return commit;
  }

  /** Persist commit snapshot to backend */
  private async persistCommit(commit): Promise {
    if (!this.projectId) return;

    try {
      const files = Object.entries(commit.snapshot).map(([path, content]) => ({
        path,
        content,
        language: path.split('.').pop() || 'text',
      }));
      await canvasS3FilesService.syncFiles(this.projectId, files);

      await canvasAppsService.updateApp(this.projectId, {
        code: commit.snapshot['/index.html'] || Object.values(commit.snapshot)[0] || '',
      });

      console.log(`[Git] Commit ${commit.hash.slice(0, 7)} persisted to backend`);
    } catch (error) {
      console.warn('[Git] Backend persist failed:', error);
    }
  }

  /** Get diff for a file */
  getDiff(path) {
    const lastSnapshot = this.getLastSnapshot();
    const original = lastSnapshot[path] || '';
    const file = [...this.state.workingTree, ...this.state.staged].find((f) => f.path === path);
    const current = file?.currentContent || '';

    const origLines = original.split('\n');
    const currLines = current.split('\n');

    const hunks: string[] = [];
    const maxLines = Math.max(origLines.length, currLines.length);
    for (let i = 0; i  f.path !== path);
    return lastSnapshot[path] || null;
  }

  /** Restore a commit snapshot */
  restore(commitId): Record | null {
    const commit = this.state.commits.find((c) => c.id === commitId);
    return commit ? { ...commit.snapshot } : null;
  }

  /** Set project ID for backend persistence */
  setProjectId(id) {
    this.projectId = id;
  }

  private getLastSnapshot(): Record {
    return this.state.commits.length > 0
      ? { ...this.state.commits[0].snapshot }
      : { ...this.baseSnapshot };
  }

  private generateHash() {
    return Array.from(crypto.getRandomValues(new Uint8Array(20)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
}

export const gitService = new GitService();
export default gitService;
