/**
 * GitPanel — Git status, staging, commits, diff viewer
 * Beautiful git management UI with file status indicators
 */
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GitBranch,
  GitCommit,
  GitMerge,
  Plus,
  Minus,
  RotateCcw,
  Check,
  ChevronDown,
  ChevronRight,
  File,
  FileText,
  RefreshCw,
  Upload,
  Download,
  Clock,
  X,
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
  branch,
  files,
  commits,
  onStage,
  onUnstage,
  onStageAll,
  onUnstageAll,
  onCommit,
  onDiscard,
  onPush,
  onPull,
  className = '',
}) => {
  const [commitMessage, setCommitMessage] = useState('');
  const [showStaged, setShowStaged] = useState(true);
  const [showChanges, setShowChanges] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [view, setView] = useState<'changes' | 'history'>('changes');

  const staged = useMemo(() => files.filter((f) => f.staged), [files]);
  const unstaged = useMemo(() => files.filter((f) => !f.staged), [files]);

  const handleCommit = () => {
    if (!commitMessage.trim() || staged.length === 0) return;
    onCommit(commitMessage.trim());
    setCommitMessage('');
  };

  const FileRow: React.FC<{
    file: GitFile;
    onAction: () => void;
    onSecondaryAction?: () => void;
    actionIcon: React.ReactNode;
    secondaryIcon?: React.ReactNode;
  }> = ({ file, onAction, onSecondaryAction, actionIcon, secondaryIcon }) => {
    const config = statusConfig[file.status];
    const fileName = file.path.split('/').pop() || file.path;
    const dirPath = file.path.includes('/') ? file.path.substring(0, file.path.lastIndexOf('/')) : '';

    return (
      <motion.div
        layout
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className="flex items-center px-3 py-1 hover:bg-white/[0.02] group text-[12px]"
      >
        <FileText className="w-3.5 h-3.5 mr-2 text-gray-500 shrink-0" />
        <div className="flex-1 truncate">
          <span className="text-gray-300">{fileName}</span>
          {dirPath && <span className="text-gray-600 ml-1 text-[10px]">{dirPath}/</span>}
        </div>

        {file.additions !== undefined && (
          <span className="text-emerald-400/60 text-[10px] mr-1">+{file.additions}</span>
        )}
        {file.deletions !== undefined && (
          <span className="text-red-400/60 text-[10px] mr-1">-{file.deletions}</span>
        )}

        <span
          className={`w-4 h-4 flex items-center justify-center rounded text-[10px] font-bold ${config.color} ${config.bg} mr-1`}
        >
          {config.label}
        </span>

        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {secondaryIcon && onSecondaryAction && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSecondaryAction();
              }}
              className="p-0.5 text-gray-500 hover:text-gray-300 transition-colors"
            >
              {secondaryIcon}
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAction();
            }}
            className="p-0.5 text-gray-500 hover:text-gray-300 transition-colors"
          >
            {actionIcon}
          </button>
        </div>
      </motion.div>
    );
  };

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`}>
      {/* Branch header */}
      <div className="px-3 py-2 border-b border-white/[0.06] flex items-center gap-2">
        <GitBranch className="w-3.5 h-3.5 text-violet-400" />
        <span className="text-xs text-gray-300 font-medium">{branch}</span>
        <div className="flex-1" />
        {onPull && (
          <button
            onClick={onPull}
            className="p-1 text-gray-500 hover:text-gray-300 transition-colors"
            title="Pull"
          >
            <Download className="w-3 h-3" />
          </button>
        )}
        {onPush && (
          <button
            onClick={onPush}
            className="p-1 text-gray-500 hover:text-gray-300 transition-colors"
            title="Push"
          >
            <Upload className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* View toggle */}
      <div className="px-2 py-1 border-b border-white/[0.06] flex gap-0.5">
        {(['changes', 'history'] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`flex-1 px-2 py-1 rounded text-[11px] font-medium capitalize transition-all ${
              view === v ? 'bg-white/[0.06] text-white' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {view === 'changes' ? (
        <>
          {/* Commit input */}
          <div className="px-3 py-2 border-b border-white/[0.06]">
            <div className="relative">
              <textarea
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                placeholder="Commit message..."
                rows={2}
                className="w-full bg-white/[0.04] border border-white/[0.06] rounded-lg px-3 py-2 text-xs text-gray-300 placeholder-gray-600 outline-none resize-none focus:border-violet-500/30 transition-colors"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleCommit();
                }}
              />
            </div>
            <button
              onClick={handleCommit}
              disabled={!commitMessage.trim() || staged.length === 0}
              className="mt-1.5 w-full py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-violet-500 to-cyan-500 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-all"
            >
              <Check className="w-3 h-3 inline mr-1 -mt-px" />
              Commit ({staged.length} file{staged.length !== 1 ? 's' : ''})
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* Staged */}
            <div>
              <button
                onClick={() => setShowStaged(!showStaged)}
                className="w-full flex items-center px-3 py-1.5 text-[11px] font-medium text-gray-400 hover:text-gray-200 transition-colors"
              >
                {showStaged ? (
                  <ChevronDown className="w-3 h-3 mr-1" />
                ) : (
                  <ChevronRight className="w-3 h-3 mr-1" />
                )}
                Staged Changes
                <span className="ml-1.5 px-1.5 py-0 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px]">
                  {staged.length}
                </span>
                <div className="flex-1" />
                {staged.length > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onUnstageAll();
                    }}
                    className="p-0.5 hover:text-gray-200"
                    title="Unstage all"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                )}
              </button>
              <AnimatePresence>
                {showStaged &&
                  staged.map((file) => (
                    <FileRow
                      key={file.path}
                      file={file}
                      onAction={() => onUnstage(file.path)}
                      actionIcon={<Minus className="w-3 h-3" />}
                    />
                  ))}
              </AnimatePresence>
            </div>

            {/* Unstaged */}
            <div>
              <button
                onClick={() => setShowChanges(!showChanges)}
                className="w-full flex items-center px-3 py-1.5 text-[11px] font-medium text-gray-400 hover:text-gray-200 transition-colors"
              >
                {showChanges ? (
                  <ChevronDown className="w-3 h-3 mr-1" />
                ) : (
                  <ChevronRight className="w-3 h-3 mr-1" />
                )}
                Changes
                <span className="ml-1.5 px-1.5 py-0 rounded-full bg-amber-500/10 text-amber-400 text-[10px]">
                  {unstaged.length}
                </span>
                <div className="flex-1" />
                <div className="flex items-center gap-0.5">
                  {unstaged.length > 0 && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onStageAll();
                        }}
                        className="p-0.5 hover:text-gray-200"
                        title="Stage all"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </button>
              <AnimatePresence>
                {showChanges &&
                  unstaged.map((file) => (
                    <FileRow
                      key={file.path}
                      file={file}
                      onAction={() => onStage(file.path)}
                      onSecondaryAction={() => onDiscard(file.path)}
                      actionIcon={<Plus className="w-3 h-3" />}
                      secondaryIcon={<RotateCcw className="w-3 h-3" />}
                    />
                  ))}
              </AnimatePresence>
            </div>
          </div>
        </>
      ) : (
        /* History view */
        <div className="flex-1 overflow-y-auto">
          {commits.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-600 gap-2">
              <GitCommit className="w-6 h-6 opacity-40" />
              <span className="text-xs">No commits yet</span>
            </div>
          ) : (
            commits.map((commit, i) => (
              <motion.div
                key={commit.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-start px-3 py-2 border-b border-white/[0.04] hover:bg-white/[0.02] cursor-pointer group"
              >
                <div className="flex flex-col items-center mr-3 mt-0.5">
                  <div className="w-2 h-2 rounded-full bg-violet-500 ring-2 ring-violet-500/20" />
                  {i < commits.length - 1 && <div className="w-px flex-1 bg-white/[0.06] mt-1" />}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-300 truncate">{commit.message}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-gray-600">{commit.author}</span>
                    <span className="text-[10px] text-gray-600 flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {commit.date}
                    </span>
                  </div>
                </div>

                <span className="text-[10px] text-gray-600 font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                  {commit.hash.slice(0, 7)}
                </span>
              </motion.div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default GitPanel;
