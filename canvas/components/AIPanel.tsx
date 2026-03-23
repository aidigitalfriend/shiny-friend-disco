import React, { useState, useEffect } from 'react';
import { fetchWithCredentials } from '../fetchUtil';
import { PreviewContent } from './PanelPreview';

interface AIPanelProps {
  code?: string;
  language?: string;
  onClose?: () => void;
  onPreviewContent?: (content: PreviewContent) => void;
}

const AIPanel: React.FC<AIPanelProps> = ({ code: editorCode, language: editorLanguage, onClose, onPreviewContent }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [testFramework, setTestFramework] = useState('jest');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [mode, setMode] = useState<'analyze-errors' | 'generate-tests' | 'analyze-refactoring'>('analyze-errors');

  // Sync editor code/language when panel opens
  useEffect(() => {
    if (editorCode) setCode(editorCode);
    if (editorLanguage) setLanguage(editorLanguage);
  }, []);

  const showPreview = (title: string, icon: string, content: string, color: string) => {
    if (!onPreviewContent) return;
    const escaped = content.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    onPreviewContent({
      type: 'html', title, icon,
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>*{box-sizing:border-box;margin:0;padding:0}body{background:#0a0a0a;color:#e5e7eb;font-family:system-ui;padding:24px}h2{font-size:12px;font-weight:700;color:#22d3ee;text-transform:uppercase;letter-spacing:.1em;margin-bottom:16px}pre{background:#0d0d0d;border:1px solid #1f2937;border-radius:8px;padding:16px;font-size:12px;font-family:"SF Mono",monospace;color:${color};white-space:pre-wrap;overflow-wrap:break-word;line-height:1.7}</style></head><body><h2>${icon} ${title}</h2><pre>${escaped}</pre></body></html>`,
    });
  };

  const handleAnalyzeErrors = async () => {
    if (!code || !error) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetchWithCredentials('/api/ai/analyze-errors', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, error }),
      });
      const data = await res.json();
      if (data.success && data.analysis) {
        setResult(data.analysis);
        showPreview('Error Analysis', '🐛', data.analysis, '#86efac');
      } else {
        setResult(data.error || 'Analysis failed');
      }
    } catch (err: any) {
      setResult('Error: ' + err.message);
    }
    setLoading(false);
  };

  const handleGenerateTests = async () => {
    if (!code) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetchWithCredentials('/api/ai/generate-tests', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language }),
      });
      const data = await res.json();
      if (data.success && data.tests) {
        setResult(data.tests);
        showPreview('Generated Tests', '✅', data.tests, '#c4b5fd');
      } else {
        setResult(data.error || 'Test generation failed');
      }
    } catch (err: any) {
      setResult('Error: ' + err.message);
    }
    setLoading(false);
  };

  const handleRefactoring = async () => {
    if (!code) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetchWithCredentials('/api/ai/analyze-refactoring', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (data.success && data.analysis) {
        setResult(data.analysis);
        showPreview('Refactoring Suggestions', '↻', data.analysis, '#fde68a');
      } else {
        setResult(data.error || 'Refactoring analysis failed');
      }
    } catch (err: any) {
      setResult('Error: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0">
        <h3 className="text-xs font-bold text-cyan-400/80 uppercase tracking-widest">AI Code Analysis</h3>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-cyan-400 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 pb-6 space-y-4">
        {/* Mode Selection */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: 'analyze-errors' as const, label: '🐛 Fix Errors' },
            { key: 'generate-tests' as const, label: '✅ Gen Tests' },
            { key: 'analyze-refactoring' as const, label: '↻ Refactor' },
          ].map(m => (
            <button key={m.key} onClick={() => setMode(m.key)}
              className={`py-2 px-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition ${
                mode === m.key ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/30' : 'bg-black/30 border border-gray-800 text-gray-400 hover:text-white hover:border-gray-600'
              }`}
            >{m.label}</button>
          ))}
        </div>

        {/* Code Input */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Code</p>
            {editorCode && (
              <button onClick={() => { setCode(editorCode); if (editorLanguage) setLanguage(editorLanguage); }}
                className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold uppercase tracking-wider transition-colors">
                ↓ Use Editor Code
              </button>
            )}
          </div>
          <textarea value={code} onChange={(e) => setCode(e.target.value)}
            placeholder="Paste your code here or click 'Use Editor Code'..."
            className="w-full p-3 bg-black/50 border border-gray-800 rounded-lg font-mono text-xs text-gray-200 placeholder:text-gray-700 resize-none h-28 focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50 outline-none transition-all"
          />
          {code && <p className="text-[10px] text-gray-600">{code.split('\n').length} lines · {code.length} chars</p>}
        </div>

        {/* Mode-specific inputs */}
        {mode === 'analyze-errors' && (
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Error Message</p>
            <textarea value={error} onChange={(e) => setError(e.target.value)}
              placeholder="Paste the error message..."
              className="w-full p-3 bg-black/50 border border-gray-800 rounded-lg font-mono text-xs text-red-300 placeholder:text-gray-700 resize-none h-20 focus:ring-1 focus:ring-red-500/30 focus:border-red-500/30 outline-none transition-all"
            />
          </div>
        )}

        {mode === 'generate-tests' && (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Language</p>
              <select value={language} onChange={(e) => setLanguage(e.target.value)}
                className="w-full p-2 bg-black/50 border border-gray-800 text-gray-200 text-xs rounded-lg focus:ring-1 focus:ring-cyan-500/50 outline-none">
                <option>javascript</option><option>typescript</option><option>python</option><option>java</option><option>go</option><option>rust</option>
              </select>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Framework</p>
              <select value={testFramework} onChange={(e) => setTestFramework(e.target.value)}
                className="w-full p-2 bg-black/50 border border-gray-800 text-gray-200 text-xs rounded-lg focus:ring-1 focus:ring-cyan-500/50 outline-none">
                <option>jest</option><option>vitest</option><option>mocha</option><option>jasmine</option>
              </select>
            </div>
          </div>
        )}

        {/* Action Button */}
        <button
          onClick={mode === 'analyze-errors' ? handleAnalyzeErrors : mode === 'generate-tests' ? handleGenerateTests : handleRefactoring}
          disabled={loading || !code.trim() || (mode === 'analyze-errors' && !error.trim())}
          className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 text-white hover:from-cyan-500 hover:to-blue-500 disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-500 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-cyan-900/20"
        >
          {loading ? '⏳ Analyzing with AI...' : mode === 'analyze-errors' ? '🐛 Analyze Error' : mode === 'generate-tests' ? '✅ Generate Tests' : '↻ Suggest Refactoring'}
        </button>

        {/* Results */}
        {result && (
          <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">AI Response</p>
            <div className="bg-black/50 rounded-lg p-3 max-h-[200px] overflow-auto">
              <pre className="text-xs text-emerald-300 font-mono whitespace-pre-wrap leading-relaxed">
                {result}
              </pre>
            </div>
          </div>
        )}

        {/* Info */}
        <div className="p-3 bg-black/30 border border-gray-800 rounded-lg">
          <p className="text-[10px] text-gray-600 leading-relaxed">
            Powered by GPT-4.1 Mini. Your code is analyzed securely and not stored. Results appear in the preview panel →
          </p>
        </div>
      </div>
    </div>
  );
};

export default AIPanel;
