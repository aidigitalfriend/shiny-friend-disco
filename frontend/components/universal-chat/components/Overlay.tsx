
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
  const isDark = useIsDarkMode();

  useEffect(() => {
    function calcScale() {
      if (!asciiRef.current || !containerRef.current) return;
      const naturalW = asciiRef.current.scrollWidth;
      const naturalH = asciiRef.current.scrollHeight;
      const availableW = containerRef.current.clientWidth;
      const maxArtH = window.innerHeight * 0.35;
      const scaleByW = availableW / naturalW;
      const scaleByH = maxArtH / naturalH;
      const s = Math.min(scaleByW, scaleByH, 1.2);
      setScale(Math.max(s, 0.15));
    }
    calcScale();
    window.addEventListener('resize', calcScale);
    return () => window.removeEventListener('resize', calcScale);
  }, [active]);

  // — Theme-aware color tokens —
  const t = isDark
    ? {
        bg: '#0f172a',                                    // neural-900
        gridColor: 'rgba(14,165,233,0.15)',               // brand-500 faint
        edgeGlow: 'rgba(14,165,233,0.3)',                 // brand-500 glow
        edgeShadow: '0 5px 15px rgba(14,165,233,0.25)',
        asciiColor: '#38bdf8',                            // brand-400
        asciiGlow: '0 0 10px rgba(14,165,233,0.5)',
        titlePrimary: '#0ea5e9',                          // brand-500
        titlePrimaryGlow: '0 0 12px rgba(14,165,233,0.5)',
        titleAccent: '#38bdf8',                           // brand-400
        titleAccentGlow: '0 0 12px rgba(56,189,248,0.5)',
        titleBase: '#e2e8f0',                             // neural-200
        subtitle: '#64748b',                              // neural-500
        btnBorder: 'rgba(14,165,233,0.5)',
        btnBorderHover: 'rgba(14,165,233,0.8)',
        btnBg: 'rgba(14,165,233,0.08)',
        btnFillHover: 'rgba(14,165,233,0.15)',
        btnText: '#38bdf8',                               // brand-400
        btnShadow: '0 0 30px rgba(14,165,233,0.2)',
        bracketColor: 'rgba(14,165,233,0.25)',
        statusLabel: '#075985',                           // brand-800
        statusLabelHover: '#0ea5e9',                      // brand-500
        statusValue: '#e2e8f0',
        statusAccent: '#38bdf8',
        footerColor: '#1e293b',                           // neural-800
      }
    : {
        bg: '#f8fafc',                                    // neural-50
        gridColor: 'rgba(14,165,233,0.08)',
        edgeGlow: 'rgba(14,165,233,0.15)',
        edgeShadow: '0 5px 15px rgba(14,165,233,0.1)',
        asciiColor: '#0284c7',                            // brand-600
        asciiGlow: 'none',
        titlePrimary: '#0284c7',                          // brand-600
        titlePrimaryGlow: 'none',
        titleAccent: '#0ea5e9',                           // brand-500
        titleAccentGlow: 'none',
        titleBase: '#1e293b',                             // neural-800
        subtitle: '#94a3b8',                              // neural-400
        btnBorder: 'rgba(14,165,233,0.4)',
        btnBorderHover: 'rgba(14,165,233,0.7)',
        btnBg: 'rgba(14,165,233,0.04)',
        btnFillHover: 'rgba(14,165,233,0.1)',
        btnText: '#0284c7',                               // brand-600
        btnShadow: '0 0 30px rgba(14,165,233,0.12)',
        bracketColor: 'rgba(14,165,233,0.2)',
        statusLabel: '#94a3b8',                           // neural-400
        statusLabelHover: '#0ea5e9',
        statusValue: '#334155',                           // neural-700
        statusAccent: '#0ea5e9',
        footerColor: '#cbd5e1',                           // neural-300
      };

  return (
    <div
      className={`fixed inset-0 z-[150] flex flex-col items-center justify-center p-2 sm:p-4 md:p-6 transition-transform duration-[1200ms] will-change-transform ${
        active ? 'translate-y-0' : '-translate-y-full'
      }`}
      style={{ background: t.bg }}
    >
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

      <div ref={containerRef} className="w-full max-w-[1400px] flex flex-col items-center relative z-10 overflow-hidden">
        {/* ASCII Art */}
        <div className="w-full flex justify-center mb-2 sm:mb-3 md:mb-4">
          <pre
            ref={asciiRef}
            className="leading-tight font-mono select-none whitespace-pre"
            style={{
              fontSize: '14px',
              color: t.asciiColor,
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              transition: 'transform 0.3s ease, color 0.3s ease',
              textShadow: t.asciiGlow,
              height: asciiRef.current ? asciiRef.current.scrollHeight * scale : undefined,
            }}
          >
            {ASCII_ART}
          </pre>
        </div>

        <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl 2xl:text-7xl font-bold text-center tracking-tighter" style={{ color: t.titleBase }}>
          <span style={{ color: t.titlePrimary, textShadow: t.titlePrimaryGlow }}>Neural</span>{' '}
          <span className="ml-1 sm:ml-2" style={{ color: t.titleAccent, textShadow: t.titleAccentGlow }}>Link</span>
        </h1>
        <p
          className="mt-2 sm:mt-3 md:mt-4 italic font-mono text-[9px] sm:text-xs md:text-sm uppercase tracking-[0.2em] sm:tracking-[0.3em] animate-pulse"
          style={{ color: t.subtitle }}
        >
          Standby for Core Initialization
        </p>

        <div className="mt-4 sm:mt-6 md:mt-8 relative">
          <button
            onClick={onActivate}
            className="relative group overflow-hidden px-5 sm:px-8 md:px-10 py-2.5 sm:py-3 md:py-4 rounded-sm transition-all active:scale-95"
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

        <div className="mt-6 sm:mt-8 md:mt-12 grid grid-cols-3 gap-4 sm:gap-8 md:gap-12 text-[8px] sm:text-[10px] md:text-xs font-mono uppercase tracking-wider sm:tracking-widest">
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
        className="absolute bottom-3 sm:bottom-5 md:bottom-6 text-[6px] sm:text-[8px] font-mono uppercase tracking-[0.5em] sm:tracking-[1em] opacity-30"
        style={{ color: t.footerColor }}
      >
        Authorized Access Only // Terminal ID: 0xFF2A
      </div>
    </div>
  );
};

export default Overlay;
