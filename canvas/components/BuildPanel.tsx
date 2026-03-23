import React, { useState, useEffect, useRef } from 'react';
import { PreviewContent } from './PanelPreview';

interface BuildLog {
  timestamp: string;
  type: 'info' | 'error' | 'success' | 'warning';
  message: string;
}

interface BuildPanelProps {
  code?: string;
  language?: string;
  files?: Record<string, string>;
  appName?: string;
  onClose?: () => void;
  onPreviewContent?: (content: PreviewContent) => void;
}

const BuildPanel: React.FC<BuildPanelProps> = ({ code, language, files, appName, onClose, onPreviewContent }) => {
  const [status, setStatus] = useState<'idle' | 'building' | 'success' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<BuildLog[]>([]);
  const [minify, setMinify] = useState(true);
  const [sourceMaps, setSourceMaps] = useState(false);
  const [analyzeBundle, setAnalyzeBundle] = useState(true);
  const [buildOutput, setBuildOutput] = useState<{ html: string; size: number; fileCount: number } | null>(null);
  const cancelRef = useRef(false);

  const buildLog = (type: BuildLog['type'], message: string, current: BuildLog[]): BuildLog[] =>
    [...current.slice(-100), { timestamp: new Date().toLocaleTimeString(), type, message }];

  const pushPreview = (currentLogs: BuildLog[], currentStatus: string, currentProgress: number) => {
    if (!onPreviewContent) return;
    const statusColor =
      currentStatus === 'success' ? '#10b981' :
      currentStatus === 'failed'  ? '#ef4444' :
      currentStatus === 'building'? '#f59e0b' : '#6b7280';
    const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0a0a;color:#e5e7eb;font-family:'SF Mono','Fira Code',monospace;padding:24px}
.header{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
h2{font-size:13px;font-weight:700;color:#818cf8;text-transform:uppercase;letter-spacing:.1em}
.badge{font-size:10px;font-weight:700;padding:3px 10px;border-radius:20px;color:${statusColor};border:1px solid ${statusColor}40;background:${statusColor}10}
.pw{height:6px;background:#1f2937;border-radius:4px;overflow:hidden;margin:0 0 16px}
.pb{height:100%;width:${currentProgress}%;background:${currentStatus === 'failed' ? '#ef4444' : '#6366f1'};border-radius:4px;transition:width 0.3s ease}
.log-box{background:#0d0d0d;border:1px solid #1f2937;border-radius:10px;padding:16px}
.line{font-size:11px;line-height:1.7}
.s{color:#10b981}.e{color:#ef4444}.w{color:#f59e0b}.i{color:#6b7280}.ts{color:#374151}
</style>
</head><body>
<div class="header"><h2>🔨 Build Output</h2><span class="badge">${currentStatus.toUpperCase()}${currentProgress > 0 ? ' · ' + currentProgress + '%' : ''}</span></div>
${currentProgress > 0 ? '<div class="pw"><div class="pb"></div></div>' : ''}
<div class="log-box">
${currentLogs.length === 0
  ? '<div class="line i" style="font-style:italic">Waiting for build to start...</div>'
  : currentLogs.map(l => {
      const cls = l.type === 'success' ? 's' : l.type === 'error' ? 'e' : l.type === 'warning' ? 'w' : 'i';
      const icon = l.type === 'success' ? '✅' : l.type === 'error' ? '❌' : l.type === 'warning' ? '⚠️' : 'ℹ️';
      return '<div class="line ' + cls + '"><span class="ts">[' + l.timestamp + ']</span> ' + icon + ' ' + l.message + '</div>';
    }).join('')}
</div>
</body></html>`;
    onPreviewContent({ type: 'html', title: 'BUILD_OUTPUT', icon: '🔨', html });
  };

  // Get real file info
  const getFileMap = (): Record<string, string> => {
    if (files && Object.keys(files).length > 0) return files;
    if (code) return { 'index.html': code };
    return {};
  };

  const startBuild = async () => {
    const fileMap = getFileMap();
    if (Object.keys(fileMap).length === 0) {
      const errLogs = buildLog('error', '❌ No files to build. Generate an app first.', []);
      setLogs(errLogs);
      pushPreview(errLogs, 'failed', 0);
      setStatus('failed');
      return;
    }

    cancelRef.current = false;
    setStatus('building');
    setProgress(0);
    setBuildOutput(null);

    const fileNames = Object.keys(fileMap);
    const totalFiles = fileNames.length;
    const totalSize = Object.values(fileMap).reduce((sum, c) => sum + c.length, 0);
    let curLogs: BuildLog[] = [];

    // Step 1: Analyze source files
    curLogs = buildLog('info', `🚀 Starting build for ${appName || 'app'}...`, curLogs);
    curLogs = buildLog('info', `📁 Source: ${totalFiles} file${totalFiles !== 1 ? 's' : ''} (${(totalSize / 1024).toFixed(1)} KB)`, curLogs);
    setLogs(curLogs);
    pushPreview(curLogs, 'building', 5);
    setProgress(5);
    await new Promise(r => setTimeout(r, 200));
    if (cancelRef.current) return;

    // Step 2: Identify file types
    const htmlFiles = fileNames.filter(f => f.endsWith('.html'));
    const cssFiles = fileNames.filter(f => f.endsWith('.css'));
    const jsFiles = fileNames.filter(f => f.match(/\.(js|ts|jsx|tsx)$/));
    const otherFiles = fileNames.filter(f => !f.match(/\.(html|css|js|ts|jsx|tsx)$/));

    curLogs = buildLog('info', `📦 Files: ${htmlFiles.length} HTML, ${cssFiles.length} CSS, ${jsFiles.length} JS/TS${otherFiles.length ? `, ${otherFiles.length} other` : ''}`, curLogs);
    setLogs(curLogs);
    pushPreview(curLogs, 'building', 15);
    setProgress(15);
    await new Promise(r => setTimeout(r, 150));
    if (cancelRef.current) return;

    // Step 3: Process CSS
    let bundledCss = '';
    if (cssFiles.length > 0) {
      curLogs = buildLog('info', `🎨 Processing ${cssFiles.length} stylesheet${cssFiles.length !== 1 ? 's' : ''}...`, curLogs);
      setLogs(curLogs);
      pushPreview(curLogs, 'building', 30);
      setProgress(30);

      for (const cssFile of cssFiles) {
        bundledCss += `/* ${cssFile} */\n${fileMap[cssFile]}\n`;
      }

      if (minify) {
        bundledCss = bundledCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};:,])\s*/g, '$1').trim();
        curLogs = buildLog('info', `🗜️ CSS minified: ${cssFiles.reduce((s, f) => s + fileMap[f].length, 0)} → ${bundledCss.length} bytes`, curLogs);
      }
      setLogs(curLogs);
      await new Promise(r => setTimeout(r, 150));
      if (cancelRef.current) return;
    }
    setProgress(40);

    // Step 4: Process JavaScript
    let bundledJs = '';
    if (jsFiles.length > 0) {
      curLogs = buildLog('info', `📝 Processing ${jsFiles.length} script${jsFiles.length !== 1 ? 's' : ''}...`, curLogs);
      setLogs(curLogs);
      pushPreview(curLogs, 'building', 50);
      setProgress(50);

      for (const jsFile of jsFiles) {
        bundledJs += `// --- ${jsFile} ---\n${fileMap[jsFile]}\n`;
      }

      if (minify) {
        // Basic minification: remove comments and excess whitespace
        const originalLen = bundledJs.length;
        bundledJs = bundledJs.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n/g, '\n').trim();
        curLogs = buildLog('info', `🗜️ JS minified: ${originalLen} → ${bundledJs.length} bytes (${((1 - bundledJs.length / originalLen) * 100).toFixed(0)}% reduction)`, curLogs);
      }
      setLogs(curLogs);
      await new Promise(r => setTimeout(r, 200));
      if (cancelRef.current) return;
    }
    setProgress(65);

    // Step 5: Bundle into single HTML
    curLogs = buildLog('info', '📦 Bundling into single HTML file...', curLogs);
    setLogs(curLogs);
    pushPreview(curLogs, 'building', 75);
    setProgress(75);

    let outputHtml = '';
    const mainHtml = htmlFiles.length > 0 ? fileMap[htmlFiles.find(f => f === 'index.html') || htmlFiles[0]] : '';

    if (mainHtml) {
      outputHtml = mainHtml;
      // Inject bundled CSS if not already inline
      if (bundledCss && !outputHtml.includes(bundledCss.slice(0, 50))) {
        const cssTag = `<style>\n${bundledCss}\n</style>`;
        if (outputHtml.includes('</head>')) {
          outputHtml = outputHtml.replace('</head>', cssTag + '\n</head>');
        } else {
          outputHtml = cssTag + '\n' + outputHtml;
        }
      }
      // Inject bundled JS if not already inline
      if (bundledJs && !outputHtml.includes(bundledJs.slice(0, 50))) {
        const jsTag = `<script>\n${bundledJs}\n</script>`;
        if (outputHtml.includes('</body>')) {
          outputHtml = outputHtml.replace('</body>', jsTag + '\n</body>');
        } else {
          outputHtml += '\n' + jsTag;
        }
      }
    } else {
      // No HTML file — wrap JS/CSS in a basic HTML page
      outputHtml = `<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${appName || 'App'}</title>${bundledCss ? `\n<style>\n${bundledCss}\n</style>` : ''}</head><body>\n${bundledJs ? `<script>\n${bundledJs}\n</script>` : ''}\n</body></html>`;
    }

    await new Promise(r => setTimeout(r, 200));
    if (cancelRef.current) return;
    setProgress(85);

    // Step 6: Bundle analysis
    if (analyzeBundle) {
      curLogs = buildLog('info', '📊 Analyzing bundle...', curLogs);
      setLogs(curLogs);
      pushPreview(curLogs, 'building', 90);
      setProgress(90);

      const outputSize = new Blob([outputHtml]).size;
      const inputSize = totalSize;
      const ratio = ((1 - outputSize / Math.max(inputSize, 1)) * 100).toFixed(1);

      curLogs = buildLog('info', `📊 Bundle: ${(outputSize / 1024).toFixed(1)} KB output from ${(inputSize / 1024).toFixed(1)} KB input (${Number(ratio) > 0 ? ratio + '% savings' : 'no compression'})`, curLogs);
      curLogs = buildLog('info', `📊 HTML: ${/<!DOCTYPE/i.test(outputHtml) ? 'Valid DOCTYPE' : 'No DOCTYPE'} · CSS inlined: ${bundledCss.length > 0 ? 'Yes' : 'No'} · JS inlined: ${bundledJs.length > 0 ? 'Yes' : 'No'}`, curLogs);
      setLogs(curLogs);
      await new Promise(r => setTimeout(r, 200));
      if (cancelRef.current) return;
    }
    setProgress(95);

    // Step 7: Complete
    curLogs = buildLog('success', `✅ Build complete! Output: ${(new Blob([outputHtml]).size / 1024).toFixed(1)} KB`, curLogs);
    setLogs(curLogs);
    setProgress(100);
    setStatus('success');
    setBuildOutput({ html: outputHtml, size: new Blob([outputHtml]).size, fileCount: totalFiles });

    // Show the built output in preview
    if (onPreviewContent) {
      onPreviewContent({ type: 'html', title: 'BUILD_PREVIEW', icon: '🔨', html: outputHtml });
    }
  };

  const cancelBuild = () => {
    cancelRef.current = true;
    setStatus('idle');
    setProgress(0);
    const updated = buildLog('warning', '⚠️ Build cancelled by user', logs);
    setLogs(updated);
    pushPreview(updated, 'idle', progress);
  };

  const showBuildLogs = () => {
    pushPreview(logs, status, progress);
  };

  const showBuildPreview = () => {
    if (buildOutput?.html && onPreviewContent) {
      onPreviewContent({ type: 'html', title: 'BUILD_PREVIEW', icon: '🔨', html: buildOutput.html });
    }
  };

  const getLogColor = (type: BuildLog['type']) => {
    switch (type) {
      case 'error': return 'text-red-400';
      case 'success': return 'text-emerald-400';
      case 'warning': return 'text-yellow-400';
      default: return 'text-gray-500';
    }
  };

  const fileMap = getFileMap();
  const fileCount = Object.keys(fileMap).length;
  const totalSize = Object.values(fileMap).reduce((sum, c) => sum + c.length, 0);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0">
        <h3 className="text-xs font-bold text-indigo-400/80 uppercase tracking-widest">Build & Preview</h3>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-indigo-400 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 pb-6 space-y-4">
        {/* Source info */}
        <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Source Files</p>
          {fileCount > 0 ? (
            <div className="space-y-1.5">
              {Object.entries(fileMap).slice(0, 8).map(([name, content]) => (
                <div key={name} className="flex items-center justify-between">
                  <span className="text-[10px] text-gray-400 font-mono truncate flex-1 mr-2">
                    {name.endsWith('.html') ? '📄' : name.endsWith('.css') ? '🎨' : name.match(/\.(js|ts)/) ? '📝' : '📎'} {name}
                  </span>
                  <span className="text-[10px] text-gray-600">{(content.length / 1024).toFixed(1)} KB</span>
                </div>
              ))}
              {fileCount > 8 && <p className="text-[10px] text-gray-600 italic">+{fileCount - 8} more files</p>}
              <div className="border-t border-gray-800 pt-1.5 mt-1.5 flex justify-between">
                <span className="text-[10px] text-gray-500 font-bold">{fileCount} files total</span>
                <span className="text-[10px] text-gray-500 font-bold">{(totalSize / 1024).toFixed(1)} KB</span>
              </div>
            </div>
          ) : (
            <p className="text-[10px] text-gray-600 italic">No files detected. Generate an app first.</p>
          )}
        </div>

        {/* Status bar */}
        <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
          <div className="flex justify-between items-center mb-2">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Status</p>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${
              status === 'building' ? 'text-yellow-400' :
              status === 'success' ? 'text-emerald-400' :
              status === 'failed'  ? 'text-red-400' :
              'text-gray-600'
            }`}>{status}</span>
          </div>
          <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                status === 'success' ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.4)]' :
                status === 'failed'  ? 'bg-red-500' :
                'bg-indigo-500 shadow-[0_0_6px_rgba(99,102,241,0.4)]'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          {progress > 0 && <p className="text-[10px] text-gray-600 mt-1">{progress}% complete</p>}
        </div>

        {/* Actions */}
        {status === 'building' ? (
          <button onClick={cancelBuild} className="w-full py-2.5 bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-colors">
            ⏹ Cancel Build
          </button>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button onClick={startBuild} disabled={fileCount === 0}
                className="py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-500 hover:to-purple-500 disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-500 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all">
                ▶ Build
              </button>
              <button onClick={() => { setLogs([]); setBuildOutput(null); setProgress(0); setStatus('idle'); if (onPreviewContent) onPreviewContent({ type: 'empty' }); }}
                className="py-2.5 bg-black/30 border border-gray-800 text-gray-400 hover:text-white hover:border-gray-600 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-colors">
                Clear
              </button>
            </div>
            {buildOutput && (
              <div className="grid grid-cols-2 gap-2">
                <button onClick={showBuildPreview}
                  className="py-2 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/30 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-colors">
                  👁 Preview
                </button>
                <button onClick={showBuildLogs}
                  className="py-2 bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/30 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-colors">
                  📋 Build Logs
                </button>
              </div>
            )}
          </div>
        )}

        {/* Build Options */}
        <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-3">Options</p>
          <div className="space-y-2.5">
            {[
              { label: 'Minify Output', checked: minify, toggle: () => setMinify(v => !v) },
              { label: 'Source Maps', checked: sourceMaps, toggle: () => setSourceMaps(v => !v) },
              { label: 'Analyze Bundle', checked: analyzeBundle, toggle: () => setAnalyzeBundle(v => !v) },
            ].map(opt => (
              <label key={opt.label} className="flex items-center justify-between cursor-pointer group">
                <span className="text-xs text-gray-400 group-hover:text-gray-200 transition-colors">{opt.label}</span>
                <div onClick={opt.toggle} className={`w-8 h-4 rounded-full transition-colors cursor-pointer flex items-center ${opt.checked ? 'bg-indigo-600' : 'bg-gray-700'}`}>
                  <div className={`w-3 h-3 rounded-full bg-white transition-transform mx-0.5 ${opt.checked ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Build output info */}
        {buildOutput && (
          <div className="p-4 bg-black/30 border border-emerald-500/20 rounded-lg">
            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-2">Build Output</p>
            <div className="grid grid-cols-3 gap-2">
              <div className="text-center">
                <p className="text-sm font-bold text-white">{(buildOutput.size / 1024).toFixed(1)}</p>
                <p className="text-[10px] text-gray-500">KB</p>
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-white">{buildOutput.fileCount}</p>
                <p className="text-[10px] text-gray-500">Files</p>
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-white">1</p>
                <p className="text-[10px] text-gray-500">Bundle</p>
              </div>
            </div>
          </div>
        )}

        {/* Recent Logs */}
        <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Recent Logs</p>
          <div className="bg-black/50 rounded-lg p-3 min-h-[80px] max-h-[140px] overflow-auto font-mono">
            {logs.length === 0 ? (
              <p className="text-[10px] text-gray-700 italic">Build logs will appear here and in preview →</p>
            ) : (
              <div className="space-y-1">
                {logs.slice(-8).map((log, i) => (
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
