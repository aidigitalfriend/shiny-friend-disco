
import React, { useRef, useEffect, useState } from 'react';

interface OverlayProps {
  active: boolean;
  onActivate: () => void;
}

const ASCII_ART = `      # ###                                 ##### /                                                 ##              #####  # 
    /  /###                              ######  /                                               /####           ######  /   
   /  /  ###                            /#   /  /                                  #            /  ###          /#   /  /    
  /  ##   ###                          /    /  /                                  ##               /##         /    /  /     
 /  ###    ###                             /  /                                   ##              /  ##            /  /      
##   ##     ## ###  /###     /##          ## ##              /###      /###     ########          /  ##           ## ##      
##   ##     ##  ###/ #### / / ###         ## ##             / ###  /  / #### / ########          /    ##          ## ##      
##   ##     ##   ##   ###/ /   ###        ## ##            /   ###/  ##  ###/     ##             /    ##        /### ##      
##   ##     ##   ##    ## ##    ###       ## ##           ##    ##  ####          ##            /      ##      / ### ##      
##   ##     ##   ##    ## ########        ## ##           ##    ##    ###         ##            /########         ## ##      
 ##  ##     ##   ##    ## #######         #  ##           ##    ##      ###       ##           /        ##   ##   ## ##      
  ## #      /    ##    ## ##                 /            ##    ##        ###     ##           #        ##  ###   #  /       
   ###     /     ##    ## ####    /      /##/           / ##    /#   /###  ##     ##          /####      ##  ###    /        
    ######/      ###   ### ######/      /  ############/   ####/ ## / #### /      ##         /   ####    ## / #####/         
      ###         ###   ### #####      /     #########      ###   ##   ###/        ##       /     ##      #/    ###          
                                       #                                                    #                                
                                        ##                                                   ##`;

// Detect dark mode from document class (set by GlobalThemeProvider)
function useIsDarkMode() {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const check = () => setIsDark(document.documentElement.classList.contains('dark-theme'));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return isDark;
}

