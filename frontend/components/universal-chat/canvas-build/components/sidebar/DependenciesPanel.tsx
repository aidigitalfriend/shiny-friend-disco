'use client';
/**
 * DependenciesPanel — NPM package manager for canvas-build
 */
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, Plus, Trash2, RefreshCw, Search, ArrowUp,
  Check, X, Loader2, ExternalLink, AlertTriangle,
} from 'lucide-react';

export interface Dependency {
  name: string;
  version: string;
  latestVersion?: string;
  isDev: boolean;
  size?: string;
  hasUpdate?: boolean;
}

interface DependenciesPanelProps {
  dependencies: Dependency[];
  onInstall: (name: string, isDev: boolean) => Promise<void>;
  onUninstall: (name: string) => Promise<void>;
  onUpdate: (name: string) => Promise<void>;
  onUpdateAll: () => Promise<void>;
  className?: string;
}

const DependenciesPanel: React.FC<DependenciesPanelProps> = ({
  dependencies, onInstall, onUninstall, onUpdate, onUpdateAll, className = '',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPackage, setNewPackage] = useState('');
  const [isDev, setIsDev] = useState(false);
  const [installing, setInstalling] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'prod' | 'dev'>('all');

  const filtered = useMemo(() => {
    let deps = dependencies;
    if (filter === 'prod') deps = deps.filter(d => !d.isDev);
    if (filter === 'dev') deps = deps.filter(d => d.isDev);
    if (searchQuery) deps = deps.filter(d => d.name.toLowerCase().includes(searchQuery.toLowerCase()));
    return deps;
  }, [dependencies, filter, searchQuery]);

  const updatable = dependencies.filter(d => d.hasUpdate);

  const handleInstall = async () => {
    if (!newPackage.trim()) return;
    setInstalling(newPackage);
    try { await onInstall(newPackage.trim(), isDev); setNewPackage(''); setShowAddForm(false); } finally { setInstalling(null); }
  };

  const handleUninstall = async (name: string) => {
    setInstalling(name);
    try { await onUninstall(name); } finally { setInstalling(null); }
  };

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`}>
      <div className="px-3 py-2 border-b border-white/[0.06] flex items-center gap-2">
        <Package className="w-3.5 h-3.5 text-violet-400" />
        <span className="text-xs text-gray-300 font-medium">Dependencies</span>
        <span className="text-[10px] text-gray-600">({dependencies.length})</span>
        <div className="flex-1" />
        {updatable.length > 0 && (
          <button onClick={onUpdateAll} className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-violet-500/10 text-violet-400 border border-violet-500/20 hover:bg-violet-500/20">
            <ArrowUp className="w-3 h-3" />{updatable.length}
          </button>
        )}
        <button onClick={() => setShowAddForm(!showAddForm)} className="p-1 text-gray-500 hover:text-violet-400"><Plus className="w-3.5 h-3.5" /></button>
      </div>

      {/* Filters */}
      <div className="px-3 py-1.5 border-b border-white/[0.06] space-y-1.5">
        <div className="flex items-center bg-white/[0.04] border border-white/[0.06] rounded-lg px-2 py-1 gap-1.5">
          <Search className="w-3 h-3 text-gray-500" />
          <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search packages..." className="flex-1 bg-transparent text-xs text-gray-300 outline-none placeholder-gray-600" />
        </div>
        <div className="flex gap-0.5">
          {(['all', 'prod', 'dev'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`flex-1 py-0.5 rounded text-[10px] font-medium capitalize ${filter === f ? 'bg-white/[0.08] text-white' : 'text-gray-500 hover:text-gray-300'}`}>{f}</button>
          ))}
        </div>
      </div>

      {/* Add form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-b border-white/[0.06] overflow-hidden">
            <div className="p-3 space-y-2">
              <input type="text" value={newPackage} onChange={e => setNewPackage(e.target.value)} placeholder="package-name" className="w-full bg-white/[0.04] border border-white/[0.06] rounded-lg px-3 py-1.5 text-xs text-gray-300 font-mono placeholder-gray-600 outline-none focus:border-violet-500/30" onKeyDown={e => { if (e.key === 'Enter') handleInstall(); }} />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={isDev} onChange={e => setIsDev(e.target.checked)} className="sr-only" />
                  <div className={`w-4 h-4 rounded border flex items-center justify-center ${isDev ? 'bg-violet-500/20 border-violet-500/40' : 'bg-white/[0.04] border-white/[0.06]'}`}>
                    {isDev && <Check className="w-2.5 h-2.5 text-violet-400" />}
                  </div>
                  <span className="text-[10px] text-gray-500">devDependency</span>
                </label>
                <div className="flex gap-1.5">
                  <button onClick={() => setShowAddForm(false)} className="px-3 py-1 rounded-lg text-[10px] text-gray-400 bg-white/[0.04]">Cancel</button>
                  <button onClick={handleInstall} disabled={!newPackage.trim() || installing === newPackage} className="px-3 py-1 rounded-lg text-[10px] font-medium bg-gradient-to-r from-violet-500 to-cyan-500 text-white disabled:opacity-30 flex items-center gap-1">
                    {installing === newPackage ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}Install
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Package list */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <Package className="w-6 h-6 text-gray-600/40" />
            <span className="text-xs text-gray-500">{searchQuery ? 'No matching packages' : 'No dependencies'}</span>
          </div>
        ) : filtered.map(dep => (
          <motion.div key={dep.name} layout className="border-b border-white/[0.04] px-3 py-1.5 hover:bg-white/[0.02] group">
            <div className="flex items-center gap-2">
              <Package className={`w-3 h-3 shrink-0 ${dep.isDev ? 'text-amber-400' : 'text-cyan-400'}`} />
              <span className="text-xs text-gray-300 font-mono flex-1 truncate">{dep.name}</span>
              <span className="text-[10px] text-gray-600 font-mono">{dep.version}</span>
              {dep.hasUpdate && dep.latestVersion && (
                <button onClick={() => onUpdate(dep.name)} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 opacity-0 group-hover:opacity-100">
                  <ArrowUp className="w-2.5 h-2.5" />{dep.latestVersion}
                </button>
              )}
              <button onClick={() => handleUninstall(dep.name)} className="p-0.5 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100">
                {installing === dep.name ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
              </button>
            </div>
            {dep.size && <span className="text-[9px] text-gray-600 ml-5">{dep.size}</span>}
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default DependenciesPanel;
