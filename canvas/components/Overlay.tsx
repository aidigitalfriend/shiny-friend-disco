
import React from 'react';

interface OverlayProps {
  active: boolean;
  onActivate: () => void;
}

const Overlay: React.FC<OverlayProps> = ({ active, onActivate }) => {
  return (
    <div
      className={`fixed inset-0 bg-[#080808] z-[200] flex flex-col items-center justify-center pt-16 pb-4 px-4 transition-transform duration-[1200ms] will-change-transform cubic-bezier(0.7, 0, 0.3, 1) ${active ? 'translate-y-0' : '-translate-y-full'
        }`}
    >
      {/* Visual shutter bottom edge shadow/glow */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-cyan-500/20 shadow-[0_5px_15px_rgba(34,211,238,0.3)]"></div>

      {/* Background Grid Pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[linear-gradient(rgba(34,211,238,0.2)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.2)_1px,transparent_1px)] bg-[length:40px_40px]"></div>

      <div className="max-w-md w-full flex flex-col items-center relative z-10">
        <pre className="text-cyan-400 text-[10px] sm:text-xs md:text-sm leading-tight text-center font-mono mb-8 select-none" style={{ textShadow: '0 0 10px rgba(34,211,238,0.5)' }}>
          {`█▀▄▀█ ██     ▄   █    ██       ██   ▄█ 
█ █ █ █ █     █  █    █ █      █ █  ██ 
█ ▄ █ █▄▄█ █   █ █    █▄▄█     █▄▄█ ██ 
█   █ █  █ █   █ ███▄ █  █     █  █ ▐█ 
   █     █ █▄ ▄█     ▀   █        █  ▐ 
  ▀     █   ▀▀▀         █        █     
       ▀               ▀        ▀      `}
        </pre>
        <h1 className="text-4xl sm:text-6xl font-bold text-gray-200 text-center tracking-tighter">
          <span className="text-cyan-400" style={{ textShadow: '0 0 20px rgba(34,211,238,0.5)' }}>One Last</span>
          <span className="text-emerald-400 ml-2" style={{ textShadow: '0 0 20px rgba(16,185,129,0.5)' }}>AI</span>
        </h1>
        <p className="text-gray-500 mt-6 italic font-mono text-xs sm:text-sm uppercase tracking-[0.3em] animate-pulse">
          AI Digital Friend Zone
        </p>

        {/* Navigation to other apps */}
        <div className="mt-10 flex flex-col items-center gap-3 w-full px-4 sm:px-0">

          {/* Launch — full width on mobile, centered */}
          <div className="mt-2 relative w-full sm:w-auto">
            <button
              onClick={onActivate}
              className="relative group w-full sm:w-auto bg-black/40 overflow-hidden border border-cyan-500/50 px-12 py-5 rounded-sm transition-all hover:border-cyan-400 hover:shadow-[0_0_30px_rgba(34,211,238,0.2)] active:scale-95"
            >
              <div className="absolute inset-0 bg-cyan-500/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
              <span className="relative text-cyan-400 font-bold tracking-[0.4em] group-hover:text-white transition-colors text-sm">
                LAUNCH STUDIO
              </span>
            </button>
            <div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-cyan-900/40"></div>
            <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-cyan-900/40"></div>
          </div>

          {/* Secondary buttons — 2-col grid on mobile, single row on sm+ */}
          <div className="grid grid-cols-2 sm:flex sm:flex-row gap-3 w-full sm:w-auto mt-4">
            {[
              { label: 'NEURAL CHAT', icon: '💬', href: 'https://neural.onelastai.co', color: 'border-emerald-500/40 text-emerald-400 hover:border-emerald-400 hover:shadow-[0_0_20px_rgba(16,185,129,0.15)]' },
              { label: 'CANVAS STUDIO', icon: '⚡', href: 'https://studio.onelastai.co', color: 'border-violet-500/40 text-violet-400 hover:border-violet-400 hover:shadow-[0_0_20px_rgba(139,92,246,0.15)]' },
              { label: 'HOME', icon: '🏠', href: 'https://onelastai.co', color: 'border-gray-500/40 text-gray-400 hover:border-gray-400 hover:shadow-[0_0_20px_rgba(161,161,170,0.1)]' },
              { label: 'DASHBOARD', icon: '📊', href: 'https://onelastai.co/dashboard/canvas-app', color: 'border-cyan-500/40 text-cyan-400 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(34,211,238,0.15)]' },
            ].map((nav) => (
              <a
                key={nav.label}
                href={nav.href}
                className={`flex items-center justify-center gap-2 px-5 py-2.5 bg-black/30 border rounded-sm font-mono text-xs font-bold tracking-[0.2em] uppercase transition-all hover:bg-black/50 active:scale-95 ${nav.color}`}
              >
                <span>{nav.icon}</span>
                {nav.label}
              </a>
            ))}
          </div>
        </div>

        <div className="mt-14 grid grid-cols-3 gap-12 text-[10px] text-gray-600 font-mono uppercase tracking-widest">
          <div className="text-center group">
            <div className="text-cyan-900 group-hover:text-cyan-500 transition-colors mb-1">AI_ENGINE</div>
            <div className="font-bold">[OK]</div>
          </div>
          <div className="text-center group">
            <div className="text-cyan-900 group-hover:text-cyan-500 transition-colors mb-1">CANVAS_CORE</div>
            <div className="font-bold">[READY]</div>
          </div>
          <div className="text-center group">
            <div className="text-cyan-900 group-hover:text-cyan-500 transition-colors mb-1">PREVIEW_SYS</div>
            <div className="font-bold text-emerald-500">[ACTIVE]</div>
          </div>
        </div>
      </div>

      {/* Sub-labeling at the bottom */}
      <div className="absolute bottom-8 text-[8px] text-gray-800 font-mono uppercase tracking-[1em] opacity-30">
        OneLast AI // Canvas Build v2.0
      </div>
    </div>
  );
};

export default Overlay;
