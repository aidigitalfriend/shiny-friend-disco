import React, { useState, useEffect } from 'react';
import { fetchWithCredentials } from '../fetchUtil';

interface Database {
  id: string;
  name: string;
  type: 'sqlite' | 'postgres';
  status: 'active' | 'stopped' | 'error';
  size: string;
  tables: number;
}

const DatabasePanel: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const [databases, setDatabases] = useState<Database[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'sqlite' | 'postgres'>('sqlite');
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(true);

  // Load databases from backend on mount
  useEffect(() => {
    setLoadingList(true);
    fetchWithCredentials('/api/workspace/databases', { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.databases) {
          setDatabases(data.databases.map((db: any) => ({
            id: db.id,
            name: db.name,
            type: db.type || 'sqlite',
            status: db.status || 'active',
            size: db.size || '0 KB',
            tables: db.tables || 0,
          })));
        }
      })
      .catch(() => { })
      .finally(() => setLoadingList(false));
  }, []);

  const createDatabase = async () => {
    if (!newName.trim()) return;
    setLoading(true);
    try {
      const res = await fetchWithCredentials('/api/workspace/databases', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), type: newType }),
      });
      const data = await res.json();
      if (data.success && data.database) {
        setDatabases(prev => [...prev, {
          id: data.database.id,
          name: data.database.name,
          type: data.database.type || newType,
          status: data.database.status || 'active',
          size: data.database.size || '0 KB',
          tables: data.database.tables || 0,
        }]);
      }
    } catch (err) {
      console.error('Create database failed:', err);
    } finally {
      setNewName('');
      setShowCreate(false);
      setLoading(false);
    }
  };

  const deleteDatabase = async (id: string) => {
    try {
      await fetchWithCredentials(`/api/workspace/databases/${id}`, { method: 'DELETE', credentials: 'include' });
    } catch { /* continue removing from state */ }
    setDatabases(prev => prev.filter(db => db.id !== id));
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      {/* Fixed Header */}
      <div className="px-6 py-4 flex items-center justify-between shrink-0">
        <h3 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest">Database Management</h3>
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
        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="py-2.5 bg-gradient-to-r from-cyan-600 to-emerald-600 text-white hover:from-cyan-500 hover:to-emerald-500 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-cyan-900/20"
          >
            + New Database
          </button>
          <button className="py-2.5 bg-black/30 border border-gray-800 text-gray-400 hover:text-white hover:border-gray-600 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-colors">
            Import SQL
          </button>
        </div>

        {/* Create Database Form */}
        {showCreate && (
          <div className="p-4 bg-black/30 border border-cyan-500/30 rounded-lg space-y-3">
            <p className="text-[10px] font-bold text-cyan-500/80 uppercase tracking-wider">Create Database</p>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1 tracking-widest">Name</label>
              <input
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="my-database"
                className="w-full p-2.5 text-xs border border-gray-800 bg-black/50 text-gray-200 placeholder:text-gray-700 rounded-lg focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1 tracking-widest">Type</label>
              <select
                value={newType}
                onChange={e => setNewType(e.target.value as 'sqlite' | 'postgres')}
                className="w-full p-2.5 text-xs border border-gray-800 bg-black/50 text-gray-200 rounded-lg focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50 outline-none transition-all"
              >
                <option value="sqlite">SQLite (Embedded)</option>
                <option value="postgres">PostgreSQL</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button
                onClick={createDatabase}
                disabled={loading || !newName.trim()}
                className="flex-1 py-2 bg-gradient-to-r from-cyan-600 to-emerald-600 text-white text-[10px] font-bold rounded-lg uppercase tracking-widest disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-500 transition-all"
              >
                {loading ? 'Creating...' : 'Create'}
              </button>
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 bg-black/30 border border-gray-800 text-gray-400 text-[10px] font-bold rounded-lg uppercase tracking-widest hover:border-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Database List */}
        {loadingList ? (
          <div className="p-4 bg-black/30 border border-gray-800 rounded-lg text-center py-10">
            <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Loading databases...</p>
          </div>
        ) : databases.length === 0 ? (
          <div className="p-4 bg-black/30 border border-gray-800 rounded-lg text-center py-10">
            <p className="text-gray-600 text-xl mb-2">🗄️</p>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">No databases yet</p>
            <p className="text-[10px] text-gray-700 mt-1">Create one to store your app data</p>
          </div>
        ) : (
          databases.map(db => (
            <div key={db.id} className="p-4 bg-black/30 border border-gray-800 rounded-lg hover:border-gray-700 transition-colors">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{db.type === 'postgres' ? '🐘' : '📄'}</span>
                  <div>
                    <p className="text-xs font-bold text-gray-300">{db.name}</p>
                    <p className="text-[10px] text-gray-600">{db.type.toUpperCase()} • {db.tables} tables • {db.size}</p>
                  </div>
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${db.status === 'active' ? 'text-emerald-400 bg-emerald-400/10' :
                    db.status === 'stopped' ? 'text-yellow-400 bg-yellow-400/10' :
                      'text-red-400 bg-red-400/10'
                  }`}>
                  {db.status}
                </span>
              </div>
              <div className="flex gap-2">
                <button className="flex-1 py-1.5 bg-black/30 border border-gray-800 text-gray-500 hover:text-cyan-400 hover:border-gray-600 text-[10px] font-bold rounded uppercase tracking-wider transition-colors">
                  Browse
                </button>
                <button className="flex-1 py-1.5 bg-black/30 border border-gray-800 text-gray-500 hover:text-cyan-400 hover:border-gray-600 text-[10px] font-bold rounded uppercase tracking-wider transition-colors">
                  Backup
                </button>
                <button
                  onClick={() => deleteDatabase(db.id)}
                  className="py-1.5 px-3 bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 text-[10px] font-bold rounded uppercase tracking-wider transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}

        {/* Info */}
        <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Supported Engines</p>
          <div className="flex gap-4">
            <div className="flex items-center gap-1.5">
              <span className="text-sm">📄</span>
              <span className="text-[10px] text-gray-500">SQLite</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm">🐘</span>
              <span className="text-[10px] text-gray-500">PostgreSQL</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DatabasePanel;
