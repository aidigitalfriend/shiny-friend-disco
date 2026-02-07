import React from 'react';

export interface DeployState {
  subdomain: string;
  checking: boolean;
  available: boolean | null;
  suggestion: string;
  deploying: boolean;
  deployedUrl: string | null;
  error: string | null;
}

interface DeployDrawerProps {
  deploy: DeployState;
  hasApp: boolean;
  onSubdomainChange: (value: string) => void;
  onCheckSubdomain: (subdomain: string) => void;
  onDeploy: () => void;
}

const DeployDrawer: React.FC<DeployDrawerProps> = ({
  deploy,
  hasApp,
  onSubdomainChange,
  onCheckSubdomain,
  onDeploy,
}) => {
  if (!hasApp) {
    return (
      <div className="px-4 py-3 bg-[#0c0c16] border-b border-white/[0.06] flex items-center gap-4 animate-in slide-in-from-top">
        <p className="text-xs text-gray-500 flex-1">
          Generate an app first, then deploy it to your own subdomain.
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 py-3 bg-[#0c0c16] border-b border-white/[0.06] flex items-center gap-4 animate-in slide-in-from-top">
      {/* Subdomain input */}
      <div className="flex items-center bg-white/[0.04] rounded-xl border border-white/[0.08] overflow-hidden flex-1 max-w-md focus-within:border-emerald-500/30">
        <input
          type="text"
          value={deploy.subdomain}
          onChange={(e) => {
            const v = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
            onSubdomainChange(v);
          }}
          onBlur={() => onCheckSubdomain(deploy.subdomain)}
          placeholder="your-app-name"
          className="flex-1 px-3 py-2 text-sm bg-transparent outline-none text-gray-200 placeholder-gray-600"
        />
        <span className="text-xs text-gray-600 pr-3 whitespace-nowrap font-mono">.onelastai.co</span>
      </div>

      {/* Status indicators */}
      {deploy.checking && <span className="text-[10px] text-gray-500 animate-pulse">Checking...</span>}
      {deploy.available === true && <span className="text-[10px] text-emerald-400 font-medium">✓ Available</span>}
      {deploy.available === false && (
        <span className="text-[10px] text-red-400">
          ✗ Taken{deploy.suggestion ? ` — try "${deploy.suggestion}"` : ''}
        </span>
      )}

      {/* Deploy button */}
      <button
        onClick={onDeploy}
        disabled={deploy.deploying || !deploy.subdomain || deploy.available === false}
        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl disabled:opacity-30 transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
      >
        {deploy.deploying ? (
          <>
            <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Deploying
          </>
        ) : (
          'Deploy Now'
        )}
      </button>

      {/* Live URL */}
      {deploy.deployedUrl && (
        <a
          href={deploy.deployedUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-medium"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live: {deploy.deployedUrl.replace('https://', '')}
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      )}

      {/* Error */}
      {deploy.error && <span className="text-xs text-red-400">{deploy.error}</span>}
    </div>
  );
};

export default DeployDrawer;
