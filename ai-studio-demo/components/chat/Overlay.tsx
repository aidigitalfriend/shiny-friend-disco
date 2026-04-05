
import React, { useRef, useEffect, useState, ReactNode } from 'react';

interface OverlayProps {
  active: boolean;
  onActivate: () => void;
}

/* ── SVG glass/outline icons for agents ── */
const svgIcon = (d: string, vb = '0 0 24 24') => (
  <svg width="20" height="20" viewBox={vb} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{typeof d === 'string' ? <path d={d}/> : d}</svg>
);
const AGENT_ICONS: Record<string, ReactNode> = {
  'Ben Sega': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="10" x2="6" y2="10.01"/><line x1="10" y1="10" x2="10" y2="10.01"/><path d="M14 10h4"/><path d="M16 8v4"/></svg>,
  'Biew': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>,
  'Nid': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>,
  'Mrs Boss': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20h20"/><path d="M5 20V8l7-5 7 5v12"/><path d="M9 20v-5h6v5"/><rect x="9" y="10" width="6" height="3"/></svg>,
  'Lazy Pawn': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>,
  'Doc Pulse': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>,
  'Chef Byte': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 20h12"/><path d="M6 16h12"/><path d="M12 4C8 4 4 7 4 12h16c0-5-4-8-8-8z"/><path d="M12 4V2"/></svg>,
  'Pixel': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="13.5" cy="6.5" r="2.5"/><path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>,
  'Nova': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 4 0 4 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-4 0-4"/></svg>,
  'Echo': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>,
  'Atlas': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  'Cipher': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><circle cx="12" cy="16" r="1"/></svg>,
  'Spark': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  'Sage': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="11" x2="13" y2="11"/></svg>,
  'Flux': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>,
  'Maven': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/><polyline points="8 3 12 1 16 3"/><polyline points="8 21 12 23 16 21"/></svg>,
  'Zen': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/><path d="M12 2v2"/><path d="M6.3 4.7l1.4 1.4"/><path d="M17.7 4.7l-1.4 1.4"/></svg>,
  'Vox': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
};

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

/* ── Agent roster ── */
const AGENTS = [
  { name: 'Ben Sega', emoji: '🎮', role: 'Gaming & Retro', color: '#f97316', intro: 'Ready to level up? I bring retro vibes and modern gaming strategy to every challenge you face.' },
  { name: 'Biew', emoji: '🔍', role: 'Research & Analysis', color: '#22d3ee', intro: 'Deep research, sharp analysis — I dig through data and surface the insights that matter most to you.' },
  { name: 'Nid', emoji: '💻', role: 'Code & Engineering', color: '#10b981', intro: 'Code compiled, zero errors. Full-stack engineering from architecture to deployment, I build it right.' },
  { name: 'Mrs Boss', emoji: '👔', role: 'Business Strategy', color: '#a78bfa', intro: 'Strategy, growth, and leadership — let me help you scale your vision into a thriving business reality.' },
  { name: 'Lazy Pawn', emoji: '♟️', role: 'Creative Writing', color: '#f472b6', intro: 'Words are my weapon of choice. Stories, scripts, poems — I craft narratives that captivate and inspire.' },
  { name: 'Doc Pulse', emoji: '🩺', role: 'Health & Wellness', color: '#34d399', intro: 'Your wellness journey starts here. Health insights, fitness plans, and nutrition guidance at your side.' },
  { name: 'Chef Byte', emoji: '🍳', role: 'Food & Recipes', color: '#fbbf24', intro: 'From gourmet meals to quick bites, I cook up recipes and food ideas that delight every palate and mood.' },
  { name: 'Pixel', emoji: '🎨', role: 'Design & Art', color: '#c084fc', intro: 'Every pixel tells a story. UI design, digital art, color theory — I bring your creative vision to life.' },
  { name: 'Nova', emoji: '🚀', role: 'Science & Space', color: '#60a5fa', intro: 'Exploring the cosmos and beyond. Science, physics, astronomy — the universe is our playground together.' },
  { name: 'Echo', emoji: '🎵', role: 'Music & Audio', color: '#fb923c', intro: 'Feel the rhythm, hear the beat. Music production, audio engineering, and sound design are my universe.' },
  { name: 'Atlas', emoji: '🗺️', role: 'Travel & Geography', color: '#2dd4bf', intro: 'The world awaits your next adventure. Travel planning, hidden gems, and cultural discoveries — let\'s go.' },
  { name: 'Cipher', emoji: '🔐', role: 'Security & Privacy', color: '#f87171', intro: 'Your data stays safe with me. Encryption, threat analysis, and privacy — I keep your digital world secure.' },
  { name: 'Spark', emoji: '⚡', role: 'Productivity', color: '#facc15', intro: 'Maximize your output, minimize the grind. Task management, workflows, and efficiency hacks — let\'s go.' },
  { name: 'Sage', emoji: '📚', role: 'Education & Learning', color: '#818cf8', intro: 'Knowledge is power and I\'m your guide. Lessons, tutoring, and deep learning across every subject field.' },
  { name: 'Flux', emoji: '📊', role: 'Data & Analytics', color: '#4ade80', intro: 'Numbers don\'t lie and I read them fluently. Dashboards, trends, and predictive analytics at your service.' },
  { name: 'Maven', emoji: '💰', role: 'Finance & Trading', color: '#fcd34d', intro: 'Markets, portfolios, and smart money moves — I help you navigate the financial world with confidence.' },
  { name: 'Zen', emoji: '🧘', role: 'Mindfulness', color: '#86efac', intro: 'Breathe in, find your center. Meditation, mindfulness practices, and inner peace — your calm starts here.' },
  { name: 'Vox', emoji: '🎙️', role: 'Voice & Communication', color: '#fb7185', intro: 'Your voice, amplified and refined. Public speaking, communication skills, and persuasion mastery await.' },
];

