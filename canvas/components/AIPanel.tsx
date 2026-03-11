import React, { useState } from 'react';
import { analyzeErrors, generateTests, analyzeForRefactoring } from '@shared/api';

interface AIPanelProps {
  onClose?: () => void;
}

const AIPanel: React.FC<AIPanelProps> = ({ onClose }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [testFramework, setTestFramework] = useState('jest');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [mode, setMode] = useState<'analyze-errors' | 'generate-tests' | 'analyze-refactoring'>('analyze-errors');

  const handleAnalyzeErrors = async () => {
    if (!code || !error) {
      alert('Please enter code and error');
      return;
    }
    setLoading(true);
    try {
      const res = await analyzeErrors(code, error);
      setResult(res);
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
    setLoading(false);
  };

  const handleGenerateTests = async () => {
    if (!code) {
      alert('Please enter code');
      return;
    }
    setLoading(true);
    try {
      const res = await generateTests(code, language);
      setResult(res);
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
    setLoading(false);
  };

  const handleRefactoring = async () => {
    if (!code) {
      alert('Please enter code');
      return;
    }
    setLoading(true);
    try {
      const res = await analyzeForRefactoring(code);
      setResult(res);
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col gap-4 p-6 bg-gray-900 text-white rounded-lg border border-cyan-500/30 h-full overflow-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-cyan-400">🤖 AI Code Analysis</h2>
        {onClose && <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>}
      </div>

      {/* Mode Selection */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => setMode('analyze-errors')}
          className={`py-2 px-3 rounded font-mono text-sm transition ${
            mode === 'analyze-errors' ? 'bg-cyan-600' : 'bg-gray-800 hover:bg-gray-700'
          }`}
        >
          🐛 Fix Errors
        </button>
        <button
          onClick={() => setMode('generate-tests')}
          className={`py-2 px-3 rounded font-mono text-sm transition ${
            mode === 'generate-tests' ? 'bg-cyan-600' : 'bg-gray-800 hover:bg-gray-700'
          }`}
        >
          ✓ Generate Tests
        </button>
        <button
          onClick={() => setMode('analyze-refactoring')}
          className={`py-2 px-3 rounded font-mono text-sm transition ${
            mode === 'analyze-refactoring' ? 'bg-cyan-600' : 'bg-gray-800 hover:bg-gray-700'
          }`}
        >
          ↻ Refactor
        </button>
      </div>

      {/* Code Input */}
      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Paste your code here..."
        className="p-3 bg-gray-800 border border-gray-700 rounded font-mono text-sm text-white resize-none h-32"
      />

      {/* Mode-specific inputs */}
      {mode === 'analyze-errors' && (
        <textarea
          value={error}
          onChange={(e) => setError(e.target.value)}
          placeholder="Paste the error message here..."
          className="p-3 bg-gray-800 border border-gray-700 rounded font-mono text-sm text-white resize-none h-24"
        />
      )}

      {mode === 'generate-tests' && (
        <select
          value={testFramework}
          onChange={(e) => setTestFramework(e.target.value)}
          className="p-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
        >
          <option>jest</option>
          <option>vitest</option>
          <option>mocha</option>
          <option>jasmine</option>
        </select>
      )}

      {/* Action Button */}
      <button
        onClick={
          mode === 'analyze-errors'
            ? handleAnalyzeErrors
            : mode === 'generate-tests'
            ? handleGenerateTests
            : handleRefactoring
        }
        disabled={loading}
        className="py-2 px-4 bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-700 text-white rounded font-semibold transition"
      >
        {loading ? '⏳ Processing...' : 'Analyze with AI'}
      </button>

      {/* Results */}
      {result && (
        <div className="p-4 bg-gray-800 border border-gray-700 rounded overflow-auto max-h-64">
          <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

export default AIPanel;
