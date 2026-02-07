/**
 * DependenciesPanel — NPM dependencies management
 * Add, remove, update packages with version info
 */
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  Plus,
  Trash2,
  RefreshCw,
  Search,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Check,
  X,
  ExternalLink,
  Loader2,
} from 'lucide-react';

export interface Dependency {
  name: string;
  version: string;
  latestVersion?: string;
  isDev: boolean;
  description?: string;
  hasUpdate?: boolean;
}

interface DependenciesPanelProps {
  dependencies: Dependency[];
  onAdd: (name: string, isDev: boolean) => void;
  onRemove: (name: string) => void;
  onUpdate: (name: string) => void;
  onUpdateAll: () => void;
  isInstalling?: boolean;
  className?: string;
}

const DependenciesPanel: React.FC<DependenciesPanelProps> = ({
  dependencies,
  onAdd,
  onRemove,
  onUpdate,
  onUpdateAll,
  isInstalling = false,
  className = '',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPackage, setNewPackage] = useState('');
  const [isDev, setIsDev] = useState(false);
  const [showDeps, setShowDeps] = useState(true);
  const [showDevDeps, setShowDevDeps] = useState(true);

  const prodDeps = useMemo(() => dependencies.filter((d) => !d.isDev), [dependencies]);
  const devDeps = useMemo(() => dependencies.filter((d) => d.isDev), [dependencies]);
  const updatable = useMemo(() => dependencies.filter((d) => d.hasUpdate), [dependencies]);

  const filteredProd = prodDeps.filter((d) =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredDev = devDeps.filter((d) =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = () => {
    if (!newPackage.trim()) return;
    onAdd(newPackage.trim(), isDev);
    setNewPackage('');
    setShowAddForm(false);
  };

  const DepRow: React.FC<{ dep: Dependency }> = ({ dep }) => (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, height: 0 }}
      className="flex items-center px-3 py-1.5 hover:bg-white/[0.02] group"
    >
      <Package className="w-3 h-3 text-gray-600 mr-2 shrink-0" />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-300 truncate">{dep.name}</span>
          {dep.hasUpdate && (
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" title="Update available" />
          )}
        </div>
      </div>

      <span className="text-[10px] text-gray-600 font-mono mr-1">{dep.version}</span>

      {dep.hasUpdate && dep.latestVersion && (
        <span className="text-[10px] text-cyan-400/60 font-mono mr-2">
          → {dep.latestVersion}
        </span>
      )}

      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        {dep.hasUpdate && (
          <button
            onClick={() => onUpdate(dep.name)}
            className="p-0.5 text-cyan-400/60 hover:text-cyan-400 transition-colors"
            title="Update"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
        )}
        <a
          href={`https://npmjs.com/package/${dep.name}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-0.5 text-gray-500 hover:text-gray-300 transition-colors"
          title="View on npm"
        >
          <ExternalLink className="w-3 h-3" />
        </a>
        <button
          onClick={() => onRemove(dep.name)}
          className="p-0.5 text-gray-500 hover:text-red-400 transition-colors"
          title="Remove"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </motion.div>
  );

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`}>
      {/* Header */}
      <div className="px-3 py-2 border-b border-white/[0.06] flex items-center gap-2">
        <Package className="w-3.5 h-3.5 text-violet-400" />
        <span className="text-xs text-gray-300 font-medium">Dependencies</span>
        <span className="text-[10px] text-gray-600">({dependencies.length})</span>
        <div className="flex-1" />

        {isInstalling && (
          <Loader2 className="w-3 h-3 text-violet-400 animate-spin" />
        )}

        {updatable.length > 0 && (
          <button
            onClick={onUpdateAll}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 transition-colors"
          >
            <ArrowUp className="w-2.5 h-2.5" />
            {updatable.length}
          </button>
        )}

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="p-1 text-gray-500 hover:text-violet-400 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Search */}
      <div className="px-3 py-1.5 border-b border-white/[0.06]">
        <div className="flex items-center bg-white/[0.04] border border-white/[0.06] rounded-lg px-2 py-1 gap-1.5">
          <Search className="w-3 h-3 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search packages..."
            className="flex-1 bg-transparent text-xs text-gray-300 outline-none placeholder-gray-600"
          />
        </div>
      </div>

      {/* Add form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-b border-white/[0.06] overflow-hidden"
          >
            <div className="p-3 space-y-2">
              <input
                type="text"
                value={newPackage}
                onChange={(e) => setNewPackage(e.target.value)}
                placeholder="package-name or package@version"
                className="w-full bg-white/[0.04] border border-white/[0.06] rounded-lg px-3 py-1.5 text-xs text-gray-300 font-mono placeholder-gray-600 outline-none focus:border-violet-500/30"
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                autoFocus
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDev}
                    onChange={(e) => setIsDev(e.target.checked)}
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                      isDev
                        ? 'bg-violet-500/20 border-violet-500/40'
                        : 'bg-white/[0.04] border-white/[0.06]'
                    }`}
                  >
                    {isDev && <Check className="w-2.5 h-2.5 text-violet-400" />}
                  </div>
                  <span className="text-[10px] text-gray-500">Dev dependency</span>
                </label>

                <div className="flex gap-1.5">
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="px-3 py-1 rounded-lg text-[10px] text-gray-400 hover:text-gray-200 bg-white/[0.04]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAdd}
                    disabled={!newPackage.trim()}
                    className="px-3 py-1 rounded-lg text-[10px] font-medium bg-gradient-to-r from-violet-500 to-cyan-500 text-white disabled:opacity-30"
                  >
                    Install
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Deps lists */}
      <div className="flex-1 overflow-y-auto">
        {/* Production */}
        <div>
          <button
            onClick={() => setShowDeps(!showDeps)}
            className="w-full flex items-center px-3 py-1.5 text-[11px] font-medium text-gray-400 hover:text-gray-200"
          >
            {showDeps ? <ChevronDown className="w-3 h-3 mr-1" /> : <ChevronRight className="w-3 h-3 mr-1" />}
            dependencies
            <span className="ml-1.5 text-[10px] text-gray-600">({filteredProd.length})</span>
          </button>
          <AnimatePresence>
            {showDeps && filteredProd.map((dep) => <DepRow key={dep.name} dep={dep} />)}
          </AnimatePresence>
        </div>

        {/* Dev */}
        <div>
          <button
            onClick={() => setShowDevDeps(!showDevDeps)}
            className="w-full flex items-center px-3 py-1.5 text-[11px] font-medium text-gray-400 hover:text-gray-200"
          >
            {showDevDeps ? <ChevronDown className="w-3 h-3 mr-1" /> : <ChevronRight className="w-3 h-3 mr-1" />}
            devDependencies
            <span className="ml-1.5 text-[10px] text-gray-600">({filteredDev.length})</span>
          </button>
          <AnimatePresence>
            {showDevDeps && filteredDev.map((dep) => <DepRow key={dep.name} dep={dep} />)}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default DependenciesPanel;
