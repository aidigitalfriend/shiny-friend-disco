import React from 'react';
import DeployDrawer, { DeployState } from './DeployDrawer';
import MonacoEditorWrapper from './MonacoEditor';
import SandpackPreview from './SandpackPreview';

// ============================================
// TYPES
// ============================================

interface PreviewPanelProps {
  // View state
  activeView: 'preview' | 'code' | 'split';
  onViewChange: (view: 'preview' | 'code' | 'split') => void;
  // Code / display
  displayCode: string;
  hasApp: boolean;
  // Actions
  onCopy: () => void;
  onDownload: () => void;
  onShare?: () => void;
  // Deploy
  showDeploy: boolean;
  onToggleDeploy: () => void;
  deploy: DeployState;
  onSubdomainChange: (value: string) => void;
  onCheckSubdomain: (subdomain: string) => void;
  onDeploy: () => void;
  // Status bar
  isGenerating: boolean;
  codeLength: number;
  modelName: string;
}

// ============================================
// MAIN COMPONENT
// ============================================

const PreviewPanel: React.FC<PreviewPanelProps> = ({
  activeView,
  onViewChange,
  displayCode,
  hasApp,
  onCopy,
  onDownload,
  onShare,
  showDeploy,
  onToggleDeploy,
  deploy,
  onSubdomainChange,
  onCheckSubdomain,
  onDeploy,
  isGenerating,
  codeLength,
  modelName,
}) => {
  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* ===== Toolbar ===== */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#0f0f19] border-b border-white/[0.06] shrink-0">
        {/* View toggle */}
        <div className="flex items-center gap-1 bg-white/[0.03] p-0.5 rounded-lg border border-white/[0.04]">
          {(['preview', 'code', 'split'] as const).map((v) => (
            <button
              key={v}
              onClick={() => onViewChange(v)}
              className={`px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${
                activeView === v
                  ? 'bg-violet-600 text-white shadow-sm shadow-violet-500/25'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {hasApp && (
            <>
              <button
                onClick={onCopy}
                className="p-2 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-lg transition-all"
                title="Copy code"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </button>
              <button
                onClick={onDownload}
                className="p-2 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-lg transition-all"
                title="Download HTML"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </button>
              {onShare && (
                <button
                  onClick={onShare}
                  className="p-2 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-lg transition-all"
                  title="Share"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </button>
              )}
            </>
          )}
          <button
            onClick={onToggleDeploy}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 ${
              showDeploy
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/20 hover:from-emerald-500 hover:to-teal-500'
            }`}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            DEPLOY
          </button>
        </div>
      </div>

      {/* ===== Deploy Drawer ===== */}
      {showDeploy && (
        <DeployDrawer
          deploy={deploy}
          hasApp={hasApp}
          onSubdomainChange={onSubdomainChange}
          onCheckSubdomain={onCheckSubdomain}
          onDeploy={onDeploy}
        />
      )}

      {/* ===== Preview Area ===== */}
      <main className="flex-1 relative flex overflow-hidden bg-[#0a0a12]">
        {!hasApp && !displayCode ? (
          <EmptyState />
        ) : activeView === 'split' ? (
          <div className="flex-1 flex">
            <div className="flex-1 border-r border-white/[0.06] overflow-hidden">
              <SandpackPreview code={displayCode} />
            </div>
            <div className="flex-1">
              <MonacoEditorWrapper code={displayCode} readOnly />
            </div>
          </div>
        ) : activeView === 'code' ? (
          <div className="flex-1">
            <MonacoEditorWrapper code={displayCode} readOnly />
          </div>
        ) : (
          <SandpackPreview code={displayCode} />
        )}
      </main>

      {/* ===== Status Bar ===== */}
      <footer className="flex items-center justify-between px-4 py-1 bg-[#0c0c16] border-t border-white/[0.06] text-[10px] text-gray-600 shrink-0">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isGenerating ? 'bg-violet-500 animate-pulse' : 'bg-emerald-400'}`} />
            {isGenerating ? 'GENERATING' : 'READY'}
          </span>
          {codeLength > 0 && <span>{codeLength.toLocaleString()} chars</span>}
          <span className="text-gray-700">{modelName}</span>
        </div>
        <span>GenCraft Pro &middot; Powered by One Last AI</span>
      </footer>
    </div>
  );
};

// ============================================
// EMPTY STATE
// ============================================

const EmptyState: React.FC = () => (
  <div className="flex-1 flex items-center justify-center">
    <div className="text-center max-w-md px-8">
      <div className="inline-flex items-center justify-center w-20 h-20 bg-white/[0.02] border border-white/[0.06] rounded-2xl mb-6">
        <svg className="w-10 h-10 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 21h6l-.75-4M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </div>
      <h3 className="text-base font-semibold text-gray-400 mb-2">Your app will appear here</h3>
      <p className="text-xs text-gray-600 leading-relaxed">
        Describe what you want to build in the chat on the left. I'll generate a fully functional web app with live preview.
      </p>
    </div>
  </div>
);

export default PreviewPanel;