const Overlay: React.FC<OverlayProps> = ({ active, onActivate }) => {
  const asciiRef = useRef<HTMLPreElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [artHeight, setArtHeight] = useState<number | undefined>(undefined);
  const [isMobile, setIsMobile] = useState(false);
  const isDark = useIsDarkMode();

  useEffect(() => {
    function calcScale() {
      if (!asciiRef.current || !containerRef.current) return;
      const naturalW = asciiRef.current.scrollWidth;
      const naturalH = asciiRef.current.scrollHeight;
      const availableW = containerRef.current.clientWidth - 16; // account for padding
      const mobile = window.innerWidth < 640;
      setIsMobile(mobile);
      const maxArtH = mobile ? window.innerHeight * 0.22 : window.innerHeight * 0.35;
      const scaleByW = availableW / naturalW;
      const scaleByH = maxArtH / naturalH;
      const s = Math.min(scaleByW, scaleByH, 1.2);
      const finalScale = Math.max(s, 0.12);
      setScale(finalScale);
      setArtHeight(naturalH * finalScale);
    }
    calcScale();
    window.addEventListener('resize', calcScale);
    return () => window.removeEventListener('resize', calcScale);
  }, [active]);

  // — Theme tokens (ai-studio-demo palette: violet ↔ cyan on near-black) —
  // Both modes use the rich dark aesthetic; light mode is slightly lifted
  const t = isDark
    ? {
        bg: '#0A0A0A',                                    // studio body
        gridColor: 'rgba(139,92,246,0.10)',               // violet grid
        edgeGlow: 'linear-gradient(90deg, #8b5cf6, #06b6d4)', // violet→cyan
        edgeShadow: '0 0 20px rgba(139,92,246,0.35), 0 0 60px rgba(6,182,212,0.15)',
        asciiColor: '#22d3ee',                            // bright cyan
        asciiGlow: '0 0 8px rgba(34,211,238,0.6), 0 0 30px rgba(139,92,246,0.25)',
        titlePrimary: '#8b5cf6',                          // violet
        titlePrimaryGlow: '0 0 14px rgba(139,92,246,0.5)',
        titleAccent: '#22d3ee',                           // bright cyan
        titleAccentGlow: '0 0 14px rgba(34,211,238,0.5)',
        titleBase: '#D1D5DB',                             // studio body text
        subtitle: '#64748b',                              // muted
        btnBorder: 'rgba(139,92,246,0.5)',
        btnBorderHover: 'rgba(34,211,238,0.8)',
        btnBg: 'rgba(139,92,246,0.08)',
        btnFillHover: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(6,182,212,0.2))',
        btnText: '#a78bfa',                               // violet light
        btnShadow: '0 0 30px rgba(139,92,246,0.25), 0 0 60px rgba(6,182,212,0.1)',
        bracketColor: 'rgba(139,92,246,0.3)',
        statusLabel: '#64748b',                           // muted
        statusLabelHover: '#a78bfa',                      // violet light
        statusValue: '#D1D5DB',
        statusAccent: '#22d3ee',                          // bright cyan
        footerColor: '#1e293b',
      }
    : {
        bg: '#111113',                                    // lifted dark surface
        gridColor: 'rgba(6,182,212,0.08)',                // cyan tint grid
        edgeGlow: 'linear-gradient(90deg, #8b5cf6, #06b6d4)',
        edgeShadow: '0 0 15px rgba(139,92,246,0.25), 0 0 40px rgba(6,182,212,0.1)',
        asciiColor: '#a78bfa',                            // violet light
        asciiGlow: '0 0 6px rgba(167,139,250,0.4), 0 0 20px rgba(6,182,212,0.15)',
        titlePrimary: '#8b5cf6',                          // violet
        titlePrimaryGlow: '0 0 10px rgba(139,92,246,0.35)',
        titleAccent: '#06b6d4',                           // cyan
        titleAccentGlow: '0 0 10px rgba(6,182,212,0.35)',
        titleBase: '#e2e8f0',
        subtitle: '#94a3b8',                              // secondary
        btnBorder: 'rgba(139,92,246,0.4)',
        btnBorderHover: 'rgba(34,211,238,0.7)',
        btnBg: 'rgba(139,92,246,0.06)',
        btnFillHover: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(6,182,212,0.15))',
        btnText: '#8b5cf6',                               // violet
        btnShadow: '0 0 25px rgba(139,92,246,0.2), 0 0 50px rgba(6,182,212,0.08)',
        bracketColor: 'rgba(6,182,212,0.25)',
        statusLabel: '#94a3b8',
        statusLabelHover: '#22d3ee',
        statusValue: '#D1D5DB',
        statusAccent: '#06b6d4',
        footerColor: '#1e293b',
      };

  return (
    <div
      className={`fixed inset-0 z-[150] flex flex-col items-center justify-center p-2 sm:p-4 md:p-6 transition-transform duration-[1200ms] will-change-transform overflow-y-auto ${
        active ? 'translate-y-0' : '-translate-y-full'
      }`}
      style={{ background: t.bg }}
    >
      {/* Top edge glow (violet→cyan) */}
      <div
        className="absolute top-0 left-0 right-0 h-[1px]"
        style={{ background: t.edgeGlow, boxShadow: t.edgeShadow }}
      />
      {/* Bottom edge glow */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px]"
        style={{ background: t.edgeGlow, boxShadow: t.edgeShadow }}
      />

      {/* Background Grid */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(${t.gridColor} 1px, transparent 1px), linear-gradient(90deg, ${t.gridColor} 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
        }}
      />
      {/* Ambient gradient orbs (studio-style) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 rounded-full opacity-[0.07]"
          style={{ background: 'radial-gradient(circle, #8b5cf6, transparent 70%)' }} />
        <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 rounded-full opacity-[0.07]"
          style={{ background: 'radial-gradient(circle, #06b6d4, transparent 70%)' }} />
      </div>

      <div ref={containerRef} className="w-full max-w-[1400px] flex flex-col items-center relative z-10 px-2 sm:px-0" style={{ gap: 'clamp(6px, 1.8vh, 24px)' }}>
        {/* ASCII Art */}
        <div className="w-full flex justify-center overflow-hidden" style={{ height: artHeight }}>
          <pre
            ref={asciiRef}
            className="leading-tight font-mono select-none whitespace-pre"
            style={{
              fontSize: '14px',
              color: t.asciiColor,
              transform: `scale(${scale})`,
              transformOrigin: 'top center',
              transition: 'transform 0.3s ease, color 0.3s ease',
              textShadow: t.asciiGlow,
            }}
          >
            {ASCII_ART}
          </pre>
        </div>

        <h1 className="text-xl sm:text-3xl md:text-5xl lg:text-6xl 2xl:text-7xl font-bold text-center tracking-tighter" style={{ color: t.titleBase, marginTop: 'clamp(4px, 1.5vh, 32px)' }}>
          <span style={{ color: t.titlePrimary, textShadow: t.titlePrimaryGlow }}>Neural</span>{' '}
          <span className="ml-1 sm:ml-2" style={{ color: t.titleAccent, textShadow: t.titleAccentGlow }}>Link</span>
        </h1>
        <p
          className="mt-1.5 sm:mt-2 md:mt-3 italic font-mono text-[8px] sm:text-xs md:text-sm uppercase tracking-[0.15em] sm:tracking-[0.3em] animate-pulse"
          style={{ color: t.subtitle }}
        >
          Standby for Core Initialization
        </p>

        {/* ACTIVATE SYSTEM button */}
        <div className="relative" style={{ marginTop: 'clamp(8px, 2vh, 40px)' }}>
          <button
            onClick={onActivate}
            className="relative group overflow-hidden px-6 sm:px-8 md:px-10 py-3 sm:py-3 md:py-4 rounded-sm transition-all active:scale-95"
            style={{
              background: t.btnBg,
              border: `1px solid ${t.btnBorder}`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = t.btnBorderHover;
              e.currentTarget.style.boxShadow = t.btnShadow;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = t.btnBorder;
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div
              className="absolute inset-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300"
              style={{ background: t.btnFillHover }}
            />
            <span
              className="relative font-bold tracking-[0.2em] sm:tracking-[0.3em] md:tracking-[0.4em] group-hover:text-white transition-colors text-xs sm:text-sm"
              style={{ color: t.btnText }}
            >
              ACTIVATE SYSTEM
            </span>
          </button>

          {/* Decorative brackets */}
          <div className="absolute -top-2 -left-2 w-3 h-3 sm:w-4 sm:h-4 border-t-2 border-l-2" style={{ borderColor: t.bracketColor }} />
          <div className="absolute -bottom-2 -right-2 w-3 h-3 sm:w-4 sm:h-4 border-b-2 border-r-2" style={{ borderColor: t.bracketColor }} />
        </div>

        {/* Navigation Grid */}
        <div className="w-full max-w-md sm:max-w-lg md:max-w-2xl px-2" style={{ marginTop: 'clamp(8px, 2vh, 40px)' }}>
          <div className="grid grid-cols-3 sm:grid-cols-4" style={{ gap: 'clamp(4px, 0.8vh, 12px)' }}>
            {[
              { label: 'Home', href: 'https://onelastai.co', icon: '⌂' },
              { label: 'AI Lab', href: 'https://onelastai.co/ai-lab', icon: '⚗' },
              { label: 'Tools', href: 'https://onelastai.co/ai-tools', icon: '⚙' },
              { label: 'Dashboard', href: 'https://onelastai.co/dashboard', icon: '◫' },
              { label: 'Canvas', href: 'https://apps.onelastai.co', icon: '◧' },
              { label: 'Studio', href: 'https://studio.onelastai.co', icon: '◩' },
              { label: 'Community', href: 'https://onelastai.co/community', icon: '◉' },
              { label: 'Support', href: 'https://onelastai.co/support', icon: '◈' },
              { label: 'Contact', href: 'https://onelastai.co/contact', icon: '✉' },
              { label: 'Pricing', href: 'https://onelastai.co/pricing', icon: '◆' },
              { label: 'Docs', href: 'https://onelastai.co/documentation', icon: '❐' },
              { label: 'Status', href: 'https://onelastai.co/status', icon: '◎' },
            ].map(({ label, href, icon }) => (
              <a
                key={label}
                href={href}
                className="group flex flex-col items-center gap-0.5 rounded-md border transition-all duration-200 hover:scale-[1.03] active:scale-95"
                style={{ padding: 'clamp(4px, 1vh, 12px) 0' }}
                style={{
                  background: t.btnBg,
                  borderColor: t.bracketColor,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = t.btnBorderHover;
                  e.currentTarget.style.boxShadow = `0 0 16px rgba(139,92,246,0.15), 0 0 4px rgba(6,182,212,0.1)`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = t.bracketColor;
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <span className="text-sm sm:text-base transition-colors" style={{ color: t.statusAccent }}>{icon}</span>
                <span className="font-mono text-[9px] sm:text-[10px] md:text-xs uppercase tracking-wider transition-colors group-hover:text-white" style={{ color: t.statusLabel }}>{label}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 sm:gap-8 md:gap-12 text-[9px] sm:text-[10px] md:text-xs font-mono uppercase tracking-wider sm:tracking-widest" style={{ marginTop: 'clamp(6px, 1.5vh, 32px)' }}>
          {[
            { label: 'SECURE_LINK', value: '[OK]', accent: false },
            { label: 'CORE_LOAD', value: '[READY]', accent: false },
            { label: 'UPLINK_UP', value: '[ACTIVE]', accent: true },
          ].map(({ label, value, accent }) => (
            <div key={label} className="text-center group cursor-default">
              <div
                className="mb-1 transition-colors"
                style={{ color: t.statusLabel }}
                onMouseEnter={(e) => { e.currentTarget.style.color = t.statusLabelHover; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = t.statusLabel; }}
              >
                {label}
              </div>
              <div className="font-bold" style={{ color: accent ? t.statusAccent : t.statusValue }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer label */}
      <div
        className="relative z-10 pb-2 text-[6px] sm:text-[8px] font-mono uppercase tracking-[0.5em] sm:tracking-[1em] opacity-30 shrink-0"
        style={{ color: t.footerColor, marginTop: 'clamp(4px, 1vh, 24px)' }}
      >
        Authorized Access Only // Terminal ID: 0xFF2A
      </div>
    </div>
  );
};

export default Overlay;
