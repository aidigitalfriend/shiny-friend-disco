'use client';
/**
 * DatabasePanel — Database schema viewer & query runner for canvas-build
 */
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Database, Table, Key, Hash, Type, Calendar, ChevronRight,
  ChevronDown, Play, Loader2, RefreshCw, Copy, Check, X,
} from 'lucide-react';

interface Column {
  name: string;
  type: string;
  nullable: boolean;
  isPrimary: boolean;
  isUnique: boolean;
  defaultValue?: string;
}

interface TableSchema {
  name: string;
  columns: Column[];
  rowCount?: number;
}

interface QueryResult {
  columns: string[];
  rows: (string | number | boolean | null)[][];
  rowCount: number;
  duration: number;
}

interface DatabasePanelProps {
  projectId: string;
  className?: string;
}

const typeIcons: Record<string, React.ReactNode> = {
  integer: <Hash size={10} className="text-blue-400" />,
  varchar: <Type size={10} className="text-emerald-400" />,
  text: <Type size={10} className="text-emerald-400" />,
  boolean: <Check size={10} className="text-amber-400" />,
  timestamp: <Calendar size={10} className="text-violet-400" />,
  uuid: <Key size={10} className="text-cyan-400" />,
};

const DatabasePanel: React.FC<DatabasePanelProps> = ({ projectId, className = '' }) => {
  const [tables, setTables] = useState<TableSchema[]>([]);
  const [expandedTable, setExpandedTable] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRunningQuery, setIsRunningQuery] = useState(false);
  const [view, setView] = useState<'schema' | 'query'>('schema');
  const [copied, setCopied] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadSchema = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const res = await fetch(`/api/database/${projectId}/schema`, { credentials: 'include' });
      if (!res.ok) {
        setApiError(res.status === 404 ? 'Database inspection is not yet available for this project.' : `Server error (${res.status})`);
        return;
      }
      const data = await res.json();
      if (data.success) setTables(data.tables || []);
    } catch {
      setApiError('Database service is not available yet.');
    } finally { setIsLoading(false); }
  }, [projectId]);

  useEffect(() => { loadSchema(); }, [loadSchema]);

  const runQuery = async () => {
    if (!query.trim()) return;
    setIsRunningQuery(true);
    setQueryResult(null);
    try {
      const res = await fetch(`/api/database/${projectId}/query`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ query }),
      });
      if (!res.ok) {
        setApiError(res.status === 404 ? 'Query execution is not yet available.' : `Server error (${res.status})`);
        return;
      }
      const data = await res.json();
      if (data.success) setQueryResult(data.result);
    } catch {
      setApiError('Failed to execute query.');
    } finally { setIsRunningQuery(false); }
  };

  const copyQuery = async () => {
    await navigator.clipboard.writeText(query);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`}>
      <div className="px-3 py-2 border-b border-white/[0.06] flex items-center gap-2">
        <Database className="w-3.5 h-3.5 text-violet-400" />
        <span className="text-xs text-gray-300 font-medium">Database</span>
        <div className="flex-1" />
        <button onClick={loadSchema} className="p-1 text-gray-500 hover:text-gray-300"><RefreshCw className="w-3.5 h-3.5" /></button>
      </div>

      <div className="flex border-b border-white/[0.06]">
        {(['schema', 'query'] as const).map(v => (
          <button key={v} onClick={() => setView(v)} className={`flex-1 py-1.5 text-[11px] font-medium transition-colors border-b-2 capitalize ${view === v ? 'text-white border-violet-500' : 'text-gray-500 border-transparent hover:text-gray-300'}`}>{v}</button>
        ))}
      </div>

      {view === 'schema' ? (
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-gray-500" /></div>
          ) : apiError ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2 px-4">
              <Database className="w-6 h-6 text-gray-600/40" />
              <span className="text-xs text-gray-500 text-center">{apiError}</span>
              <span className="text-[10px] text-gray-600">This feature requires a database-enabled project.</span>
            </div>
          ) : tables.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <Database className="w-6 h-6 text-gray-600/40" />
              <span className="text-xs text-gray-500">No tables found</span>
            </div>
          ) : tables.map(table => (
            <div key={table.name} className="border-b border-white/[0.04]">
              <button onClick={() => setExpandedTable(expandedTable === table.name ? null : table.name)} className="flex items-center gap-2 w-full px-3 py-2 hover:bg-white/[0.02] text-left">
                {expandedTable === table.name ? <ChevronDown className="w-3 h-3 text-gray-500" /> : <ChevronRight className="w-3 h-3 text-gray-500" />}
                <Table className="w-3 h-3 text-cyan-400" />
                <span className="text-xs text-gray-300 font-mono">{table.name}</span>
                {table.rowCount !== undefined && <span className="text-[10px] text-gray-600 ml-auto">{table.rowCount} rows</span>}
              </button>
              <AnimatePresence>
                {expandedTable === table.name && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="px-3 pb-2 space-y-0.5">
                      {table.columns.map(col => (
                        <div key={col.name} className="flex items-center gap-1.5 pl-6 py-0.5 text-[10px]">
                          {col.isPrimary ? <Key size={10} className="text-amber-400 shrink-0" /> : typeIcons[col.type.toLowerCase()] || <Hash size={10} className="text-gray-500 shrink-0" />}
                          <span className="text-gray-300 font-mono">{col.name}</span>
                          <span className="text-gray-600 font-mono">{col.type}</span>
                          {!col.nullable && <span className="text-red-400/60 text-[9px]">NOT NULL</span>}
                          {col.isUnique && <span className="text-cyan-400/60 text-[9px]">UNIQUE</span>}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex-1 flex flex-col">
          <div className="p-3 border-b border-white/[0.06]">
            <div className="relative">
              <textarea value={query} onChange={e => setQuery(e.target.value)} placeholder="SELECT * FROM users LIMIT 10;" rows={3} className="w-full bg-white/[0.04] border border-white/[0.06] rounded-lg px-3 py-2 text-xs text-gray-300 font-mono placeholder-gray-600 outline-none focus:border-violet-500/30 resize-none" onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) runQuery(); }} />
            </div>
            <div className="flex items-center gap-2 mt-2">
              <button onClick={runQuery} disabled={isRunningQuery || !query.trim()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-violet-500 to-cyan-500 text-white disabled:opacity-30 transition-opacity">
                {isRunningQuery ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}Run Query
              </button>
              <button onClick={copyQuery} className="p-1.5 text-gray-500 hover:text-gray-300">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <span className="text-[10px] text-gray-600 ml-auto">Cmd+Enter to run</span>
            </div>
          </div>

          {queryResult && (
            <div className="flex-1 overflow-auto">
              <div className="px-3 py-1.5 bg-white/[0.02] border-b border-white/[0.06] flex items-center justify-between">
                <span className="text-[10px] text-gray-500">{queryResult.rowCount} row{queryResult.rowCount !== 1 ? 's' : ''}</span>
                <span className="text-[10px] text-gray-600">{queryResult.duration}ms</span>
              </div>
              <table className="w-full text-[10px]">
                <thead><tr className="border-b border-white/[0.06]">{queryResult.columns.map(col => <th key={col} className="px-2 py-1 text-left text-gray-500 font-mono font-medium">{col}</th>)}</tr></thead>
                <tbody>{queryResult.rows.map((row, i) => <tr key={i} className="border-b border-white/[0.04] hover:bg-white/[0.02]">{row.map((cell, j) => <td key={j} className="px-2 py-1 text-gray-400 font-mono truncate max-w-[120px]">{cell === null ? <span className="text-gray-600 italic">null</span> : String(cell)}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DatabasePanel;
