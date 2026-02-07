import React, { useRef, useEffect, useState } from 'react';
import { ModelOption } from '../types';

interface ModelSelectorProps {
  models: ModelOption[];
  selected: ModelOption;
  onSelect: (model: ModelOption) => void;
}

const ModelSelector: React.FC<ModelSelectorProps> = ({ models, selected, onSelect }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="px-4 py-2 border-b border-white/[0.04]">
      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.06] rounded-lg text-xs text-gray-400 transition-all w-full"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-gray-300 font-medium">{selected.name}</span>
          <span className="text-gray-600 text-[10px]">&middot; {selected.description}</span>
          <svg
            className={`w-3 h-3 ml-auto text-gray-600 transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {open && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-[#16162a] border border-white/[0.08] rounded-xl shadow-2xl shadow-black/60 z-50 p-1 overflow-hidden">
            {models.map((m) => (
              <button
                key={m.provider}
                onClick={() => { onSelect(m); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                  selected.provider === m.provider
                    ? 'bg-violet-500/10 ring-1 ring-violet-500/20'
                    : 'hover:bg-white/[0.04]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${selected.provider === m.provider ? 'bg-violet-400' : 'bg-gray-600'}`} />
                <div>
                  <p className="text-xs font-medium text-gray-200">{m.name}</p>
                  <p className="text-[10px] text-gray-500">{m.description}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ModelSelector;
