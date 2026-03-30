import React, { useState, useEffect } from 'react';
import { fetchWithCredentials } from '../fetchUtil';
import { PreviewContent } from './PanelPreview';

interface Collaborator {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'editor' | 'viewer';
  status: 'online' | 'offline' | 'away' | 'pending' | 'accepted';
  color: string;
}

interface PendingInvite {
  id: string;
  email: string;
  role: 'editor' | 'viewer';
}

const COLORS = ['#22d3ee', '#a78bfa', '#f472b6', '#fb923c', '#34d399', '#fbbf24'];

const CollaborationPanel: React.FC<{ onClose?: () => void; projectSlug?: string; onPreviewContent?: (c: PreviewContent) => void }> = ({ onClose, projectSlug, onPreviewContent }) => {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'editor' | 'viewer'>('editor');
  const [shareLink, setShareLink] = useState('');
  const [loading, setLoading] = useState(true);

  // Load collaborators from DB
  useEffect(() => {
    if (!projectSlug) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchWithCredentials(`/api/workspace/projects/${projectSlug}/collaborators`, { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.success) {
          const list: Collaborator[] = [];

          // Add owner
          if (data.owner) {
            list.push({
              id: data.owner.id || 'owner',
              name: data.owner.name || 'You',
              email: data.owner.email,
              role: 'owner',
              status: 'online',
              color: COLORS[0],
            });
          }

          // Add collaborators
          if (data.collaborators) {
            data.collaborators.forEach((c: any, i: number) => {
              if (c.status === 'pending') {
                setPendingInvites(prev => [...prev, { id: c.id, email: c.email, role: c.role }]);
              } else {
                list.push({
                  id: c.id,
                  name: c.user?.name || c.email.split('@')[0],
                  email: c.email,
                  role: c.role,
                  status: c.status === 'accepted' ? 'offline' : c.status,
                  color: COLORS[(i + 1) % COLORS.length],
                });
              }
            });
          }

          setCollaborators(list.length > 0 ? list : [
            { id: 'self', name: 'You', email: 'you@example.com', role: 'owner', status: 'online', color: '#22d3ee' }
          ]);
          // Show overview in preview
          const finalList = list.length > 0 ? list : [{ id: 'self', name: 'You', email: 'you@example.com', role: 'owner', status: 'online', color: '#22d3ee' }];
          onPreviewContent?.({
            type: 'html', title: 'COLLABORATION', icon: '👥',
            html: '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>*{box-sizing:border-box;margin:0;padding:0}body{background:#0a0a0a;color:#e5e7eb;font-family:system-ui;padding:24px}h2{font-size:12px;font-weight:700;color:#a78bfa;text-transform:uppercase;letter-spacing:.1em;margin-bottom:16px}.list{display:flex;flex-direction:column;gap:8px}.item{background:#111;border:1px solid #1f2937;border-radius:10px;padding:12px 16px;display:flex;align-items:center;gap:12px}.dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}.name{font-size:13px;font-weight:700;color:#e5e7eb}.email{font-size:11px;color:#6b7280}.badge{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;padding:2px 8px;border-radius:10px}.owner{background:#a78bfa18;color:#a78bfa}.editor{background:#22d3ee18;color:#22d3ee}.viewer{background:#4b556318;color:#6b7280}</style></head><body><h2>👥 Collaborators (' + finalList.length + ')</h2><div class="list">' + finalList.map(c => '<div class="item"><div class="dot" style="background:' + c.color + ';box-shadow:0 0 6px ' + c.color + '"></div><div style="flex:1"><div class="name">' + c.name + '</div><div class="email">' + c.email + '</div></div><span class="badge ' + c.role + '">' + c.role + '</span></div>').join('') + '</div></body></html>',
          });
        }
      })
      .catch(() => {
        setCollaborators([
          { id: 'self', name: 'You', email: 'you@example.com', role: 'owner', status: 'online', color: '#22d3ee' }
        ]);
      })
      .finally(() => setLoading(false));
  }, [projectSlug]);

  const sendInvite = async () => {
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) return;
    if (!projectSlug) return;

    try {
      const res = await fetchWithCredentials(`/api/workspace/projects/${projectSlug}/collaborators`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      const data = await res.json();

      if (data.success && data.collaborator) {
        setPendingInvites(prev => [...prev, {
          id: data.collaborator.id,
          email: data.collaborator.email,
          role: data.collaborator.role,
        }]);
        if (data.shareLink) setShareLink(data.shareLink);
        onPreviewContent?.({
          type: 'html', title: 'COLLABORATION', icon: '👥',
          html: '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>*{box-sizing:border-box;margin:0;padding:0}body{background:#0a0a0a;color:#e5e7eb;font-family:system-ui;min-height:100vh;display:flex;align-items:center;justify-content:center}.card{background:#111;border:1px solid #1f2937;border-radius:16px;padding:32px;max-width:400px;text-align:center}.icon{font-size:48px;margin-bottom:16px}.title{font-size:16px;font-weight:700;color:#10b981;margin-bottom:8px}.email{font-size:14px;color:#22d3ee;font-weight:600;margin-bottom:4px}.role{font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em}</style></head><body><div class="card"><div class="icon">📧</div><div class="title">Invitation Sent!</div><div class="email">' + inviteEmail.trim() + '</div><div class="role">Invited as ' + inviteRole + '</div></div></body></html>',
        });
      }
    } catch (err) {
      console.error('Invite failed:', err);
    }
    setInviteEmail('');
    setShowInvite(false);
  };

  const cancelInvite = async (inviteId: string) => {
    if (projectSlug) {
      try {
        await fetchWithCredentials(`/api/workspace/projects/${projectSlug}/collaborators/${inviteId}`, {
          method: 'DELETE',
          credentials: 'include',
        });
      } catch { /* continue */ }
    }
    setPendingInvites(prev => prev.filter(i => i.id !== inviteId));
  };

  const generateLink = async () => {
    if (!projectSlug) {
      const link = `https://build.onelastai.co/collab/${Date.now().toString(36)}`;
      setShareLink(link);
      navigator.clipboard.writeText(link);
      return;
    }

    try {
      const res = await fetchWithCredentials(`/api/workspace/projects/${projectSlug}/share-link`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success && data.shareLink) {
        setShareLink(data.shareLink);
        navigator.clipboard.writeText(data.shareLink);
      }
    } catch {
      const link = `https://build.onelastai.co/collab/${Date.now().toString(36)}`;
      setShareLink(link);
      navigator.clipboard.writeText(link);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      {/* Fixed Header */}
      <div className="px-6 py-4 flex items-center justify-between shrink-0">
        <h3 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest">Collaboration</h3>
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
        {loading && (
          <div className="flex items-center justify-center py-8">
            <div className="w-5 h-5 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!projectSlug && !loading && (
          <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <p className="text-[10px] text-yellow-400 font-bold uppercase tracking-wider">No project selected</p>
            <p className="text-[10px] text-gray-500 mt-1">Open or create a project to enable collaboration.</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setShowInvite(!showInvite)}
            className="py-2.5 bg-gradient-to-r from-cyan-600 to-emerald-600 text-white hover:from-cyan-500 hover:to-emerald-500 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-cyan-900/20"
          >
            + Invite User
          </button>
          <button
            onClick={generateLink}
            className="py-2.5 bg-black/30 border border-gray-800 text-gray-400 hover:text-white hover:border-gray-600 text-[10px] font-bold rounded-lg uppercase tracking-widest transition-colors"
          >
            🔗 Share Link
          </button>
        </div>

        {/* Share Link Banner */}
        {shareLink && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">✓ Link Copied</p>
              <p className="text-[10px] text-gray-600 truncate">{shareLink}</p>
            </div>
            <button onClick={() => setShareLink('')} className="text-gray-600 hover:text-white ml-2 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Invite Form */}
        {showInvite && (
          <div className="p-4 bg-black/30 border border-cyan-500/30 rounded-lg space-y-3">
            <p className="text-[10px] font-bold text-cyan-500/80 uppercase tracking-wider">Invite Collaborator</p>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1 tracking-widest">Email</label>
              <input
                type="email"
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                placeholder="colleague@example.com"
                className="w-full p-2.5 text-xs border border-gray-800 bg-black/50 text-gray-200 placeholder:text-gray-700 rounded-lg focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1 tracking-widest">Permission</label>
              <select
                value={inviteRole}
                onChange={e => setInviteRole(e.target.value as 'editor' | 'viewer')}
                className="w-full p-2.5 text-xs border border-gray-800 bg-black/50 text-gray-200 rounded-lg focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50 outline-none transition-all"
              >
                <option value="editor">Editor (can edit)</option>
                <option value="viewer">Viewer (read only)</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button
                onClick={sendInvite}
                disabled={!inviteEmail.trim()}
                className="flex-1 py-2 bg-gradient-to-r from-cyan-600 to-emerald-600 text-white text-[10px] font-bold rounded-lg uppercase tracking-widest disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-500 transition-all"
              >
                Send Invite
              </button>
              <button
                onClick={() => setShowInvite(false)}
                className="px-4 py-2 bg-black/30 border border-gray-800 text-gray-400 text-[10px] font-bold rounded-lg uppercase tracking-widest hover:border-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Active Collaborators */}
        <div>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">
            Active ({collaborators.length})
          </p>
          <div className="space-y-2">
            {collaborators.map(c => (
              <div key={c.id} className="p-3 bg-black/30 border border-gray-800 rounded-lg flex items-center gap-3 hover:border-gray-700 transition-colors">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                  style={{ backgroundColor: c.color + '20', color: c.color }}
                >
                  {c.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-gray-300 truncate">{c.name}</span>
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.status === 'online' ? 'bg-emerald-500 shadow-[0_0_4px_rgba(16,185,129,0.5)]' :
                        c.status === 'away' ? 'bg-yellow-500' : 'bg-gray-600'
                      }`} />
                  </div>
                  <p className="text-[10px] text-gray-600 truncate">{c.email}</p>
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shrink-0 ${c.role === 'owner' ? 'text-yellow-400 bg-yellow-400/10' :
                    c.role === 'editor' ? 'text-cyan-400 bg-cyan-400/10' :
                      'text-gray-400 bg-gray-400/10'
                  }`}>
                  {c.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Invites */}
        {pendingInvites.length > 0 && (
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Pending Invites</p>
            <div className="space-y-2">
              {pendingInvites.map(inv => (
                <div key={inv.id} className="p-3 bg-black/30 border border-gray-800 rounded-lg flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-400">{inv.email}</p>
                    <p className="text-[10px] text-gray-600">Invited as {inv.role}</p>
                  </div>
                  <button
                    onClick={() => cancelInvite(inv.id)}
                    className="text-[10px] text-red-400 hover:text-red-300 font-bold uppercase tracking-wider transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sync Status */}
        <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_4px_rgba(16,185,129,0.5)]" />
              <span className="text-[10px] text-gray-500 uppercase tracking-wider">Real-time sync active</span>
            </div>
            <span className="text-[10px] text-gray-700">Yjs CRDT</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CollaborationPanel;
