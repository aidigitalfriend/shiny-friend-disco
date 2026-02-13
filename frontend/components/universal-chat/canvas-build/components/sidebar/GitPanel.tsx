'use client';
/**
 * GitPanel — Git status, staging, commits, diff viewer for canvas-build
 *
 * ARCHITECTURE NOTE: This is a pure presentational component — all data and
 * callbacks come in via props (branch, files, commits, onStage, onCommit, etc.).
 * The parent component (e.g. CanvasPage) is responsible for providing real
 * git data from the backend API. This is intentional to keep the git UI
 * decoupled from any specific backend implementation.
 */
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GitBranch, GitCommit, Plus, Minus, RotateCcw, Check,
  ChevronDown, ChevronRight, File, RefreshCw, Upload,
  Download, Clock, X,
} from 'lucide-react';

type FileStatus = 'modified' | 'added' | 'deleted' | 'renamed' | 'untracked';

export interface GitFile {
  path: string;
  status: FileStatus;
  staged: boolean;
  additions?: number;
  deletions?: number;
}

export interface GitCommitEntry {
  id: string;
  message: string;
  author: string;
  date: string;
  hash: string;
}

interface GitPanelProps {
  branch: string;
  files: GitFile[];
  commits: GitCommitEntry[];
  onStage: (path: string) => void;
  onUnstage: (path: string) => void;
  onStageAll: () => void;
  onUnstageAll: () => void;
  onCommit: (message: string) => void;
  onDiscard: (path: string) => void;
  onPush?: () => void;
  onPull?: () => void;
  className?: string;
}