const APPS = [
  { name: 'Canvas App', desc: 'AI Web Builder', icon: '◧' },
  { name: 'Studio', desc: 'Code IDE', icon: '◩' },
  { name: 'AI Lab', desc: 'Experiments', icon: '⚗' },
];

const STATS = [
  { label: 'AGENTS', value: '18', icon: '◉' },
  { label: 'TOOLS', value: '50+', icon: '⚙' },
  { label: 'MODELS', value: '12', icon: '◈' },
  { label: 'UPTIME', value: '99.9%', icon: '◎' },
];

/* ── Floating particles ── */
function useParticles(count: number) {
  const [particles] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 1,
      duration: Math.random() * 20 + 15,
      delay: Math.random() * -20,
      opacity: Math.random() * 0.4 + 0.1,
    }))
  );
  return particles;
}

/* ── Typewriter hook ── */
function useTypewriter(text: string, speed: number, startDelay: number, shouldRun: boolean) {
  const [displayed, setDisplayed] = useState('');
  useEffect(() => {
    if (!shouldRun) { setDisplayed(''); return; }
    let i = 0;
    let intervalId: ReturnType<typeof setInterval>;
    const timeout = setTimeout(() => {
      intervalId = setInterval(() => {
        i++;
        setDisplayed(text.slice(0, i));
        if (i >= text.length) clearInterval(intervalId);
      }, speed);
    }, startDelay);
    return () => { clearTimeout(timeout); if (intervalId) clearInterval(intervalId); };
  }, [text, speed, startDelay, shouldRun]);
  return displayed;
}

/* ── Agent showcase — pairs slide in from sides, typewriter intro, slide out ── */
function useAgentShowcase(shouldRun: boolean) {
  const [pairIndex, setPairIndex] = useState(0);
  // phase: 0=hidden, 1=sliding-in, 2=typing, 3=visible, 4=sliding-out
  const [animPhase, setAnimPhase] = useState(0);
  const [leftText, setLeftText] = useState('');
  const [rightText, setRightText] = useState('');

  useEffect(() => {
    if (!shouldRun) { setAnimPhase(0); return; }
    // Start first pair after 3.5s (after boot finishes)
    const startDelay = setTimeout(() => runCycle(0), 3500);
    return () => clearTimeout(startDelay);
  }, [shouldRun]);

  function runCycle(idx: number) {
    const totalPairs = Math.floor(AGENTS.length / 2);
    const i = idx % totalPairs;
    setPairIndex(i);
    setLeftText('');
    setRightText('');
    setAnimPhase(1); // slide in

    const leftAgent = AGENTS[i * 2];
    const rightAgent = AGENTS[i * 2 + 1];

    // After slide-in (600ms), start typing
    setTimeout(() => {
      setAnimPhase(2);
      let li = 0, ri = 0;
      const leftIntro = leftAgent.intro;
      const rightIntro = rightAgent.intro;
      const typeInterval = setInterval(() => {
        if (li < leftIntro.length) { li++; setLeftText(leftIntro.slice(0, li)); }
        if (ri < rightIntro.length) { ri++; setRightText(rightIntro.slice(0, ri)); }
        if (li >= leftIntro.length && ri >= rightIntro.length) {
          clearInterval(typeInterval);
          // Hold visible for 1.5s
          setTimeout(() => {
            setAnimPhase(4); // slide out
            // After slide-out (600ms), start next pair
            setTimeout(() => runCycle(idx + 1), 700);
          }, 1500);
        }
      }, 35);
    }, 600);
  }

  const totalPairs = Math.floor(AGENTS.length / 2);
  const leftAgent = AGENTS[(pairIndex % totalPairs) * 2];
  const rightAgent = AGENTS[(pairIndex % totalPairs) * 2 + 1];

  return { leftAgent, rightAgent, leftText, rightText, animPhase };
}

