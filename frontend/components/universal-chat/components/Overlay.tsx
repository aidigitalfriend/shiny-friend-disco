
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
  const [scale, setScale] = useState(1);

  useEffect(() => {
    function calcScale() {
      if (!asciiRef.current || !containerRef.current) return;
      // Natural width of the ASCII art (monospace chars)
      const naturalW = asciiRef.current.scrollWidth;
      // Available width with padding
      const availableW = containerRef.current.clientWidth;
      const s = Math.min(availableW / naturalW, 1.4); // cap at 1.4× for cinema screens
      setScale(Math.max(s, 0.18)); // floor so it never vanishes on tiny screens
    }
    calcScale();
    window.addEventListener('resize', calcScale);
    return () => window.removeEventListener('resize', calcScale);
  }, [active]);

  return (
    <div 
      className={`fixed inset-0 bg-[#080808] z-[150] flex flex-col items-center justify-center p-4 sm:p-6 md:p-8 transition-transform duration-[1200ms] will-change-transform cubic-bezier(0.7, 0, 0.3, 1) ${
        active ? 'translate-y-0' : '-translate-y-full'
      }`}
    >
      {/* Visual shutter bottom edge shadow/glow */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-emerald-500/20 shadow-[0_5px_15px_rgba(16,185,129,0.3)]"></div>
      
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[linear-gradient(rgba(16,185,129,0.2)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.2)_1px,transparent_1px)] bg-[length:40px_40px]"></div>

      <div ref={containerRef} className="w-full max-w-[1400px] flex flex-col items-center relative z-10 overflow-hidden">
        {/* ASCII Art — auto-scales to viewport width */}
        <div className="w-full flex justify-center mb-4 sm:mb-6 md:mb-8">
          <pre
            ref={asciiRef}
            className="text-green-400 leading-tight font-mono select-none whitespace-pre"
            style={{
              fontSize: '14px',
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              transition: 'transform 0.3s ease',
              textShadow: '0 0 10px rgba(74, 222, 128, 0.6)',
            }}
          >
            {ASCII_ART}
          </pre>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl 2xl:text-8xl font-bold text-gray-200 text-center tracking-tighter">
          <span className="text-green-400" style={{ textShadow: '0 0 10px rgba(74, 222, 128, 0.6)' }}>Neural</span> 
          <span className="text-cyan-400 ml-1 sm:ml-2" style={{ textShadow: '0 0 10px rgba(34, 211, 238, 0.6)' }}>Link</span>
        </h1>
        <p className="text-gray-500 mt-3 sm:mt-4 md:mt-6 italic font-mono text-[10px] sm:text-xs md:text-sm lg:text-base uppercase tracking-[0.2em] sm:tracking-[0.3em] animate-pulse">
          Standby for Core Initialization
        </p>
        
        <div className="mt-6 sm:mt-8 md:mt-12 relative">
          <button 
            onClick={onActivate}
            className="relative group bg-black/40 overflow-hidden border border-emerald-500/50 px-6 sm:px-8 md:px-12 py-3 sm:py-4 md:py-5 rounded-sm transition-all hover:border-emerald-400 hover:shadow-[0_0_30px_rgba(16,185,129,0.2)] active:scale-95"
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
        
        <div className="mt-10 sm:mt-14 md:mt-20 grid grid-cols-3 gap-4 sm:gap-8 md:gap-12 text-[8px] sm:text-[10px] md:text-xs text-gray-600 font-mono uppercase tracking-wider sm:tracking-widest">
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
      <div className="absolute bottom-4 sm:bottom-6 md:bottom-8 text-[6px] sm:text-[8px] text-gray-800 font-mono uppercase tracking-[0.5em] sm:tracking-[1em] opacity-30">
        Authorized Access Only // Terminal ID: 0xFF2A
      </div>
    </div>
  );
};

export default Overlay;