const statusConfig: Record<FileStatus, { label: string; color: string; bg: string }> = {
  modified: { label: 'M', color: 'text-amber-400', bg: 'bg-amber-500/10' },
  added: { label: 'A', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  deleted: { label: 'D', color: 'text-red-400', bg: 'bg-red-500/10' },
  renamed: { label: 'R', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  untracked: { label: 'U', color: 'text-gray-400', bg: 'bg-gray-500/10' },
};

const GitPanel: React.FC<GitPanelProps> = ({
  branch, files, commits, onStage, onUnstage, onStageAll, onUnstageAll, onCommit, onDiscard, onPush, onPull, className = '',
}) => {
  const [commitMessage, setCommitMessage] = useState('');
  const [view, setView] = useState<'changes' | 'history'>('changes');

  const staged = useMemo(() => files.filter(f => f.staged), [files]);
  const unstaged = useMemo(() => files.filter(f => !f.staged), [files]);

  const handleCommit = () => {
    if (!commitMessage.trim() || staged.length === 0) return;
    onCommit(commitMessage.trim());
    setCommitMessage('');
  };

  const FileRow: React.FC<{ file: GitFile; onAction: () => void; onSecondaryAction?: () => void; actionIcon: React.ReactNode }> = ({ file, onAction, onSecondaryAction, actionIcon }) => {
    const config = statusConfig[file.status];
    return (
      <div className="flex items-center gap-1.5 px-3 py-1 hover:bg-white/[0.02] group">
        <span className={`text-[9px] font-bold w-4 text-center ${config.color}`}>{config.label}</span>
        <File className="w-3 h-3 text-gray-500 shrink-0" />
        <span className="text-[11px] text-gray-400 flex-1 truncate font-mono">{file.path}</span>
        {file.additions !== undefined && <span className="text-[9px] text-emerald-400">+{file.additions}</span>}
        {file.deletions !== undefined && <span className="text-[9px] text-red-400">-{file.deletions}</span>}
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onAction} className="p-0.5 text-gray-500 hover:text-gray-300">{actionIcon}</button>
          {onSecondaryAction && <button onClick={onSecondaryAction} className="p-0.5 text-gray-500 hover:text-red-400"><RotateCcw className="w-3 h-3" /></button>}
        </div>
      </div>
    );
  };

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`}>
      <div className="px-3 py-2 border-b border-white/[0.06] flex items-center gap-2">
        <GitBranch className="w-3.5 h-3.5 text-violet-400" />
        <span className="text-xs text-cyan-400 font-mono font-medium">{branch}</span>
        <div className="flex-1" />
        {onPull && <button onClick={onPull} className="p-1 text-gray-500 hover:text-gray-300" title="Pull"><Download className="w-3.5 h-3.5" /></button>}
        {onPush && <button onClick={onPush} className="p-1 text-gray-500 hover:text-gray-300" title="Push"><Upload className="w-3.5 h-3.5" /></button>}
      </div>

      <div className="flex border-b border-white/[0.06]">
        {(['changes', 'history'] as const).map(v => (
          <button key={v} onClick={() => setView(v)} className={`flex-1 py-1.5 text-[11px] font-medium transition-colors border-b-2 capitalize ${view === v ? 'text-white border-violet-500' : 'text-gray-500 border-transparent hover:text-gray-300'}`}>{v}</button>
        ))}
      </div>

      {view === 'changes' ? (
        <div className="flex-1 overflow-y-auto">
          {/* Staged */}
          <div className="border-b border-white/[0.04]">
            <div className="flex items-center justify-between px-3 py-1.5">
              <span className="text-[10px] text-gray-500 uppercase tracking-wider">Staged ({staged.length})</span>
              {staged.length > 0 && <button onClick={onUnstageAll} className="text-[10px] text-gray-500 hover:text-gray-300">Unstage All</button>}
            </div>
            {staged.map(file => <FileRow key={file.path} file={file} onAction={() => onUnstage(file.path)} actionIcon={<Minus className="w-3 h-3" />} />)}
          </div>

          {/* Unstaged */}
          <div className="border-b border-white/[0.04]">
            <div className="flex items-center justify-between px-3 py-1.5">
              <span className="text-[10px] text-gray-500 uppercase tracking-wider">Changes ({unstaged.length})</span>
              {unstaged.length > 0 && <button onClick={onStageAll} className="text-[10px] text-gray-500 hover:text-gray-300">Stage All</button>}
            </div>
            {unstaged.map(file => <FileRow key={file.path} file={file} onAction={() => onStage(file.path)} onSecondaryAction={() => onDiscard(file.path)} actionIcon={<Plus className="w-3 h-3" />} />)}
          </div>

          {/* Commit */}
          <div className="p-3 space-y-2">
            <textarea value={commitMessage} onChange={e => setCommitMessage(e.target.value)} placeholder="Commit message..." rows={2} className="w-full bg-white/[0.04] border border-white/[0.06] rounded-lg px-3 py-2 text-xs text-gray-300 placeholder-gray-600 outline-none focus:border-violet-500/30 resize-none" />
            <button onClick={handleCommit} disabled={!commitMessage.trim() || staged.length === 0} className="w-full py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-violet-500 to-cyan-500 text-white disabled:opacity-30 transition-opacity flex items-center justify-center gap-1.5">
              <GitCommit className="w-3 h-3" />Commit ({staged.length} file{staged.length !== 1 ? 's' : ''})
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          {commits.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <GitCommit className="w-6 h-6 text-gray-600/40" />
              <span className="text-xs text-gray-500">No commits yet</span>
            </div>
          ) : commits.map(commit => (
            <div key={commit.id} className="px-3 py-2 border-b border-white/[0.04] hover:bg-white/[0.02]">
              <div className="flex items-start gap-2">
                <GitCommit className="w-3 h-3 text-violet-400 mt-1 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-300 line-clamp-1">{commit.message}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-gray-500">{commit.author}</span>
                    <span className="text-[10px] text-gray-600 font-mono">{commit.hash.slice(0, 7)}</span>
                    <span className="text-[10px] text-gray-600 flex items-center gap-0.5"><Clock className="w-2.5 h-2.5" />{commit.date}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default GitPanel;
