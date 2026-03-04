import React, { useState, useEffect } from 'react';
import { fetchWithCredentials } from '../fetchUtil';

const ProjectPanel: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await fetchWithCredentials('/api/project/list?sourceApp=canvas-build', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col gap-4 p-6 bg-gray-900 text-white rounded-lg border border-cyan-500/30 h-full overflow-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-cyan-400">📁 Project Management</h2>
        {onClose && <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button className="py-2 px-3 bg-cyan-600 hover:bg-cyan-700 rounded text-sm font-semibold">
          ➕ New Project
        </button>
        <button onClick={loadProjects} className="py-2 px-3 bg-gray-800 hover:bg-gray-700 rounded text-sm">
          🔄 Refresh
        </button>
      </div>

      {loading ? (
        <div className="text-gray-400 text-sm">Loading projects...</div>
      ) : projects.length > 0 ? (
        <div className="grid gap-2">
          {projects.map((p: any) => (
            <div key={p.id} className="p-3 bg-gray-800 border border-gray-700 rounded cursor-pointer hover:border-cyan-500">
              <div className="font-semibold text-cyan-400">{p.name}</div>
              <div className="text-xs text-gray-400 mt-1">{p.description || 'No description'}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-gray-400 text-sm">No projects yet. Create one to get started.</div>
      )}
    </div>
  );
};

export default ProjectPanel;
