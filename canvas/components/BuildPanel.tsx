import React, { useState } from 'react';

interface BuildLog {
  timestamp: string;
  type: 'info' | 'error' | 'success' | 'warning';
  message: string;
}

const BuildPanel: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const [status, setStatus] = useState<'idle' | 'building' | 'success' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<BuildLog[]>([]);
  const [minify, setMinify] = useState(true);
  const [sourceMaps, setSourceMaps] = useState(true);
  const [analyzeBundle, setAnalyzeBundle] = useState(false);

  const addLog = (type: BuildLog['type'], message: string) => {
    setLogs(prev => [...prev.slice(-100), {
      timestamp: new Date().toLocaleTimeString(),
      type,
      message
    }]);
  };

  const startBuild = async () => {
    setStatus('building');
    setProgress(0);
    setLogs([]);
    addLog('info', '🚀 Starting build process...');

    const steps = [
      { progress: 10, msg: '📦 Installing dependencies...' },
      { progress: 30, msg: '🔍 Type checking...' },
      { progress: 50, msg: '📝 Compiling TypeScript...' },
      { progress: 70, msg: '🎨 Processing CSS...' },
      { progress: 85, msg: '📦 Bundling assets...' },
      { progress: 95, msg: '🗜️ Optimizing output...' },
      { progress: 100, msg: '✅ Build complete!' },
    ];

    for (const step of steps) {
      await new Promise(r => setTimeout(r, 500));
      setProgress(step.progress);
      addLog(step.progress === 100 ? 'success' : 'info', step.msg);
    }
    setStatus('success');
  };

  const cancelBuild = () => {
    setStatus('idle');
    setProgress(0);
    addLog('warning', '⚠️ Build cancelled by user');
  };

  const getLogColor = (type: BuildLog['type']) => {
    switch (type) {
      case 'error': return 'text-red-400';
      case 'success': return 'text-emerald-400';
      case 'warning': return 'text-yellow-400';
      default: return 'text-gray-500';
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      {/* Fixed Header */}
      <div className="px-6 py-4 flex items-center justify-between shrink-0">
        <h3 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest">Build & Orchestration</h3>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-cyan-400 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 pb-6 space-y-4">
        {/* Build Status */}
        <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
          <div className="flex justify-between items-center mb-2">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Status</p>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${
              status === 'building' ? 'text-yellow-400' :
              status === 'success' ? 'text-emerald-400' :
              status === 'failed' ? 'text-red-400' :
              'text-gray-600'
            }`}>
              {status}
            </span>
          </div>
          <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                status === 'success' ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.4)]' :
                status === 'failed' ? 'bg-red-500' :
                'bg-cyan-500 shadow-[0_0_6px_rgba(34,211,238,0.4)]'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          {progress > 0 && <p className="text-[10px] text-gray-600 mt-1">{progress}% complete</p>}
        </div>

        {/* Action Buttons */}
        {status === 'building' ? (
          <button onClick={cancelBuild} className="w-full py-2.5 bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-colors">
            ⏹ Cancel Build
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button onClick={startBuild} className="py-2.5 bg-gradient-to-r from-cyan-600 to-emerald-600 text-white hover:from-cyan-500 hover:to-emerald-500 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-cyan-900/20">
              ▶ Start Build
            </button>
            <button onClick={() => setLogs([])} className="py-2.5 bg-black/30 border border-gray-800 text-gray-400 hover:text-white hover:border-gray-600 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-colors">
              Clear Logs
            </button>
          </div>
        )}

        {/* Build Options */}
        <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-3">Options</p>
          <div className="space-y-2.5">
            {[
              { label: 'Minify Output', checked: minify, toggle: () => setMinify(!minify) },
              { label: 'Source Maps', checked: sourceMaps, toggle: () => setSourceMaps(!sourceMaps) },
              { label: 'Analyze Bundle', checked: analyzeBundle, toggle: () => setAnalyzeBundle(!analyzeBundle) },
            ].map(opt => (
              <label key={opt.label} className="flex items-center justify-between cursor-pointer group">
                <span className="text-xs text-gray-400 group-hover:text-gray-200 transition-colors">{opt.label}</span>
                <div
                  onClick={opt.toggle}
                  className={`w-8 h-4 rounded-full transition-colors cursor-pointer flex items-center ${
                    opt.checked ? 'bg-cyan-600 shadow-[0_0_8px_rgba(34,211,238,0.3)]' : 'bg-gray-700'
                  }`}
                >
                  <div className={`w-3 h-3 rounded-full bg-white transition-transform mx-0.5 ${opt.checked ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Build Logs */}
        <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-3">Build Logs</p>
          <div className="bg-black/50 rounded-lg p-3 min-h-[150px] max-h-[250px] overflow-auto font-mono">
            {logs.length === 0 ? (
              <p className="text-[10px] text-gray-700 italic">No build logs yet...</p>
            ) : (
              <div className="space-y-1">
                {logs.map((log, i) => (
                  <div key={i} className={`text-[10px] ${getLogColor(log.type)}`}>
                    <span className="text-gray-700">[{log.timestamp}]</span> {log.message}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuildPanel;
