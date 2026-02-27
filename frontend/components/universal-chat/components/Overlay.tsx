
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

const Overlay: React.FC<OverlayProps> = ({ active, onActivate }) => {
  const asciiRef = useRef<HTMLPreElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    function calcScale() {
      if (!asciiRef.current || !containerRef.current) return;
      const naturalW = asciiRef.current.scrollWidth;
      const naturalH = asciiRef.current.scrollHeight;
      const availableW = containerRef.current.clientWidth;
      // ASCII art should take at most ~35% of viewport height so title+button+status all fit
      const maxArtH = window.innerHeight * 0.35;
      const scaleByW = availableW / naturalW;
      const scaleByH = maxArtH / naturalH;
      // Pick the smaller so it fits both horizontally and vertically
      const s = Math.min(scaleByW, scaleByH, 1.2);
      setScale(Math.max(s, 0.15));
    }
    calcScale();
    window.addEventListener('resize', calcScale);
    return () => window.removeEventListener('resize', calcScale);
  }, [active]);

  return (
    <div 
      className={`fixed inset-0 bg-[#080808] z-[150] flex flex-col items-center justify-center p-2 sm:p-4 md:p-6 transition-transform duration-[1200ms] will-change-transform cubic-bezier(0.7, 0, 0.3, 1) ${
        active ? 'translate-y-0' : '-translate-y-full'
      }`}
    >
      {/* Visual shutter bottom edge shadow/glow */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-emerald-500/20 shadow-[0_5px_15px_rgba(16,185,129,0.3)]"></div>
      
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[linear-gradient(rgba(16,185,129,0.2)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.2)_1px,transparent_1px)] bg-[length:40px_40px]"></div>

      <div ref={containerRef} className="w-full max-w-[1400px] flex flex-col items-center relative z-10 overflow-hidden">
        {/* ASCII Art — auto-scales to fit viewport width AND height */}
        <div className="w-full flex justify-center mb-2 sm:mb-3 md:mb-4">
          <pre
            ref={asciiRef}
            className="text-green-400 leading-tight font-mono select-none whitespace-pre"
            style={{
              fontSize: '14px',
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              transition: 'transform 0.3s ease',
              textShadow: '0 0 10px rgba(74, 222, 128, 0.6)',
              // Collapse the physical height to match the visual scaled height
              height: asciiRef.current ? asciiRef.current.scrollHeight * scale : undefined,
            }}
          >
            {ASCII_ART}
          </pre>
        </div>

        <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl 2xl:text-7xl font-bold text-gray-200 text-center tracking-tighter">
          <span className="text-green-400" style={{ textShadow: '0 0 10px rgba(74, 222, 128, 0.6)' }}>Neural</span> 
          <span className="text-cyan-400 ml-1 sm:ml-2" style={{ textShadow: '0 0 10px rgba(34, 211, 238, 0.6)' }}>Link</span>
        </h1>
        <p className="text-gray-500 mt-2 sm:mt-3 md:mt-4 italic font-mono text-[9px] sm:text-xs md:text-sm uppercase tracking-[0.2em] sm:tracking-[0.3em] animate-pulse">
          Standby for Core Initialization
        </p>
        
        <div className="mt-4 sm:mt-6 md:mt-8 relative">
          <button 
            onClick={onActivate}
            className="relative group bg-black/40 overflow-hidden border border-emerald-500/50 px-5 sm:px-8 md:px-10 py-2.5 sm:py-3 md:py-4 rounded-sm transition-all hover:border-emerald-400 hover:shadow-[0_0_30px_rgba(16,185,129,0.2)] active:scale-95"
          >
            <div className="absolute inset-0 bg-emerald-500/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            <span className="relative text-emerald-400 font-bold tracking-[0.2em] sm:tracking-[0.3em] md:tracking-[0.4em] group-hover:text-white transition-colors text-xs sm:text-sm">
              ACTIVATE SYSTEM
            </span>
          </button>
          
          {/* Decorative bracket lines for button */}
          <div className="absolute -top-2 -left-2 w-3 h-3 sm:w-4 sm:h-4 border-t-2 border-l-2 border-emerald-900/40"></div>
          <div className="absolute -bottom-2 -right-2 w-3 h-3 sm:w-4 sm:h-4 border-b-2 border-r-2 border-emerald-900/40"></div>
        </div>
        
        <div className="mt-6 sm:mt-8 md:mt-12 grid grid-cols-3 gap-4 sm:gap-8 md:gap-12 text-[8px] sm:text-[10px] md:text-xs text-gray-600 font-mono uppercase tracking-wider sm:tracking-widest">
          <div className="text-center group">
            <div className="text-emerald-900 group-hover:text-emerald-500 transition-colors mb-1">SECURE_LINK</div>
            <div className="font-bold">[OK]</div>
          </div>
          <div className="text-center group">
            <div className="text-emerald-900 group-hover:text-emerald-500 transition-colors mb-1">CORE_LOAD</div>
            <div className="font-bold">[READY]</div>
          </div>
          <div className="text-center group">
            <div className="text-emerald-900 group-hover:text-emerald-500 transition-colors mb-1">UPLINK_UP</div>
            <div className="font-bold text-cyan-500">[ACTIVE]</div>
          </div>
        </div>
      </div>
      
      {/* Sub-labeling at the bottom */}
      <div className="absolute bottom-3 sm:bottom-5 md:bottom-6 text-[6px] sm:text-[8px] text-gray-800 font-mono uppercase tracking-[0.5em] sm:tracking-[1em] opacity-30">
        Authorized Access Only // Terminal ID: 0xFF2A
      </div>
    </div>
  );
};

export default Overlay;
