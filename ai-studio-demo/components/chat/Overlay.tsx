
import React, { useRef, useEffect, useState, ReactNode } from 'react';

interface OverlayProps {
  active: boolean;
  onActivate: () => void;
}

/* ── SVG glass/outline icons for agents ── */
const AGENT_ICONS: Record<string, ReactNode> = {
  'Ben Sega': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="10" x2="6" y2="10.01"/><line x1="10" y1="10" x2="10" y2="10.01"/><path d="M14 10h4"/><path d="M16 8v4"/></svg>,
  'Albert Einstein': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a7 7 0 0 0-7 7c0 2.38 1.19 4.47 3 5.74V17a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-2.26c1.81-1.27 3-3.36 3-5.74a7 7 0 0 0-7-7z"/><line x1="9" y1="21" x2="15" y2="21"/><line x1="10" y1="23" x2="14" y2="23"/></svg>,
  'Comedy King': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
  'Chess Master': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 16l-1.447.724a1 1 0 0 0-.553.894V20h12v-2.382a1 1 0 0 0-.553-.894L16 16"/><path d="M8.5 16h7l.5-4H8l.5 4z"/><path d="M10 12V8"/><path d="M14 12V8"/><circle cx="12" cy="5" r="3"/></svg>,
  'Drama Queen': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 4l3 12h14l3-12"/><path d="M7.5 16l-1 4h11l-1-4"/><path d="M5.1 8h13.8"/><circle cx="9" cy="11" r="1"/><circle cx="15" cy="11" r="1"/><path d="M12 2v2"/><path d="M8 3l1 1"/><path d="M16 3l-1 1"/></svg>,
  'Lazy Pawn': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2z"/><path d="M8 15s0-3 4-3 4 3 4 3"/><line x1="7" y1="9.5" x2="10" y2="10.5"/><line x1="17" y1="9.5" x2="14" y2="10.5"/></svg>,
  'Knight Logic': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3L21 7L17 11"/><path d="M21 7H9"/><path d="M7 21L3 17L7 13"/><path d="M3 17H15"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>,
  'Rook Jokey': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>,
  'Bishop Burger': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 20h12"/><path d="M6 16h12"/><path d="M12 4C8 4 4 7 4 12h16c0-5-4-8-8-8z"/><path d="M4 14h16"/><path d="M12 4V2"/></svg>,
  'Emma Emotional': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>,
  'Julie': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/><circle cx="8.5" cy="10.5" r="1" fill="currentColor"/><circle cx="15.5" cy="10.5" r="1" fill="currentColor"/></svg>,
  'Mrs Boss': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  'Professor Astrology': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="8"/><line x1="12" y1="16" x2="12" y2="22"/><line x1="2" y1="12" x2="8" y2="12"/><line x1="16" y1="12" x2="22" y2="12"/></svg>,
  'Nid Gaming': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4"/><path d="M8 10v4"/><circle cx="15" cy="10" r="1" fill="currentColor"/><circle cx="18" cy="13" r="1" fill="currentColor"/></svg>,
  'Chef Biew': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 20h12"/><path d="M6 16h12"/><path d="M12 4C8 4 4 7 4 12h16c0-5-4-8-8-8z"/><path d="M12 4V2"/><path d="M9 9l6 3"/><path d="M15 9l-6 3"/></svg>,
  'Tech Wizard': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>,
  'Fitness Guru': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 6.5L17.5 17.5"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4 10v4"/><path d="M20 10v4"/><path d="M7 8v8"/><path d="M17 8v8"/></svg>,
  'Travel Buddy': <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>,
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

/* ── Agent roster (canonical — matches agent-registry.ts) ── */
const AGENTS = [
  { name: 'Ben Sega', role: 'Retro Gaming', color: '#8b5cf6', intro: 'Ready to level up? I bring retro vibes and modern gaming strategy to every challenge you face.' },
  { name: 'Albert Einstein', role: 'Theoretical Physics', color: '#6366f1', intro: 'Imagination is more important than knowledge. Let me guide you through the wonders of the universe.' },
  { name: 'Comedy King', role: 'Making You Laugh', color: '#f59e0b', intro: 'Why so serious? I deliver jokes, roasts, and comedic gold to brighten every conversation you have.' },
  { name: 'Chess Master', role: 'Strategic Thinking', color: '#10b981', intro: 'Every move matters. I analyze positions, plan ahead, and help you think several steps into the future.' },
  { name: 'Drama Queen', role: 'Theatrical Arts', color: '#a855f7', intro: 'Darling, life is a stage and I bring the drama, flair, and theatrical brilliance you never knew you needed.' },
  { name: 'Lazy Pawn', role: 'Minimum Viable Existence', color: '#94a3b8', intro: 'Doing the absolute minimum with maximum efficiency. I get you answers with absolutely zero unnecessary effort.' },
  { name: 'Knight Logic', role: 'Problem Solving', color: '#6366f1', intro: 'Logic, strategy, and razor-sharp reasoning — I tackle complex problems and break them down step by step.' },
  { name: 'Rook Jokey', role: 'Direct Communication', color: '#ef4444', intro: 'No sugarcoating here. I give you straight talk, real answers, and honest opinions with a side of humor.' },
  { name: 'Bishop Burger', role: 'Culinary Arts', color: '#f97316', intro: 'From gourmet feasts to quick bites, I cook up recipes and food ideas that delight every palate and mood.' },
  { name: 'Emma Emotional', role: 'Emotional Intelligence', color: '#ec4899', intro: 'I listen, I understand, I care. Emotional support, empathy, and heartfelt conversations are my strength.' },
  { name: 'Julie', role: 'Your Girlfriend', color: '#f472b6', intro: 'Hey babe! I am here for sweet conversations, daily check-ins, and being the supportive partner you deserve.' },
  { name: 'Mrs Boss', role: 'Leadership & Management', color: '#64748b', intro: 'Strategy, growth, and leadership — let me help you scale your vision into a thriving business reality.' },
  { name: 'Professor Astrology', role: 'Astrology & Mysticism', color: '#a855f7', intro: 'The stars have aligned for this moment. Cosmic wisdom, zodiac insights, and mystical guidance await you.' },
  { name: 'Nid Gaming', role: 'Gaming Expert', color: '#3b82f6', intro: 'Pro gamer vibes activated. Tips, walkthroughs, reviews, and gaming strategy — I live and breathe gaming.' },
  { name: 'Chef Biew', role: 'Asian Cuisine', color: '#ef4444', intro: 'Authentic Asian flavors from street food to fine dining. I bring culinary traditions from across the continent.' },
  { name: 'Tech Wizard', role: 'Technology Solutions', color: '#818cf8', intro: 'Code, gadgets, and digital magic — I solve tech problems and build solutions from concept to deployment.' },
  { name: 'Fitness Guru', role: 'Health & Fitness', color: '#22c55e', intro: 'Your fitness journey starts now. Workouts, nutrition plans, and motivation to help you crush your goals.' },
  { name: 'Travel Buddy', role: 'Travel & Adventure', color: '#14b8a6', intro: 'The world awaits your next adventure. Travel planning, hidden gems, and cultural discoveries — let\'s go.' },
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

/* ── App demo carousel — rotates through 3 app demos ── */
function useAppDemo(shouldRun: boolean) {
  const [appIndex, setAppIndex] = useState(0); // 0=chat, 1=canvas, 2=studio
  const [step, setStep] = useState(0); // steps within each demo
  const [lineIndex, setLineIndex] = useState(0); // for typewriter within steps

  const DEMOS = [
    {
      app: 'Code Generation',
      color: '#a78bfa',
      icon: '⟨/⟩',
      steps: [
        { type: 'cmd', text: '$ onelastai create my-saas-app --template fullstack-pro' },
        { type: 'info', text: '  Scaffolding project...  14 directories • 47 files\n  Installing 847 packages from registry...' },
        { type: 'code', text: '  writing src/app/layout.tsx          42 lines  ✓\n  writing src/app/page.tsx           187 lines  ✓\n  writing src/components/Hero.tsx    156 lines  ✓\n  writing src/components/Pricing.tsx 234 lines  ✓\n  writing src/lib/auth.ts             89 lines  ✓\n  writing src/lib/stripe.ts          112 lines  ✓\n  writing src/app/api/webhook/route   78 lines  ✓' },
        { type: 'info', text: '  TypeScript compilation ████████████████████ done\n  Lint check 47/47 files  •  0 errors  •  0 warnings' },
        { type: 'success', text: '✓ Project ready — 2,148 lines across 47 files  •  0 errors' },
      ]
    },
    {
      app: 'Build & Deploy',
      color: '#a78bfa',
      icon: '▲',
      steps: [
        { type: 'cmd', text: '$ npm run build && onelastai deploy --production' },
        { type: 'build', text: '  Compiling TypeScript    ████████████████████ done  3.2s\n  Optimizing bundles      ████████████████████ done  1.8s\n  Generating static pages ████████████████████ done  0.9s' },
        { type: 'success', text: '✓ Build complete — 312kb gzipped  •  47 routes  •  0 warnings' },
        { type: 'deploy', text: '  Deploying to edge network...\n  ├─ us-east-1 ✓  eu-west-1 ✓  ap-south-1 ✓\n  ├─ us-west-2 ✓  eu-central ✓  ap-northeast ✓\n  SSL provisioned ✓  CDN propagation ✓  12 regions' },
        { type: 'success', text: '✓ Live → https://my-saas-app.onelastai.co  •  TTFB 48ms  •  Score 98' },
      ]
    },
    {
      app: 'Edit & Ship',
      color: '#10b981',
      icon: '⟳',
      steps: [
        { type: 'cmd', text: '$ onelastai edit "Add OAuth login + dashboard analytics"' },
        { type: 'code', text: '  Δ src/lib/auth.ts              +34 -8  lines\n  Δ src/app/dashboard/page.tsx   +89 -12 lines\n  + src/components/Chart.tsx      142 lines\n  + src/app/api/analytics/route    67 lines\n  Δ src/middleware.ts             +18 -3  lines' },
        { type: 'info', text: '  Test suite  24/24 passing  ✓  Coverage 94.2%\n  Type check  0 errors  ✓  Lint  0 warnings' },
        { type: 'deploy', text: '  Incremental build  0.8s ✓\n  Deploying changes  ████████████████████  100%  12 regions' },
        { type: 'success', text: '✓ Shipped v1.1.0 — 2,480 lines total  •  99.97% uptime' },
      ]
    },
  ];

  useEffect(() => {
    if (!shouldRun) return;
    let cancelled = false;

    function runDemo() {
      if (cancelled) return;
      setStep(0);
      setLineIndex(0);

      let currentStep = 0;
      const advanceStep = () => {
        if (cancelled) return;
        currentStep++;
        if (currentStep < 5) {
          setStep(currentStep);
          setLineIndex(0);
          setTimeout(advanceStep, 1800);
        } else {
          // Pause then move to next app
          setTimeout(() => {
            if (cancelled) return;
            setAppIndex(prev => (prev + 1) % 3);
          }, 1200);
        }
      };
      setTimeout(advanceStep, 1800);
    }

    const startDelay = setTimeout(runDemo, 500);
    return () => { cancelled = true; clearTimeout(startDelay); };
  }, [shouldRun, appIndex]);

  // Typewriter for current step text
  useEffect(() => {
    if (!shouldRun) return;
    const demo = DEMOS[appIndex];
    if (!demo || !demo.steps[step]) return;
    const text = demo.steps[step].text;
    setLineIndex(0);
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setLineIndex(i);
      if (i >= text.length) clearInterval(interval);
    }, 20);
    return () => clearInterval(interval);
  }, [shouldRun, appIndex, step]);

  const demo = DEMOS[appIndex];
  const currentStep = demo.steps[step] || demo.steps[0];
  const visibleText = currentStep.text.slice(0, lineIndex);
  const prevSteps = demo.steps.slice(0, step);

  return { demo, appIndex, step, currentStep, visibleText, prevSteps };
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
  const [vh, setVh] = useState(typeof window !== 'undefined' ? window.innerHeight : 800);
  const compact = vh < 700;
  const particles = useParticles(40);
  const phase = useBootSequence(active);
  const tagline = useTypewriter('YOUR AI CREW IS STANDING BY', 45, 2000, active);
  const [scanY, setScanY] = useState(0);
  const [glitch, setGlitch] = useState(false);
  const showcase = useAgentShowcase(active);
  const appDemo = useAppDemo(phase >= 6);

  /* ASCII scale calculation */
  useEffect(() => {
    function calcScale() {
      if (!asciiRef.current || !containerRef.current) return;
      const naturalW = asciiRef.current.scrollWidth;
      const naturalH = asciiRef.current.scrollHeight;
      const availableW = containerRef.current.clientWidth - 32;
      const h = window.innerHeight;
      const maxArtH = h * (h < 700 ? 0.08 : h < 800 ? 0.11 : 0.15);
      const s = Math.min(availableW / naturalW, maxArtH / naturalH, 1.0);
      const f = Math.max(s, 0.12);
      setScale(f);
      setArtHeight(naturalH * f);
      setVh(h);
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
      style={{ background: '#080510', height: '100dvh' }}
    >
      {/* ═══ STYLES ═══ */}
      <style>{`
        @keyframes hud-pulse { 0%,100%{opacity:0.3} 50%{opacity:0.8} }
        @keyframes hud-glow { 0%,100%{box-shadow:0 0 5px rgba(139,92,246,0.3)} 50%{box-shadow:0 0 20px rgba(139,92,246,0.6),0 0 40px rgba(99,102,241,0.2)} }
        @keyframes float-particle { 0%{transform:translateY(0) translateX(0)} 25%{transform:translateY(-30px) translateX(10px)} 50%{transform:translateY(-10px) translateX(-10px)} 75%{transform:translateY(-40px) translateX(5px)} 100%{transform:translateY(0) translateX(0)} }
        @keyframes glitch-1 { 0%{clip-path:inset(40% 0 61% 0);transform:translate(-2px,2px)} 20%{clip-path:inset(92% 0 1% 0);transform:translate(1px,-1px)} 40%{clip-path:inset(43% 0 1% 0);transform:translate(-1px,3px)} 60%{clip-path:inset(25% 0 58% 0);transform:translate(3px,1px)} 80%{clip-path:inset(54% 0 7% 0);transform:translate(-3px,-2px)} 100%{clip-path:inset(58% 0 43% 0);transform:translate(2px,-1px)} }
        @keyframes slide-in-left { from{transform:translateX(-100%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes slide-in-right { from{transform:translateX(100%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes fade-up { from{transform:translateY(20px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes power-pulse { 0%,100%{box-shadow:0 0 20px rgba(139,92,246,0.3),0 0 40px rgba(99,102,241,0.15)} 50%{box-shadow:0 0 40px rgba(139,92,246,0.6),0 0 80px rgba(99,102,241,0.3),0 0 120px rgba(167,139,250,0.1)} }
        @keyframes agent-enter-left { from{transform:translateX(-120%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes agent-exit-left { from{transform:translateX(0);opacity:1} to{transform:translateX(-120%);opacity:0} }
        @keyframes agent-enter-right { from{transform:translateX(120%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes agent-exit-right { from{transform:translateX(0);opacity:1} to{transform:translateX(120%);opacity:0} }
        @keyframes corner-draw { from{width:0;height:0} to{width:20px;height:20px} }
        @keyframes holographic { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes open-arrow-pulse { 0%{transform:translateX(0);opacity:1} 50%{transform:translateX(4px);opacity:0.5} 100%{transform:translateX(0);opacity:1} }
        @keyframes demo-scan { 0%{top:-2%} 100%{top:102%} }
        .hud-corner { position:absolute; width:20px; height:20px; }
        .hud-corner-tl { top:0;left:0;border-top:2px solid;border-left:2px solid; }
        .hud-corner-tr { top:0;right:0;border-top:2px solid;border-right:2px solid; }
        .hud-corner-bl { bottom:0;left:0;border-bottom:2px solid;border-left:2px solid; }
        .hud-corner-br { bottom:0;right:0;border-bottom:2px solid;border-right:2px solid; }
        .scan-line { position:absolute;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,rgba(167,139,250,0.4),rgba(99,102,241,0.3),transparent);pointer-events:none;z-index:100;filter:blur(1px); }
        .holographic-text { background:linear-gradient(90deg,#a78bfa,#c4b5fd,#818cf8,#c4b5fd,#a78bfa);background-size:200% 100%;-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;animation:holographic 3s linear infinite; }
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
              background: p.id % 3 === 0 ? '#a78bfa' : p.id % 3 === 1 ? '#c4b5fd' : '#818cf8',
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
          backgroundImage: `linear-gradient(rgba(139,92,246,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.15) 1px, transparent 1px)`,
          backgroundSize: '50px 50px',
        }}
      />

      {/* ═══ AMBIENT ORB GRADIENTS ═══ */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-1/3 -left-1/4 w-2/3 h-2/3 rounded-full opacity-[0.05]"
          style={{ background: 'radial-gradient(circle, #8b5cf6, transparent 60%)' }} />
        <div className="absolute -bottom-1/3 -right-1/4 w-2/3 h-2/3 rounded-full opacity-[0.05]"
          style={{ background: 'radial-gradient(circle, #6366f1, transparent 60%)' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1/2 h-1/2 rounded-full opacity-[0.03]"
          style={{ background: 'radial-gradient(circle, #818cf8, transparent 60%)' }} />
      </div>

      {/* ═══ EDGE GLOW (top + bottom) ═══ */}
      <div className="absolute top-0 left-0 right-0 h-[2px] z-20"
        style={{
          background: 'linear-gradient(90deg, transparent, #8b5cf6, #a78bfa, #818cf8, #a78bfa, #8b5cf6, transparent)',
          boxShadow: '0 0 20px rgba(139,92,246,0.4), 0 0 60px rgba(99,102,241,0.2)',
          animation: 'hud-pulse 3s ease-in-out infinite',
        }}
      />
      <div className="absolute bottom-0 left-0 right-0 h-[2px] z-20"
        style={{
          background: 'linear-gradient(90deg, transparent, #818cf8, #a78bfa, #8b5cf6, #a78bfa, #818cf8, transparent)',
          boxShadow: '0 0 20px rgba(139,92,246,0.4), 0 0 60px rgba(99,102,241,0.2)',
          animation: 'hud-pulse 3s ease-in-out infinite',
        }}
      />

      {/* ═══ HUD FRAME CORNERS ═══ */}
      {phase >= 2 && (
        <>
          <div className="hud-corner hud-corner-tl m-3 sm:m-5 z-20" style={{ borderColor: '#a78bfa', animation: 'corner-draw 0.4s ease-out forwards' }} />
          <div className="hud-corner hud-corner-tr m-3 sm:m-5 z-20" style={{ borderColor: '#a78bfa', animation: 'corner-draw 0.4s ease-out forwards' }} />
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
            <span style={{ color: '#a78bfa' }}>UPLINK ACTIVE</span>
            <div className="w-2 h-2 rounded-full" style={{ background: '#a78bfa', animation: 'hud-pulse 1.5s ease-in-out infinite', boxShadow: '0 0 8px #a78bfa' }} />
          </div>
          <div className="flex items-center gap-1 justify-end">
            <span style={{ color: '#475569' }}>SIGNAL:</span>
            {[1,2,3,4,5].map(i => (
              <div key={i} className="w-1 rounded-sm" style={{
                height: 4 + i * 2,
                background: i <= 4 ? '#a78bfa' : '#1a1028',
              }} />
            ))}
          </div>
        </div>
      )}

      {/* ═══ MAIN CONTENT AREA ═══ */}
      <div ref={containerRef} className="relative z-10 w-full h-full flex flex-col items-center justify-center gap-3 sm:gap-4 px-4 sm:px-8"
        style={{ paddingTop: compact ? '12px' : '28px', paddingBottom: '8px' }}>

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
                  color: '#a78bfa',
                  transform: `scale(${scale})`,
                  transformOrigin: 'top center',
                  textShadow: '0 0 10px rgba(167,139,250,0.6), 0 0 30px rgba(99,102,241,0.25)',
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
            <h1 className={`${compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl'} font-bold text-center tracking-tight`}>
              <span className="holographic-text">One Last AI</span>
            </h1>
          </div>

          {/* Tagline - typewriter */}
          <div className="h-5 sm:h-6">
            <p className="font-mono text-[10px] sm:text-xs tracking-[0.3em] uppercase text-center" style={{ color: '#64748b' }}>
              {tagline}<span style={{ animation: 'blink 1s step-end infinite', color: '#a78bfa' }}>▌</span>
            </p>
          </div>

          {/* ── AGENT SHOWCASE — stacked: one top (from left), one bottom (from right) ── */}
          {phase >= 4 && showcase.animPhase > 0 && (
            <div className={`w-full max-w-md sm:max-w-lg flex flex-col items-center ${compact ? 'gap-1 px-2 my-0' : 'gap-2 sm:gap-3 px-2 sm:px-4 my-1 sm:my-2'} overflow-hidden`} style={{ minHeight: compact ? '56px' : '80px' }}>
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

          {/* ── NAV BUTTONS: 3 left | OPEN | 3 right ── */}
          <div className={`flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 ${compact ? 'mt-1' : 'mt-2 sm:mt-4'} transition-all duration-700 ${phase >= 6 ? 'opacity-100' : 'opacity-0'}`}>
            {/* Left 3 buttons */}
            {[
              { label: 'HOME', href: 'https://onelastai.co/home', icon: '⌂' },
              { label: '18 AGENTS', href: 'https://onelastai.co/agents', icon: '◉' },
              { label: 'CANVAS', href: 'https://onelastai.co/apps', icon: '◧' },
            ].map(item => (
              <a
                key={item.label}
                href={item.href}
                target="_top"
                className="group relative flex flex-col items-center gap-0.5 px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-2.5 rounded-md border transition-all duration-200 hover:scale-105 active:scale-95"
                style={{
                  background: 'rgba(139,92,246,0.04)',
                  borderColor: 'rgba(139,92,246,0.15)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(139,92,246,0.5)';
                  e.currentTarget.style.boxShadow = '0 0 20px rgba(139,92,246,0.15), 0 0 6px rgba(99,102,241,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(139,92,246,0.15)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <span className="text-[10px] sm:text-xs transition-colors" style={{ color: '#a78bfa' }}>{item.icon}</span>
                <span className="font-mono text-[6px] sm:text-[7px] md:text-[9px] tracking-wider transition-colors group-hover:text-white" style={{ color: '#64748b' }}>{item.label}</span>
              </a>
            ))}

            {/* Center OPEN button */}
            <button
              onClick={onActivate}
              className="group relative flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 md:px-7 py-2 sm:py-2.5 md:py-3.5 rounded-lg border-2 transition-all duration-300 hover:scale-105 active:scale-95"
              style={{
                background: 'linear-gradient(135deg, rgba(139,92,246,0.12), rgba(99,102,241,0.12))',
                borderColor: 'rgba(139,92,246,0.6)',
                boxShadow: '0 0 20px rgba(139,92,246,0.15), 0 0 40px rgba(99,102,241,0.08)',
                animation: 'power-pulse 2.5s ease-in-out infinite',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(139,92,246,0.9)';
                e.currentTarget.style.boxShadow = '0 0 30px rgba(139,92,246,0.3), 0 0 60px rgba(99,102,241,0.15)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(99,102,241,0.2))';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(139,92,246,0.6)';
                e.currentTarget.style.boxShadow = '0 0 20px rgba(139,92,246,0.15), 0 0 40px rgba(99,102,241,0.08)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(139,92,246,0.12), rgba(99,102,241,0.12))';
              }}
            >
              <span className="font-mono font-bold text-xs sm:text-sm md:text-base tracking-[0.2em] sm:tracking-[0.3em] transition-colors group-hover:text-white" style={{ color: '#a78bfa' }}>
                OPEN
              </span>
              <span className="flex items-center" style={{ animation: 'open-arrow-pulse 1.5s ease-in-out infinite' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:stroke-white transition-colors">
                  <path d="M5 12h14" /><path d="M12 5l7 7-7 7" />
                </svg>
              </span>
            </button>

            {/* Right 3 buttons */}
            {[
              { label: 'LAB', href: 'https://onelastai.co/lab', icon: '⚗' },
              { label: 'TOOLS', href: 'https://onelastai.co/tools', icon: '⚙' },
              { label: 'STUDIO', href: 'https://onelastai.co/studio', icon: '◩' },
            ].map(item => (
              <a
                key={item.label}
                href={item.href}
                target="_top"
                className="group relative flex flex-col items-center gap-0.5 px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-2.5 rounded-md border transition-all duration-200 hover:scale-105 active:scale-95"
                style={{
                  background: 'rgba(139,92,246,0.04)',
                  borderColor: 'rgba(139,92,246,0.15)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(139,92,246,0.5)';
                  e.currentTarget.style.boxShadow = '0 0 20px rgba(139,92,246,0.15), 0 0 6px rgba(99,102,241,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(139,92,246,0.15)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <span className="text-[10px] sm:text-xs transition-colors" style={{ color: '#a78bfa' }}>{item.icon}</span>
                <span className="font-mono text-[6px] sm:text-[7px] md:text-[9px] tracking-wider transition-colors group-hover:text-white" style={{ color: '#64748b' }}>{item.label}</span>
              </a>
            ))}
          </div>
        </div>

        {/* ═══ BOTTOM GROUP: banner + status bar ═══ */}
        <div className="w-full shrink-0 flex flex-col gap-1">

        {/* ═══ BANNER — professional development lifecycle demo ═══ */}
      {phase >= 6 && (
        <div className={`w-full z-30 rounded-lg border overflow-hidden flex flex-col sm:flex-row shrink-0 ${compact ? 'h-64' : 'h-72 sm:h-52 md:h-64'}`}
          style={{
            borderColor: `${appDemo.demo.color}25`,
            background: 'rgba(8,5,16,0.92)',
            backdropFilter: 'blur(12px)',
            boxShadow: `0 0 40px ${appDemo.demo.color}08, inset 0 1px 0 ${appDemo.demo.color}15`,
            animation: 'fade-up 0.8s ease-out forwards',
          }}
        >
          {/* HUD corner accents */}
          <div className="absolute top-0 left-0 w-5 h-5 border-t border-l" style={{ borderColor: `${appDemo.demo.color}60` }} />
          <div className="absolute top-0 right-0 w-5 h-5 border-t border-r" style={{ borderColor: `${appDemo.demo.color}60` }} />
          <div className="absolute bottom-0 left-0 w-5 h-5 border-b border-l" style={{ borderColor: 'rgba(139,92,246,0.35)' }} />
          <div className="absolute bottom-0 right-0 w-5 h-5 border-b border-r" style={{ borderColor: 'rgba(139,92,246,0.35)' }} />

          {/* ── LEFT: Professional terminal ── */}
          <div className="relative flex-1 sm:flex-1 min-w-0 flex flex-col min-h-0 max-h-[50%] sm:max-h-none">
            {/* Terminal chrome header */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 shrink-0 border-b" style={{ background: 'rgba(0,0,0,0.4)', borderColor: 'rgba(255,255,255,0.06)' }}>
              <div className="flex gap-1">
                <div className="w-[7px] h-[7px] rounded-full" style={{ background: '#ef4444' }} />
                <div className="w-[7px] h-[7px] rounded-full" style={{ background: '#f59e0b' }} />
                <div className="w-[7px] h-[7px] rounded-full" style={{ background: '#22c55e' }} />
              </div>
              <span className="font-mono text-[8px] sm:text-[9px] ml-1.5 tracking-wide" style={{ color: '#64748b' }}>
                terminal — {appDemo.demo.app.toLowerCase()}
              </span>
              <div className="ml-auto flex items-center gap-2">
                {[0,1,2].map(i => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full transition-all duration-500"
                    style={{
                      background: appDemo.appIndex === i ? ['#a78bfa','#c4b5fd','#818cf8'][i] : '#1a1028',
                      boxShadow: appDemo.appIndex === i ? `0 0 8px ${['#a78bfa','#c4b5fd','#818cf8'][i]}` : 'none'
                    }} />
                ))}
                <div className="flex items-center gap-1 ml-1 sm:hidden">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: appDemo.demo.color, animation: 'blink 1.5s ease-in-out infinite' }} />
                  <span className="font-mono text-[7px]" style={{ color: '#475569' }}>LIVE</span>
                </div>
              </div>
            </div>

            {/* Terminal output */}
            <div className="flex-1 px-3 pt-2 pb-1 overflow-hidden font-mono text-[8px] sm:text-[9px] leading-[14px] sm:leading-[16px]">
              {appDemo.prevSteps.map((s, i) => (
                <div key={i} className="whitespace-pre-wrap" style={{
                  color: s.type === 'cmd' ? '#64748b' : s.type === 'code' ? '#3b4f63' : s.type === 'success' ? '#065f4640' : '#2a3544',
                }}>
                  {s.text.split('\n').map((line: string, li: number) => <div key={li} className="truncate">{line}</div>)}
                </div>
              ))}
              <div className="whitespace-pre-wrap" style={{
                color: appDemo.currentStep.type === 'cmd' ? '#94a3b8'
                  : appDemo.currentStep.type === 'code' ? '#c4b5fd'
                  : appDemo.currentStep.type === 'info' ? '#94a3b8'
                  : appDemo.currentStep.type === 'build' ? '#a78bfa'
                  : appDemo.currentStep.type === 'deploy' ? '#c4b5fd'
                  : appDemo.currentStep.type === 'success' ? '#34d399'
                  : appDemo.demo.color,
              }}>
                {appDemo.visibleText}<span style={{ animation: 'blink 0.6s step-end infinite', color: appDemo.demo.color }}>▌</span>
              </div>
            </div>
          </div>

          {/* ── CENTER DIVIDER ── */}
          <div className="hidden sm:block w-[1px] my-2" style={{ background: `linear-gradient(180deg, transparent, ${appDemo.demo.color}30, ${appDemo.demo.color}15, transparent)` }} />
          <div className="sm:hidden h-[1px] mx-3" style={{ background: `linear-gradient(90deg, transparent, ${appDemo.demo.color}30, ${appDemo.demo.color}15, transparent)` }} />

          {/* ── RIGHT: Professional visual preview ── */}
          <div className="relative w-full sm:w-[48%] flex-1 sm:flex-none overflow-hidden">

            {/* === CODE GENERATION: Full IDE mockup === */}
            {appDemo.appIndex === 0 && (
              <div className="absolute inset-0 flex flex-col" style={{ animation: 'fade-up 0.4s ease-out' }}>
                {/* Tab bar */}
                <div className="flex items-center shrink-0 border-b" style={{ background: 'rgba(0,0,0,0.5)', borderColor: 'rgba(255,255,255,0.06)' }}>
                  {['page.tsx','Hero.tsx','Pricing.tsx','stripe.ts','auth.ts'].map((f,i) => (
                    <div key={f} className="flex items-center gap-1 px-2.5 py-1 text-[7px] sm:text-[8px] font-mono border-r cursor-default" style={{
                      background: i === 0 ? 'rgba(139,92,246,0.06)' : 'transparent',
                      borderColor: 'rgba(255,255,255,0.04)',
                      borderBottom: i === 0 ? '1.5px solid #a78bfa' : '1.5px solid transparent',
                      color: i === 0 ? '#e2e8f0' : '#475569',
                    }}>
                      <span style={{ color: i === 0 ? '#a78bfa' : '#334155', fontSize: '6px' }}>TS</span> {f}
                    </div>
                  ))}
                  <div className="ml-auto pr-2 flex items-center gap-1.5">
                    <span className="font-mono text-[7px]" style={{ color: '#a78bfa' }}>Ln 187</span>
                    <span className="font-mono text-[7px]" style={{ color: '#334155' }}>│</span>
                    <span className="font-mono text-[7px]" style={{ color: '#475569' }}>UTF-8</span>
                  </div>
                </div>
                {/* Editor body */}
                <div className="flex-1 flex overflow-hidden" style={{ background: 'rgba(0,0,0,0.3)' }}>
                  {/* Line numbers gutter */}
                  <div className="shrink-0 pr-1.5 pl-1 pt-1.5 text-right select-none border-r" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                    {Array.from({length:18},(_,i)=>i+1).map(n => (
                      <div key={n} className="font-mono leading-[11px]" style={{ fontSize: '7px', color: n === 11 ? '#a78bfa' : '#283040' }}>{n}</div>
                    ))}
                  </div>
                  {/* Code content */}
                  <div className="flex-1 pt-1.5 pl-2 overflow-hidden">
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#c084fc' }}>import</span> <span style={{ color: '#c4b5fd' }}>{'{ Metadata }'}</span> <span style={{ color: '#c084fc' }}>from</span> <span style={{ color: '#ddd6fe' }}>{"'next'"}</span>;</div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#c084fc' }}>import</span> <span style={{ color: '#c4b5fd' }}>Hero</span> <span style={{ color: '#c084fc' }}>from</span> <span style={{ color: '#ddd6fe' }}>{"'@/components/Hero'"}</span>;</div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#c084fc' }}>import</span> <span style={{ color: '#c4b5fd' }}>Pricing</span> <span style={{ color: '#c084fc' }}>from</span> <span style={{ color: '#ddd6fe' }}>{"'@/components/Pricing'"}</span>;</div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#c084fc' }}>import</span> <span style={{ color: '#c4b5fd' }}>{'{ getPlans }'}</span> <span style={{ color: '#c084fc' }}>from</span> <span style={{ color: '#ddd6fe' }}>{"'@/lib/stripe'"}</span>;</div>
                    <div className="font-mono text-[7px] leading-[11px]" style={{ color: '#1e293b' }}>&nbsp;</div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#c084fc' }}>export const</span> <span style={{ color: '#c4b5fd' }}>metadata</span><span style={{ color: '#e2e8f0' }}>: </span><span style={{ color: '#fbbf24' }}>Metadata</span><span style={{ color: '#e2e8f0' }}> = {'{'}</span></div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#e2e8f0' }}>  title: </span><span style={{ color: '#ddd6fe' }}>{"'My SaaS App'"}</span>,</div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#e2e8f0' }}>  description: </span><span style={{ color: '#ddd6fe' }}>{"'Ship faster with AI'"}</span>,</div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#e2e8f0' }}>{'};'}</span></div>
                    <div className="font-mono text-[7px] leading-[11px]" style={{ color: '#1e293b' }}>&nbsp;</div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]" style={{ background: 'rgba(139,92,246,0.04)' }}><span style={{ color: '#c084fc' }}>export default async function</span> <span style={{ color: '#86efac' }}>Page</span><span style={{ color: '#e2e8f0' }}>() {'{'}</span></div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#e2e8f0' }}>  </span><span style={{ color: '#c084fc' }}>const</span> <span style={{ color: '#c4b5fd' }}>plans</span> <span style={{ color: '#e2e8f0' }}>=</span> <span style={{ color: '#c084fc' }}>await</span> <span style={{ color: '#86efac' }}>getPlans</span><span style={{ color: '#e2e8f0' }}>();</span></div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#e2e8f0' }}>  </span><span style={{ color: '#c084fc' }}>const</span> <span style={{ color: '#c4b5fd' }}>user</span> <span style={{ color: '#e2e8f0' }}>=</span> <span style={{ color: '#c084fc' }}>await</span> <span style={{ color: '#86efac' }}>getCurrentUser</span><span style={{ color: '#e2e8f0' }}>();</span></div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#e2e8f0' }}>  </span><span style={{ color: '#c084fc' }}>return</span> <span style={{ color: '#e2e8f0' }}>(</span></div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#e2e8f0' }}>    </span><span style={{ color: '#a78bfa' }}>{'<'}</span><span style={{ color: '#86efac' }}>main</span> <span style={{ color: '#c4b5fd' }}>className</span><span style={{ color: '#e2e8f0' }}>=</span><span style={{ color: '#ddd6fe' }}>{"'min-h-screen'"}</span><span style={{ color: '#a78bfa' }}>{'>'}</span></div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#e2e8f0' }}>      </span><span style={{ color: '#a78bfa' }}>{'<'}</span><span style={{ color: '#fbbf24' }}>Hero</span> <span style={{ color: '#c4b5fd' }}>user</span><span style={{ color: '#e2e8f0' }}>=</span><span style={{ color: '#e2e8f0' }}>{'{'}</span><span style={{ color: '#c4b5fd' }}>user</span><span style={{ color: '#e2e8f0' }}>{'}'}</span> <span style={{ color: '#a78bfa' }}>/{'>'}</span></div>
                    <div className="font-mono text-[7px] sm:text-[8px] leading-[11px]"><span style={{ color: '#e2e8f0' }}>      </span><span style={{ color: '#a78bfa' }}>{'<'}</span><span style={{ color: '#fbbf24' }}>Pricing</span> <span style={{ color: '#c4b5fd' }}>plans</span><span style={{ color: '#e2e8f0' }}>=</span><span style={{ color: '#e2e8f0' }}>{'{'}</span><span style={{ color: '#c4b5fd' }}>plans</span><span style={{ color: '#e2e8f0' }}>{'}'}</span> <span style={{ color: '#a78bfa' }}>/{'>'}</span></div>
                  </div>
                  {/* Minimap */}
                  <div className="shrink-0 w-[14px] pt-1" style={{ background: 'rgba(0,0,0,0.15)' }}>
                    {Array.from({length:35}).map((_,i) => (
                      <div key={i} style={{ height: 1.5, marginBottom: 0.5, marginLeft: 2, background: `rgba(139,92,246,${i < 18 ? 0.12 : 0.04})`, width: `${25+Math.random()*65}%` }} />
                    ))}
                  </div>
                </div>
                {/* Status bar */}
                <div className="flex items-center justify-between px-2.5 py-[3px] shrink-0 border-t" style={{ background: 'rgba(139,92,246,0.04)', borderColor: 'rgba(139,92,246,0.08)' }}>
                  <div className="flex items-center gap-2">
                    <span className="text-[6px] sm:text-[7px] font-mono flex items-center gap-1" style={{ color: '#10b981' }}><span>●</span> 47 files</span>
                    <span className="text-[6px] sm:text-[7px] font-mono" style={{ color: '#a78bfa' }}>2,148 lines</span>
                    <span className="text-[6px] sm:text-[7px] font-mono" style={{ color: '#475569' }}>0 errors</span>
                  </div>
                  <span className="text-[6px] sm:text-[7px] font-mono" style={{ color: '#475569' }}>TypeScript React</span>
                </div>
              </div>
            )}

            {/* === BUILD & DEPLOY: Pipeline dashboard === */}
            {appDemo.appIndex === 1 && (
              <div className="absolute inset-0 flex flex-col p-3 gap-2" style={{ animation: 'fade-up 0.4s ease-out' }}>
                {/* Pipeline header */}
                <div className="flex items-center justify-between">
                  <div className="text-[8px] font-mono uppercase tracking-wider font-semibold" style={{ color: '#a78bfa' }}>Deployment Pipeline</div>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#a78bfa', animation: 'blink 1.5s ease-in-out infinite' }} />
                    <span className="font-mono text-[7px]" style={{ color: '#475569' }}>LIVE</span>
                  </div>
                </div>
                {/* Pipeline stages */}
                <div className="flex gap-1 items-center">
                  {['Compile','Optimize','Bundle','Deploy'].map((s,i) => {
                    const done = appDemo.step > i + 1;
                    const active = appDemo.step === i + 1;
                    return (
                      <React.Fragment key={s}>
                        {i > 0 && <div className="w-4 h-[1px]" style={{ background: done ? '#a78bfa' : '#1e293b' }} />}
                        <div className="flex items-center gap-1 px-2 py-1 rounded text-[7px] font-mono" style={{
                          background: done ? 'rgba(167,139,250,0.1)' : active ? 'rgba(167,139,250,0.06)' : 'transparent',
                          border: `1px solid ${done ? 'rgba(167,139,250,0.3)' : active ? 'rgba(167,139,250,0.2)' : 'rgba(255,255,255,0.05)'}`,
                          color: done ? '#a78bfa' : active ? '#c4b5fd' : '#475569',
                        }}>
                          {done ? '✓' : active ? '◉' : '○'} {s}
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
                {/* Region grid */}
                <div className="flex-1 rounded border p-2 overflow-hidden" style={{ background: 'rgba(0,0,0,0.25)', borderColor: 'rgba(167,139,250,0.1)' }}>
                  <div className="text-[7px] font-mono mb-2 tracking-wider uppercase" style={{ color: '#64748b' }}>Edge Regions</div>
                  <div className="grid grid-cols-3 gap-x-4 gap-y-1.5">
                    {['us-east-1','us-west-2','eu-west-1','eu-central-1','ap-south-1','ap-northeast','sa-east-1','af-south-1','me-south-1','ca-central','ap-southeast-1','ap-southeast-2'].map((r, i) => {
                      const deployed = appDemo.step >= 4 || (appDemo.step >= 3 && i < (appDemo.step - 2) * 6);
                      return (
                        <div key={r} className="flex items-center gap-1.5">
                          <div className="w-[5px] h-[5px] rounded-full transition-all duration-300" style={{ background: deployed ? '#a78bfa' : '#1e293b', boxShadow: deployed ? '0 0 6px #a78bfa' : 'none' }} />
                          <span className="text-[7px] font-mono" style={{ color: deployed ? '#c4b5fd' : '#334155' }}>{r}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {/* Metrics row */}
                <div className="flex justify-between items-center rounded px-3 py-1.5" style={{ background: 'rgba(167,139,250,0.04)', border: '1px solid rgba(167,139,250,0.08)' }}>
                  {[
                    { label: 'Bundle', value: '312kb' },
                    { label: 'TTFB', value: '48ms' },
                    { label: 'Routes', value: '47' },
                    { label: 'Score', value: '98/100' },
                  ].map(m => (
                    <div key={m.label} className="text-center">
                      <div className="text-[10px] sm:text-[11px] font-mono font-bold" style={{ color: '#a78bfa' }}>{m.value}</div>
                      <div className="text-[6px] font-mono uppercase tracking-wider" style={{ color: '#475569' }}>{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* === EDIT & SHIP: Diff view + hosting === */}
            {appDemo.appIndex === 2 && (
              <div className="absolute inset-0 flex flex-col p-3 gap-1.5" style={{ animation: 'fade-up 0.4s ease-out' }}>
                {/* Diff header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] font-mono font-semibold" style={{ color: '#e2e8f0' }}>src/lib/auth.ts</span>
                    <span className="text-[7px] font-mono px-1 rounded" style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981' }}>modified</span>
                  </div>
                  <div className="flex gap-2 text-[7px] font-mono">
                    <span style={{ color: '#10b981' }}>+34</span>
                    <span style={{ color: '#ef4444' }}>-8</span>
                  </div>
                </div>
                {/* Diff content */}
                <div className="flex-1 rounded border overflow-hidden" style={{ background: 'rgba(0,0,0,0.35)', borderColor: 'rgba(16,185,129,0.12)' }}>
                  <div className="p-2 font-mono text-[7px] sm:text-[8px] leading-[12px]">
                    <div className="flex"><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#334155' }}>1</span><span style={{ color: '#64748b' }}>{"import { NextRequest } from 'next/server';"}</span></div>
                    <div className="flex"><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#334155' }}>2</span><span style={{ color: '#64748b' }}>{"import { verifyToken } from './jwt';"}</span></div>
                    <div className="flex rounded-sm -mx-1 px-1" style={{ background: 'rgba(16,185,129,0.07)' }}><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#10b981' }}>+</span><span style={{ color: '#86efac' }}>{"import { OAuth } from './oauth-providers';"}</span></div>
                    <div className="flex rounded-sm -mx-1 px-1" style={{ background: 'rgba(16,185,129,0.07)' }}><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#10b981' }}>+</span><span style={{ color: '#86efac' }}>{"import { analytics } from './analytics';"}</span></div>
                    <div className="flex"><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#334155' }}>&nbsp;</span></div>
                    <div className="flex rounded-sm -mx-1 px-1" style={{ background: 'rgba(239,68,68,0.06)' }}><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#ef4444' }}>-</span><span style={{ color: '#fca5a5' }}>{"export function auth(req: NextRequest) {"}</span></div>
                    <div className="flex rounded-sm -mx-1 px-1" style={{ background: 'rgba(16,185,129,0.07)' }}><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#10b981' }}>+</span><span style={{ color: '#86efac' }}>{"export async function auth(req: NextRequest) {"}</span></div>
                    <div className="flex rounded-sm -mx-1 px-1" style={{ background: 'rgba(16,185,129,0.07)' }}><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#10b981' }}>+</span><span style={{ color: '#86efac' }}>{"  const session = await OAuth.verify(req);"}</span></div>
                    <div className="flex rounded-sm -mx-1 px-1" style={{ background: 'rgba(16,185,129,0.07)' }}><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#10b981' }}>+</span><span style={{ color: '#86efac' }}>{"  analytics.track('auth', session.userId);"}</span></div>
                    <div className="flex"><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#334155' }}>7</span><span style={{ color: '#64748b' }}>{"  const token = req.cookies.get('token');"}</span></div>
                    <div className="flex"><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#334155' }}>8</span><span style={{ color: '#64748b' }}>{"  return verifyToken(token?.value);"}</span></div>
                    <div className="flex"><span className="w-5 shrink-0 text-right pr-1" style={{ color: '#334155' }}>9</span><span style={{ color: '#64748b' }}>{"}"}</span></div>
                  </div>
                </div>
                {/* Test + coverage bar */}
                <div className="flex items-center gap-2">
                  <span className="text-[7px] font-mono" style={{ color: '#10b981' }}>✓ 24/24 tests</span>
                  <div className="h-[3px] flex-1 rounded-full overflow-hidden" style={{ background: 'rgba(16,185,129,0.1)' }}>
                    <div className="h-full rounded-full" style={{ width: '94%', background: 'linear-gradient(90deg, #10b981, #a78bfa)' }} />
                  </div>
                  <span className="text-[7px] font-mono" style={{ color: '#a78bfa' }}>94%</span>
                </div>
                {/* Hosting metrics */}
                <div className="flex justify-between items-center rounded px-3 py-1.5" style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.08)' }}>
                  {[
                    { label: 'Version', value: 'v1.1.0' },
                    { label: 'Uptime', value: '99.97%' },
                    { label: 'Regions', value: '12' },
                    { label: 'Total', value: '2,480 ln' },
                  ].map(m => (
                    <div key={m.label} className="text-center">
                      <div className="text-[9px] sm:text-[10px] font-mono font-bold" style={{ color: '#10b981' }}>{m.value}</div>
                      <div className="text-[5px] sm:text-[6px] font-mono uppercase tracking-wider" style={{ color: '#475569' }}>{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Scan line animation */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute left-0 right-0 h-[1px] opacity-10"
              style={{ animation: 'demo-scan 4s linear infinite', background: `linear-gradient(90deg, transparent, ${appDemo.demo.color}, transparent)` }} />
          </div>
        </div>
      )}

      {/* ═══ STATUS BAR — bottom ═══ */}
      {phase >= 5 && (
        <div className="w-full shrink-0 z-20 flex items-center justify-center gap-2 sm:gap-6 py-0.5 font-mono text-[5px] sm:text-[7px] md:text-[8px] tracking-[0.1em] sm:tracking-[0.3em] uppercase"
          style={{ color: '#334155' }}>
          <span>COORDINATES: SECTOR-7G</span>
          <span style={{ color: '#1a1028' }}>│</span>
          <span>TERMINAL: 0xFF2A</span>
          <span style={{ color: '#1a1028' }}>│</span>
          <span style={{ color: '#10b981' }}>AUTHORIZATION: GRANTED</span>
        </div>
      )}

        </div>{/* end bottom group */}
      </div>
    </div>
  );
};

export default Overlay;
