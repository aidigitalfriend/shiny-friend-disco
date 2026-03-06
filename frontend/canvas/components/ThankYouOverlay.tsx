import React, { useEffect, useState } from 'react';

interface ThankYouOverlayProps {
  isOpen: boolean;
  onContinue: () => void;
}

const ThankYouOverlay: React.FC<ThankYouOverlayProps> = ({ isOpen, onContinue }) => {
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => setShowContent(true), 100);
      return () => clearTimeout(t);
    }
    setShowContent(false);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#0a0a0a]/95 backdrop-blur-xl">
      <div
        className="max-w-md w-full mx-4 text-center transition-all duration-700"
        style={{
          opacity: showContent ? 1 : 0,
          transform: showContent ? 'translateY(0) scale(1)' : 'translateY(30px) scale(0.95)',
        }}
      >
        {/* Success Icon */}
        <div className="relative mx-auto mb-8 w-24 h-24">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 animate-pulse" />
          <div className="relative w-full h-full rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center shadow-2xl shadow-cyan-500/30">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-white mb-3">
          Thank You!
        </h1>
        <p className="text-lg text-cyan-400 font-medium mb-2">
          Purchase Successful
        </p>
        <p className="text-sm text-gray-400 mb-8 leading-relaxed max-w-sm mx-auto">
          Your GenCraft subscription is now active. You have full access to AI code generation, one-click deploy, database management, and all premium features.
        </p>

        {/* Features unlocked */}
        <div className="bg-white/5 border border-gray-800 rounded-2xl p-5 mb-8 text-left">
          <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-3 font-semibold">
            Unlocked Features
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              'AI Code Assistant',
              'One-Click Deploy',
              'Database Panel',
              'Video Generation',
              'Real-Time Collab',
              'All Tools & Panels',
            ].map((f) => (
              <div key={f} className="flex items-center gap-2 text-xs text-gray-300">
                <svg className="h-3.5 w-3.5 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {f}
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <button
          onClick={onContinue}
          className="w-full max-w-xs mx-auto py-3.5 px-6 bg-gradient-to-r from-cyan-500 to-emerald-500 text-white font-bold rounded-xl hover:from-cyan-400 hover:to-emerald-400 transition-all shadow-lg shadow-cyan-500/25 text-sm tracking-wide"
        >
          Start Building →
        </button>

        <p className="text-[10px] text-gray-600 mt-4">
          CANVAS_PROTOCOL_V2.0 — SUBSCRIPTION_ACTIVE
        </p>
      </div>
    </div>
  );
};

export default ThankYouOverlay;