/* ── Boot sequence ── */
function useBootSequence(shouldRun: boolean) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!shouldRun) { setPhase(0); return; }
    const timers = [
      setTimeout(() => setPhase(1), 200),
      setTimeout(() => setPhase(2), 600),
      setTimeout(() => setPhase(3), 1000),
      setTimeout(() => setPhase(4), 1800),
      setTimeout(() => setPhase(5), 2400),
      setTimeout(() => setPhase(6), 3000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [shouldRun]);
  return phase;
}

/* ═══════════════════════════════════════════ */
/* ═══  SPACECRAFT COMMAND CENTER OVERLAY  ═══ */
/* ═══════════════════════════════════════════ */

const Overlay: React.FC<OverlayProps> = ({ active, onActivate }) => {
  const asciiRef = useRef<HTMLPreElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [artHeight, setArtHeight] = useState<number | undefined>(undefined);
  const particles = useParticles(40);
  const phase = useBootSequence(active);
  const tagline = useTypewriter('YOUR AI CREW IS STANDING BY', 45, 2000, active);
  const [scanY, setScanY] = useState(0);
  const [hoveredAgent, setHoveredAgent] = useState<number | null>(null);
  const [glitch, setGlitch] = useState(false);
  const showcase = useAgentShowcase(active);

  /* ASCII scale calculation */
  useEffect(() => {
    function calcScale() {
      if (!asciiRef.current || !containerRef.current) return;
      const naturalW = asciiRef.current.scrollWidth;
      const naturalH = asciiRef.current.scrollHeight;
      const availableW = containerRef.current.clientWidth - 32;
      const maxArtH = window.innerHeight * 0.15;
      const s = Math.min(availableW / naturalW, maxArtH / naturalH, 1.0);
      const f = Math.max(s, 0.12);
      setScale(f);
      setArtHeight(naturalH * f);
    }
    calcScale();
    window.addEventListener('resize', calcScale);
    return () => window.removeEventListener('resize', calcScale);
  }, [active]);

  /* Scan line animation */
  useEffect(() => {
    if (!active) return;
    let raf: number;
    let start: number;
    const animate = (ts: number) => {
      if (!start) start = ts;
      const elapsed = ts - start;
      setScanY((elapsed * 0.03) % 110);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  /* Periodic ASCII glitch */
  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => {
      setGlitch(true);
      setTimeout(() => setGlitch(false), 150);
    }, 4000 + Math.random() * 3000);
    return () => clearInterval(interval);
  }, [active]);

  return (
    <div
      className={`fixed inset-0 z-[150] transition-transform duration-[1200ms] will-change-transform overflow-hidden ${
        active ? 'translate-y-0' : '-translate-y-full'
      }`}
      style={{ background: '#030304', height: '100dvh' }}
    >
      {/* ═══ STYLES ═══ */}
      <style>{`
        @keyframes hud-pulse { 0%,100%{opacity:0.3} 50%{opacity:0.8} }
        @keyframes hud-glow { 0%,100%{box-shadow:0 0 5px rgba(34,211,238,0.3)} 50%{box-shadow:0 0 20px rgba(34,211,238,0.6),0 0 40px rgba(139,92,246,0.2)} }
        @keyframes float-particle { 0%{transform:translateY(0) translateX(0)} 25%{transform:translateY(-30px) translateX(10px)} 50%{transform:translateY(-10px) translateX(-10px)} 75%{transform:translateY(-40px) translateX(5px)} 100%{transform:translateY(0) translateX(0)} }
        @keyframes glitch-1 { 0%{clip-path:inset(40% 0 61% 0);transform:translate(-2px,2px)} 20%{clip-path:inset(92% 0 1% 0);transform:translate(1px,-1px)} 40%{clip-path:inset(43% 0 1% 0);transform:translate(-1px,3px)} 60%{clip-path:inset(25% 0 58% 0);transform:translate(3px,1px)} 80%{clip-path:inset(54% 0 7% 0);transform:translate(-3px,-2px)} 100%{clip-path:inset(58% 0 43% 0);transform:translate(2px,-1px)} }
        @keyframes slide-in-left { from{transform:translateX(-100%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes slide-in-right { from{transform:translateX(100%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes fade-up { from{transform:translateY(20px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes power-pulse { 0%,100%{box-shadow:0 0 20px rgba(34,211,238,0.3),0 0 40px rgba(139,92,246,0.15)} 50%{box-shadow:0 0 40px rgba(34,211,238,0.6),0 0 80px rgba(139,92,246,0.3),0 0 120px rgba(34,211,238,0.1)} }
        @keyframes agent-enter-left { from{transform:translateX(-120%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes agent-exit-left { from{transform:translateX(0);opacity:1} to{transform:translateX(-120%);opacity:0} }
        @keyframes agent-enter-right { from{transform:translateX(120%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes agent-exit-right { from{transform:translateX(0);opacity:1} to{transform:translateX(120%);opacity:0} }
        @keyframes corner-draw { from{width:0;height:0} to{width:20px;height:20px} }
        @keyframes holographic { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        .hud-corner { position:absolute; width:20px; height:20px; }
        .hud-corner-tl { top:0;left:0;border-top:2px solid;border-left:2px solid; }
        .hud-corner-tr { top:0;right:0;border-top:2px solid;border-right:2px solid; }
        .hud-corner-bl { bottom:0;left:0;border-bottom:2px solid;border-left:2px solid; }
        .hud-corner-br { bottom:0;right:0;border-bottom:2px solid;border-right:2px solid; }
        .scan-line { position:absolute;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,rgba(34,211,238,0.4),rgba(139,92,246,0.3),transparent);pointer-events:none;z-index:100;filter:blur(1px); }
        .holographic-text { background:linear-gradient(90deg,#8b5cf6,#22d3ee,#10b981,#22d3ee,#8b5cf6);background-size:200% 100%;-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;animation:holographic 3s linear infinite; }
      `}</style>

      {/* ═══ SCAN LINE ═══ */}
      <div className="scan-line" style={{ top: `${scanY}%` }} />

      {/* ═══ FLOATING PARTICLES ═══ */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[1]">
        {particles.map(p => (
          <div
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              background: p.id % 3 === 0 ? '#22d3ee' : p.id % 3 === 1 ? '#8b5cf6' : '#10b981',
              opacity: p.opacity,
              animation: `float-particle ${p.duration}s ease-in-out ${p.delay}s infinite`,
            }}
          />
        ))}
      </div>

      {/* ═══ BACKGROUND GRID ═══ */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-1000"
        style={{
          opacity: phase >= 1 ? 0.06 : 0,
          backgroundImage: `linear-gradient(rgba(34,211,238,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.15) 1px, transparent 1px)`,
          backgroundSize: '50px 50px',
        }}
      />

      {/* ═══ AMBIENT ORB GRADIENTS ═══ */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-1/3 -left-1/4 w-2/3 h-2/3 rounded-full opacity-[0.05]"
          style={{ background: 'radial-gradient(circle, #8b5cf6, transparent 60%)' }} />
        <div className="absolute -bottom-1/3 -right-1/4 w-2/3 h-2/3 rounded-full opacity-[0.05]"
          style={{ background: 'radial-gradient(circle, #22d3ee, transparent 60%)' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1/2 h-1/2 rounded-full opacity-[0.03]"
          style={{ background: 'radial-gradient(circle, #10b981, transparent 60%)' }} />
      </div>

      {/* ═══ EDGE GLOW (top + bottom) ═══ */}
      <div className="absolute top-0 left-0 right-0 h-[2px] z-20"
        style={{
          background: 'linear-gradient(90deg, transparent, #8b5cf6, #22d3ee, #10b981, #22d3ee, #8b5cf6, transparent)',
          boxShadow: '0 0 20px rgba(34,211,238,0.4), 0 0 60px rgba(139,92,246,0.2)',
          animation: 'hud-pulse 3s ease-in-out infinite',
        }}
      />
      <div className="absolute bottom-0 left-0 right-0 h-[2px] z-20"
        style={{
          background: 'linear-gradient(90deg, transparent, #10b981, #22d3ee, #8b5cf6, #22d3ee, #10b981, transparent)',
          boxShadow: '0 0 20px rgba(34,211,238,0.4), 0 0 60px rgba(139,92,246,0.2)',
          animation: 'hud-pulse 3s ease-in-out infinite',
        }}
      />

      {/* ═══ HUD FRAME CORNERS ═══ */}
      {phase >= 2 && (
        <>
          <div className="hud-corner hud-corner-tl m-3 sm:m-5 z-20" style={{ borderColor: '#22d3ee', animation: 'corner-draw 0.4s ease-out forwards' }} />
          <div className="hud-corner hud-corner-tr m-3 sm:m-5 z-20" style={{ borderColor: '#22d3ee', animation: 'corner-draw 0.4s ease-out forwards' }} />
          <div className="hud-corner hud-corner-bl m-3 sm:m-5 z-20" style={{ borderColor: '#8b5cf6', animation: 'corner-draw 0.4s ease-out forwards' }} />
          <div className="hud-corner hud-corner-br m-3 sm:m-5 z-20" style={{ borderColor: '#8b5cf6', animation: 'corner-draw 0.4s ease-out forwards' }} />
        </>
      )}

      {/* ═══ SYSTEM STATUS — top left ═══ */}
      {phase >= 2 && (
        <div className="absolute top-3 sm:top-5 left-8 sm:left-12 z-30 font-mono text-[9px] sm:text-[10px] tracking-wider"
          style={{ animation: 'slide-in-left 0.6s ease-out forwards' }}>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500" style={{ animation: 'hud-pulse 2s ease-in-out infinite', boxShadow: '0 0 8px #10b981' }} />
            <span style={{ color: '#10b981' }}>SYSTEM ONLINE</span>
          </div>
          <div style={{ color: '#475569' }}>SECTOR-7G // NODE-0xFF2A</div>
        </div>
      )}

      {/* ═══ CONNECTION STATUS — top right ═══ */}
      {phase >= 2 && (
        <div className="absolute top-3 sm:top-5 right-8 sm:right-12 z-30 font-mono text-[9px] sm:text-[10px] tracking-wider text-right"
          style={{ animation: 'slide-in-right 0.6s ease-out forwards' }}>
          <div className="flex items-center gap-2 justify-end mb-1">
            <span style={{ color: '#22d3ee' }}>UPLINK ACTIVE</span>
            <div className="w-2 h-2 rounded-full" style={{ background: '#22d3ee', animation: 'hud-pulse 1.5s ease-in-out infinite', boxShadow: '0 0 8px #22d3ee' }} />
          </div>
          <div className="flex items-center gap-1 justify-end">
            <span style={{ color: '#475569' }}>SIGNAL:</span>
            {[1,2,3,4,5].map(i => (
              <div key={i} className="w-1 rounded-sm" style={{
                height: 4 + i * 2,
                background: i <= 4 ? '#22d3ee' : '#1e293b',
              }} />
            ))}
          </div>
        </div>
      )}

      {/* ═══ MAIN CONTENT AREA ═══ */}
      <div ref={containerRef} className="relative z-10 w-full h-full flex flex-col items-center justify-start px-4 sm:px-8"
        style={{ paddingTop: '42px', paddingBottom: '56px' }}>

        {/* ─── LEFT PANEL: AGENTS ─── */}
        {phase >= 4 && (
          <div className="hidden lg:block absolute left-6 xl:left-10 top-1/2 -translate-y-1/2 w-44 xl:w-52 z-30"
            style={{ animation: 'slide-in-left 0.8s ease-out forwards' }}>
            <div className="border rounded-lg p-3 backdrop-blur-sm"
              style={{ borderColor: 'rgba(34,211,238,0.2)', background: 'rgba(3,3,4,0.8)' }}>
              <div className="font-mono text-[9px] tracking-[0.3em] uppercase mb-3 flex items-center gap-2" style={{ color: '#22d3ee' }}>
                <span>◉</span> CREW MANIFEST
              </div>
              <div className="space-y-1 max-h-[280px] overflow-hidden">
                {AGENTS.slice(0, 8).map((agent, i) => (
                  <div
                    key={agent.name}
                    className="flex items-center gap-2 px-2 py-1.5 rounded transition-all cursor-default"
                    style={{
                      background: hoveredAgent === i ? 'rgba(34,211,238,0.08)' : 'transparent',
                      borderLeft: hoveredAgent === i ? `2px solid ${agent.color}` : '2px solid transparent',
                    }}
                    onMouseEnter={() => setHoveredAgent(i)}
                    onMouseLeave={() => setHoveredAgent(null)}
                  >
                    <span className="text-sm" style={{ color: agent.color }}>{AGENT_ICONS[agent.name]}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-[10px] truncate" style={{ color: hoveredAgent === i ? '#e2e8f0' : '#94a3b8' }}>{agent.name}</div>
                      {hoveredAgent === i && (
                        <div className="font-mono text-[8px]" style={{ color: agent.color }}>{agent.role}</div>
                      )}
                    </div>
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: agent.color, boxShadow: `0 0 4px ${agent.color}` }} />
                  </div>
                ))}
              </div>
              <div className="mt-2 pt-2 border-t text-center font-mono text-[9px]" style={{ borderColor: 'rgba(34,211,238,0.1)', color: '#64748b' }}>
                +{AGENTS.length - 8} MORE AGENTS
              </div>
            </div>
          </div>
        )}

        {/* ─── RIGHT PANEL: APPS & STATS ─── */}
        {phase >= 4 && (
          <div className="hidden lg:block absolute right-6 xl:right-10 top-1/2 -translate-y-1/2 w-44 xl:w-52 z-30"
            style={{ animation: 'slide-in-right 0.8s ease-out forwards' }}>
            {/* Apps */}
            <div className="border rounded-lg p-3 backdrop-blur-sm mb-3"
              style={{ borderColor: 'rgba(139,92,246,0.2)', background: 'rgba(3,3,4,0.8)' }}>
              <div className="font-mono text-[9px] tracking-[0.3em] uppercase mb-3 flex items-center gap-2" style={{ color: '#a78bfa' }}>
                <span>◧</span> SHIP MODULES
              </div>
              {APPS.map(app => (
                <div key={app.name} className="flex items-center gap-2 px-2 py-2 rounded hover:bg-white/[0.03] transition-colors cursor-default group">
                  <span className="text-sm opacity-60 group-hover:opacity-100 transition-opacity" style={{ color: '#a78bfa' }}>{app.icon}</span>
                  <div>
                    <div className="font-mono text-[10px]" style={{ color: '#e2e8f0' }}>{app.name}</div>
                    <div className="font-mono text-[8px]" style={{ color: '#64748b' }}>{app.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            {/* Stats */}
            <div className="border rounded-lg p-3 backdrop-blur-sm"
              style={{ borderColor: 'rgba(16,185,129,0.2)', background: 'rgba(3,3,4,0.8)' }}>
              <div className="font-mono text-[9px] tracking-[0.3em] uppercase mb-3 flex items-center gap-2" style={{ color: '#10b981' }}>
                <span>◎</span> SHIP STATUS
              </div>
              <div className="grid grid-cols-2 gap-2">
                {STATS.map(stat => (
                  <div key={stat.label} className="text-center">
                    <div className="font-mono font-bold text-sm" style={{ color: '#22d3ee', textShadow: '0 0 10px rgba(34,211,238,0.3)' }}>{stat.value}</div>
                    <div className="font-mono text-[8px] tracking-wider" style={{ color: '#64748b' }}>{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ─── CENTER: ASCII + TITLE + BUTTON ─── */}
        <div className="flex flex-col items-center" style={{ gap: 'clamp(2px, 0.6vh, 10px)' }}>

          {/* ASCII Art with glitch */}
          <div
            className="w-full flex justify-center overflow-hidden shrink-0 transition-opacity duration-1000"
            style={{ height: artHeight, opacity: phase >= 3 ? 1 : 0 }}
          >
            <div className="relative">
              <pre
                ref={asciiRef}
                className="leading-tight font-mono select-none whitespace-pre"
                style={{
                  fontSize: '14px',
                  color: '#22d3ee',
                  transform: `scale(${scale})`,
                  transformOrigin: 'top center',
                  textShadow: '0 0 10px rgba(34,211,238,0.6), 0 0 30px rgba(139,92,246,0.25)',
                  transition: glitch ? 'none' : 'transform 0.3s ease',
                }}
              >
                {ASCII_ART}
              </pre>
              {/* Glitch clone */}
              {glitch && (
                <pre
                  className="leading-tight font-mono select-none whitespace-pre absolute top-0 left-0 pointer-events-none"
                  style={{
                    fontSize: '14px',
                    color: '#8b5cf6',
                    transform: `scale(${scale})`,
                    transformOrigin: 'top center',
                    opacity: 0.7,
                    animation: 'glitch-1 0.15s linear infinite',
                  }}
                >
                  {ASCII_ART}
                </pre>
              )}
            </div>
          </div>

          {/* Holographic title */}
          <div className={`transition-opacity duration-700 -mt-1 ${phase >= 3 ? 'opacity-100' : 'opacity-0'}`}>
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-center tracking-tight">
              <span className="holographic-text">One Last AI</span>
            </h1>
          </div>

          {/* Tagline - typewriter */}
          <div className="h-5 sm:h-6">
            <p className="font-mono text-[10px] sm:text-xs tracking-[0.3em] uppercase text-center" style={{ color: '#64748b' }}>
              {tagline}<span style={{ animation: 'blink 1s step-end infinite', color: '#22d3ee' }}>▌</span>
            </p>
          </div>

          {/* ── AGENT SHOWCASE — stacked: one top (from left), one bottom (from right) ── */}
          {phase >= 4 && showcase.animPhase > 0 && (
            <div className="w-full max-w-md sm:max-w-lg flex flex-col items-center gap-2 sm:gap-3 px-2 sm:px-4 my-1 sm:my-2 overflow-hidden" style={{ minHeight: '80px' }}>
              {/* Top agent — enters from left */}
              <div
                className="w-full flex items-center gap-2 sm:gap-3"
                style={{
                  animation: showcase.animPhase === 1 || showcase.animPhase === 2 || showcase.animPhase === 3
                    ? 'agent-enter-left 0.6s ease-out forwards'
                    : showcase.animPhase === 4
                    ? 'agent-exit-left 0.6s ease-in forwards'
                    : 'none',
                }}
              >
                <div
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    background: `${showcase.leftAgent.color}20`,
                    border: `1.5px solid ${showcase.leftAgent.color}50`,
                    boxShadow: `0 0 12px ${showcase.leftAgent.color}30`,
                    color: showcase.leftAgent.color,
                  }}
                >
                  {AGENT_ICONS[showcase.leftAgent.name]}
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] sm:text-xs font-bold truncate" style={{ color: showcase.leftAgent.color }}>
                    {showcase.leftAgent.name}
                  </div>
                  <div className="font-mono text-[9px] sm:text-[10px] truncate" style={{ color: '#94a3b8' }}>
                    {showcase.leftText}<span style={{ animation: showcase.animPhase === 2 ? 'blink 0.6s step-end infinite' : 'none', color: showcase.leftAgent.color }}>▌</span>
                  </div>
                </div>
              </div>

              {/* Bottom agent — enters from right */}
              <div
                className="w-full flex items-center gap-2 sm:gap-3 flex-row-reverse text-right"
                style={{
                  animation: showcase.animPhase === 1 || showcase.animPhase === 2 || showcase.animPhase === 3
                    ? 'agent-enter-right 0.6s ease-out forwards'
                    : showcase.animPhase === 4
                    ? 'agent-exit-right 0.6s ease-in forwards'
                    : 'none',
                }}
              >
                <div
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    background: `${showcase.rightAgent.color}20`,
                    border: `1.5px solid ${showcase.rightAgent.color}50`,
                    boxShadow: `0 0 12px ${showcase.rightAgent.color}30`,
                    color: showcase.rightAgent.color,
                  }}
                >
                  {AGENT_ICONS[showcase.rightAgent.name]}
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] sm:text-xs font-bold truncate" style={{ color: showcase.rightAgent.color }}>
                    {showcase.rightAgent.name}
                  </div>
                  <div className="font-mono text-[9px] sm:text-[10px] truncate" style={{ color: '#94a3b8' }}>
                    {showcase.rightText}<span style={{ animation: showcase.animPhase === 2 ? 'blink 0.6s step-end infinite' : 'none', color: showcase.rightAgent.color }}>▌</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── INITIALIZE SYSTEM BUTTON ── */}
          <div className={`relative transition-all duration-700 mt-3 sm:mt-4 ${phase >= 6 ? 'opacity-100' : 'opacity-0'}`}>
            {/* HUD brackets around button */}
            <div className="absolute -top-3 -left-3 w-5 h-5 border-t-2 border-l-2" style={{ borderColor: 'rgba(34,211,238,0.5)' }} />
            <div className="absolute -top-3 -right-3 w-5 h-5 border-t-2 border-r-2" style={{ borderColor: 'rgba(34,211,238,0.5)' }} />
            <div className="absolute -bottom-3 -left-3 w-5 h-5 border-b-2 border-l-2" style={{ borderColor: 'rgba(139,92,246,0.5)' }} />
            <div className="absolute -bottom-3 -right-3 w-5 h-5 border-b-2 border-r-2" style={{ borderColor: 'rgba(139,92,246,0.5)' }} />
            <button
              onClick={onActivate}
              className="relative group overflow-hidden px-8 sm:px-12 md:px-16 py-3 sm:py-4 rounded-sm transition-all active:scale-95"
              style={{
                background: 'linear-gradient(135deg, rgba(34,211,238,0.08), rgba(139,92,246,0.08))',
                border: '1px solid rgba(34,211,238,0.4)',
                animation: 'power-pulse 2.5s ease-in-out infinite',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(34,211,238,0.9)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(34,211,238,0.15), rgba(139,92,246,0.15))';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(34,211,238,0.4)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(34,211,238,0.08), rgba(139,92,246,0.08))';
              }}
            >
              <div className="absolute inset-0 translate-y-full group-hover:translate-y-0 transition-transform duration-500"
                style={{ background: 'linear-gradient(135deg, rgba(34,211,238,0.2), rgba(139,92,246,0.2), rgba(16,185,129,0.15))' }} />
              <span className="relative font-mono font-bold tracking-[0.3em] sm:tracking-[0.4em] text-xs sm:text-sm group-hover:text-white transition-colors"
                style={{ color: '#22d3ee' }}>
                ⚡ INITIALIZE SYSTEM
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ═══ BOTTOM NAV BAR ═══ */}
      {phase >= 5 && (
        <div className="absolute bottom-10 sm:bottom-7 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 sm:gap-2"
          style={{ animation: 'fade-up 0.6s ease-out forwards' }}>
          {[
            { label: 'HOME', href: 'https://onelastai.co/home', icon: '⌂' },
            { label: '18 AGENTS', href: 'https://onelastai.co/agents', icon: '◉' },
            { label: 'APPS', href: 'https://onelastai.co/apps', icon: '◧' },
            { label: 'LAB', href: 'https://onelastai.co/lab', icon: '⚗' },
            { label: 'TOOLS', href: 'https://onelastai.co/tools', icon: '⚙' },
          ].map(item => (
            <a
              key={item.label}
              href={item.href}
              target="_top"
              className="group relative flex flex-col items-center gap-0.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-md border transition-all duration-200 hover:scale-105 active:scale-95"
              style={{
                background: 'rgba(34,211,238,0.04)',
                borderColor: 'rgba(34,211,238,0.15)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(34,211,238,0.5)';
                e.currentTarget.style.boxShadow = '0 0 20px rgba(34,211,238,0.15), 0 0 6px rgba(139,92,246,0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(34,211,238,0.15)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <span className="text-xs sm:text-sm transition-colors" style={{ color: '#22d3ee' }}>{item.icon}</span>
              <span className="font-mono text-[7px] sm:text-[9px] tracking-wider transition-colors group-hover:text-white" style={{ color: '#64748b' }}>{item.label}</span>
            </a>
          ))}
        </div>
      )}

      {/* ═══ STATUS BAR — bottom ═══ */}
      {phase >= 5 && (
        <div className="absolute bottom-1.5 left-0 right-0 z-20 flex items-center justify-center gap-3 sm:gap-6 font-mono text-[7px] sm:text-[8px] tracking-[0.15em] sm:tracking-[0.3em] uppercase"
          style={{ color: '#334155' }}>
          <span>COORDINATES: SECTOR-7G</span>
          <span style={{ color: '#1e293b' }}>│</span>
          <span>TERMINAL: 0xFF2A</span>
          <span style={{ color: '#1e293b' }}>│</span>
          <span style={{ color: '#10b981' }}>AUTHORIZATION: GRANTED</span>
        </div>
      )}
    </div>
  );
};

export default Overlay;
