import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export type Mood = 'idle' | 'happy' | 'sleepy' | 'wave' | 'calm';
export type Activity = 'laptop' | 'workout' | 'shower' | 'eat' | 'write' | 'read' | 'call' | 'relax' | 'sleep';

/** Work out what Home Girl should be doing from a block. */
export function activityFor(title: string | undefined, areaId: string | undefined, night: boolean): Activity {
  if (night) return 'sleep';
  if (!title || !areaId) return 'laptop';
  const t = title.toLowerCase();
  if (areaId === 'health' || /workout|gym|run|exercise/.test(t)) return 'workout';
  if (/shower|bath|set up|get ready/.test(t)) return 'shower';
  if (/breakfast|lunch|dinner|eat|meal/.test(t)) return 'eat';
  if (areaId === 'class' || /assignment|classwork|homework/.test(t)) return 'write';
  if (areaId === 'learn' || /read|study/.test(t)) return 'read';
  if (areaId === 'forzion' || areaId === 'network' || areaId === 'career' || /call|meet|interview|drill/.test(t)) return 'call';
  if (areaId === 'rest' || /wind down|free time|rest|break/.test(t)) return 'relax';
  return 'laptop';
}

const SKIN = '#8A5636';
const SKIN_D = '#744528';
const HAIR = '#1C1311';
const TOP = '#F28DB2';
const INK = '#1C1311';

type Eyes = 'open' | 'closed' | 'happy' | 'down';
type Mouth = 'smile' | 'grin' | 'talk' | 'chew' | 'o';

function Head({ eyes, mouth, glance, towel, headband, phones }: { eyes: Eyes; mouth: Mouth; glance: number; towel?: boolean; headband?: boolean; phones?: boolean }) {
  return (
    <g>
      {towel ? (
        <path d="M72 66c-6-26 10-40 28-40s34 14 28 40c-6-10-16-14-28-14s-22 4-28 14z" fill="#F2F2EF" />
      ) : (
        <>
          <circle cx="72" cy="52" r="17" fill={HAIR} />
          <circle cx="128" cy="52" r="17" fill={HAIR} />
          <path d="M74 66c0-18 12-28 26-28s26 10 26 28" fill={HAIR} />
        </>
      )}
      <ellipse cx="100" cy="76" rx="24" ry="26" fill={SKIN} />
      {towel ? <path d="M76 64c4-10 14-14 24-14s20 4 24 14c-8-4-16-5-24-5s-16 1-24 5z" fill="#E4E4DF" />
        : <path d="M76 66c4-12 14-18 24-18s20 6 24 18c-8-6-16-8-24-8s-16 2-24 8z" fill={HAIR} />}
      {headband && <path d="M76 64c8-8 40-8 48 0" stroke="#C6F432" strokeWidth="5" fill="none" strokeLinecap="round" />}
      {!towel && <><circle cx="76" cy="86" r="4" fill="none" stroke="#E7C66B" strokeWidth="1.8" /><circle cx="124" cy="86" r="4" fill="none" stroke="#E7C66B" strokeWidth="1.8" /></>}
      {phones && (
        <g>
          <path d="M74 76c0-24 52-24 52 0" stroke="#3A3D42" strokeWidth="4" fill="none" />
          <rect x="68" y="72" width="10" height="16" rx="4" fill="#7AA7F5" />
          <rect x="122" y="72" width="10" height="16" rx="4" fill="#7AA7F5" />
        </g>
      )}
      {eyes === 'closed' ? (
        <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none"><path d="M86 77q5 4 10 0" /><path d="M104 77q5 4 10 0" /></g>
      ) : eyes === 'happy' ? (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none"><path d="M86 78q5-6 10 0" /><path d="M104 78q5-6 10 0" /></g>
      ) : (
        <motion.g animate={{ x: eyes === 'down' ? 0 : glance, y: eyes === 'down' ? 2.5 : 0 }} transition={{ duration: 0.3 }}>
          <ellipse cx="91" cy="77" rx="3.6" ry={eyes === 'down' ? 3.2 : 4.4} fill={INK} />
          <ellipse cx="109" cy="77" rx="3.6" ry={eyes === 'down' ? 3.2 : 4.4} fill={INK} />
          <circle cx="92.3" cy="75.6" r="1.2" fill="#fff" />
          <circle cx="110.3" cy="75.6" r="1.2" fill="#fff" />
        </motion.g>
      )}
      <g stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.85">
        <path d={eyes === 'happy' ? 'M85 69q6-4 11 0' : 'M86 70q5-2 10 0'} /><path d={eyes === 'happy' ? 'M104 69q6-4 11 0' : 'M104 70q5-2 10 0'} />
      </g>
      <ellipse cx="85" cy="87" rx="5" ry="3" fill="#E36B8F" opacity="0.45" />
      <ellipse cx="115" cy="87" rx="5" ry="3" fill="#E36B8F" opacity="0.45" />
      {mouth === 'grin' && <path d="M93 89q7 8 14 0z" fill="#5A1E2C" />}
      {mouth === 'smile' && <path d="M95 90q5 4 10 0" stroke="#5A1E2C" strokeWidth="2.2" fill="none" strokeLinecap="round" />}
      {mouth === 'o' && <ellipse cx="100" cy="91" rx="2.5" ry="3" fill="#5A1E2C" />}
      {(mouth === 'talk' || mouth === 'chew') && (
        <motion.ellipse cx="100" cy="91" rx={mouth === 'chew' ? 4 : 3.5} fill="#5A1E2C"
          animate={{ ry: mouth === 'chew' ? [1, 2.6, 1] : [1, 3.5, 1.5, 3, 1] }} transition={{ duration: mouth === 'chew' ? 0.5 : 0.9, repeat: Infinity }} />
      )}
    </g>
  );
}

const Arm = ({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) => (
  <g><path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={TOP} strokeWidth="9" strokeLinecap="round" /><circle cx={x2} cy={y2} r="6" fill={SKIN} /></g>
);
const Torso = ({ color = TOP }: { color?: string }) => (
  <g>
    <path d="M68 150c0-26 14-40 32-40s32 14 32 40z" fill={color} />
    <rect x="94" y="96" width="12" height="16" rx="5" fill={SKIN_D} />
  </g>
);
const Desk = () => <rect x="10" y="122" width="180" height="8" rx="3" fill="#2E3136" />;
const loop = (d: number, delay = 0) => ({ duration: d, repeat: Infinity, ease: 'easeInOut' as const, delay });

interface Props { mood: Mood; line: string; accent?: string; activity?: Activity; big?: boolean; }

export function HomeGirl({ mood, line, accent = '#C6F432', activity = 'laptop', big = false }: Props) {
  const [blink, setBlink] = useState(false);
  const [glance, setGlance] = useState(0);
  useEffect(() => {
    let t: number;
    const tick = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 130);
        if (Math.random() < 0.35) { setGlance(Math.random() < 0.5 ? -2 : 2); window.setTimeout(() => setGlance(0), 1200); }
        tick();
      }, 2200 + Math.random() * 2400);
    };
    tick();
    return () => window.clearTimeout(t);
  }, []);

  const happy = mood === 'happy';
  const act: Activity = mood === 'sleepy' ? 'sleep' : activity;
  const openEyes: Eyes = blink ? 'closed' : 'open';

  let scene: React.ReactNode;
  if (happy) {
    scene = (
      <motion.g animate={{ y: [0, -12, 0, -6, 0] }} transition={{ duration: 0.9 }}>
        <Torso />
        <motion.g animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 0.9 }} style={{ originX: '100px', originY: '100px' }}>
          <Head eyes="happy" mouth="grin" glance={0} />
        </motion.g>
        <Arm x1={76} y1={118} x2={58} y2={82} /><Arm x1={124} y1={118} x2={142} y2={82} />
      </motion.g>
    );
  } else if (act === 'workout') {
    scene = (
      <g>
        <rect x="40" y="140" width="120" height="6" rx="3" fill="#6FD3C7" opacity="0.5" />
        <motion.g animate={{ y: [0, -4, 0] }} transition={loop(0.9)}>
          <Torso color="#6FD3C7" />
          <Head eyes={openEyes} mouth="o" glance={glance} headband />
          <motion.g animate={{ y: [0, -26, 0] }} transition={loop(0.9)}>
            <Arm x1={76} y1={118} x2={60} y2={104} /><rect x="48" y="98" width="24" height="7" rx="3" fill="#3A3D42" />
          </motion.g>
          <motion.g animate={{ y: [-26, 0, -26] }} transition={loop(0.9)}>
            <Arm x1={124} y1={118} x2={140} y2={104} /><rect x="128" y="98" width="24" height="7" rx="3" fill="#3A3D42" />
          </motion.g>
        </motion.g>
        <motion.circle cx="128" cy="62" r="2.5" fill="#9DD9F5" animate={{ y: [0, 14], opacity: [1, 0] }} transition={loop(1.2)} />
      </g>
    );
  } else if (act === 'shower') {
    scene = (
      <g>
        <Torso color="#F2F2EF" />
        <path d="M86 112l14 20 14-20" stroke="#D9D9D3" strokeWidth="3" fill="none" />
        <Head eyes={openEyes} mouth="smile" glance={glance} towel />
        <Arm x1={76} y1={120} x2={70} y2={124} />
        <motion.g animate={{ x: [0, 6, 0] }} transition={loop(0.35)}>
          <Arm x1={124} y1={118} x2={106} y2={94} />
          <rect x="96" y="90" width="18" height="4" rx="2" fill="#7AA7F5" />
        </motion.g>
        {[0, 1, 2, 3].map((i) => (
          <motion.circle key={i} cx={50 + i * 34} cy="120" r={4 + (i % 2) * 3} fill="none" stroke="#9DD9F5" strokeWidth="1.5"
            animate={{ y: [0, -90], opacity: [0, 0.9, 0] }} transition={loop(3, i * 0.7)} />
        ))}
      </g>
    );
  } else if (act === 'eat') {
    scene = (
      <g>
        <Torso />
        <Head eyes={openEyes} mouth="chew" glance={glance} />
        <Desk />
        <path d="M76 110h48a24 12 0 0 1-48 0z" fill="#F5A97F" transform="translate(0 2)" />
        <ellipse cx="100" cy="112" rx="24" ry="4" fill="#E7C66B" />
        {[0, 1].map((i) => (
          <motion.path key={i} d="M95 104c-3-4 3-6 0-10" stroke="#B8B9B4" strokeWidth="1.6" fill="none" strokeLinecap="round"
            transform={`translate(${i * 10} 0)`} animate={{ opacity: [0, 0.8, 0], y: [0, -8] }} transition={loop(2.2, i)} />
        ))}
        <Arm x1={76} y1={120} x2={74} y2={124} />
        <motion.g animate={{ x: [0, -14, 0], y: [0, -20, 0] }} transition={loop(1.6)}>
          <Arm x1={124} y1={118} x2={116} y2={108} />
          <path d="M116 108l-6-8" stroke="#D9D9D3" strokeWidth="3" strokeLinecap="round" />
        </motion.g>
      </g>
    );
  } else if (act === 'write') {
    scene = (
      <g>
        <Torso />
        <Head eyes={blink ? 'closed' : 'down'} mouth="smile" glance={0} />
        <Desk />
        <rect x="70" y="112" width="60" height="10" rx="2" fill="#F2F2EF" transform="skewX(-10)" />
        <g stroke="#9D8CF2" strokeWidth="1" opacity="0.7"><path d="M74 115h48M73 118h48" /></g>
        <circle cx="80" cy="120" r="6" fill={SKIN} />
        <motion.g animate={{ x: [0, 18, 4, 22, 0] }} transition={loop(2.4)}>
          <circle cx="104" cy="118" r="6" fill={SKIN} />
          <path d="M108 116l8-14" stroke="#E7C66B" strokeWidth="3" strokeLinecap="round" />
        </motion.g>
      </g>
    );
  } else if (act === 'read') {
    scene = (
      <g>
        <Torso />
        <Head eyes={blink ? 'closed' : 'down'} mouth="smile" glance={0} />
        <path d="M72 112l28 6 28-6v14l-28 6-28-6z" fill="#E7C66B" />
        <path d="M100 118v14" stroke="#B89A3E" strokeWidth="1.5" />
        <motion.path d="M100 118l26-5v12l-26 6z" fill="#F7E7A6" style={{ originX: '100px' }}
          animate={{ scaleX: [1, 1, -1, -1], opacity: [1, 1, 0.8, 0] }} transition={loop(5)} />
        <circle cx="72" cy="122" r="6" fill={SKIN} /><circle cx="128" cy="122" r="6" fill={SKIN} />
      </g>
    );
  } else if (act === 'call') {
    scene = (
      <g>
        <Torso />
        <Head eyes={openEyes} mouth="talk" glance={glance} phones />
        <path d="M70 84q4 16 22 10" stroke="#3A3D42" strokeWidth="2.5" fill="none" />
        <circle cx="93" cy="94" r="2.5" fill="#3A3D42" />
        <Desk />
        <path d="M74 122l6-30h40l6 30z" fill="#3A3D42" />
        <circle cx="100" cy="106" r="4" fill={accent} />
        <motion.g animate={{ rotate: [0, -10, 0] }} transition={loop(1.8)} style={{ originX: '124px', originY: '120px' }}>
          <Arm x1={124} y1={120} x2={140} y2={104} />
        </motion.g>
        <circle cx="82" cy="120" r="6" fill={SKIN} />
        {[0, 1, 2].map((i) => (
          <motion.circle key={i} cx={150 + i * 9} cy="56" r="3" fill={accent} animate={{ opacity: [0.2, 1, 0.2] }} transition={loop(1, i * 0.2)} />
        ))}
      </g>
    );
  } else if (act === 'relax') {
    scene = (
      <motion.g animate={{ rotate: [-2, 2, -2] }} transition={loop(3)} style={{ originX: '100px', originY: '150px' }}>
        <Torso />
        <Head eyes={blink ? 'closed' : 'happy'} mouth="smile" glance={0} phones />
        <Arm x1={76} y1={120} x2={86} y2={130} /><Arm x1={124} y1={120} x2={114} y2={130} />
        {['♪', '♫'].map((n, i) => (
          <motion.text key={n} x={140 + i * 14} y="70" fill={accent} fontSize="16" animate={{ y: [0, -24], opacity: [0, 1, 0] }} transition={loop(2.6, i * 1.3)}>{n}</motion.text>
        ))}
      </motion.g>
    );
  } else if (act === 'sleep') {
    scene = (
      <g>
        <motion.g animate={{ y: [8, 10, 8] }} transition={loop(4)}>
          <Torso />
          <motion.g style={{ originX: '100px', originY: '100px' }} animate={{ rotate: 14 }}>
            <Head eyes="closed" mouth="o" glance={0} />
          </motion.g>
        </motion.g>
        <Desk />
        <path d="M74 122l6-30h40l6 30z" fill="#2A2D31" />
        <ellipse cx="100" cy="119" rx="26" ry="5" fill={SKIN_D} />
      </g>
    );
  } else {
    // laptop: deep work
    scene = (
      <g>
        <motion.g animate={{ y: [0, -1.5, 0] }} transition={loop(2.2)}>
          <Torso />
          <Head eyes={openEyes} mouth="smile" glance={glance} />
        </motion.g>
        <Desk />
        <path d="M74 122l6-30h40l6 30z" fill="#3A3D42" />
        <motion.circle cx="100" cy="106" r="4" fill={accent} animate={{ opacity: [0.5, 1, 0.5] }} transition={loop(2)} />
        <g transform="translate(30 104)">
          <rect width="16" height="18" rx="3" fill="#F2F2EF" />
          <path d="M16 5h4a4 4 0 0 1 0 8h-4" stroke="#F2F2EF" strokeWidth="2.5" fill="none" />
          {[0, 1].map((i) => (
            <motion.path key={i} d="M5 -3c-3-4 3-6 0-10" stroke="#B8B9B4" strokeWidth="1.6" fill="none" strokeLinecap="round"
              transform={`translate(${i * 6} 0)`} animate={{ opacity: [0, 0.8, 0], y: [0, -6] }} transition={loop(2.4, i * 1.1)} />
          ))}
        </g>
        {mood === 'wave' ? (
          <>
            <circle cx="82" cy="120" r="6" fill={SKIN} />
            <motion.g style={{ originX: '128px', originY: '118px' }} animate={{ rotate: [0, -25, 5, -25, 0] }} transition={{ duration: 1.3, repeat: 2 }}>
              <Arm x1={126} y1={118} x2={140} y2={88} />
            </motion.g>
          </>
        ) : (
          <>
            <motion.circle cx="84" cy="120" r="6" fill={SKIN} animate={{ y: [0, -3, 0] }} transition={{ duration: 0.28, repeat: Infinity, repeatDelay: 0.05 }} />
            <motion.circle cx="116" cy="120" r="6" fill={SKIN} animate={{ y: [0, -3, 0] }} transition={{ duration: 0.28, repeat: Infinity, delay: 0.14, repeatDelay: 0.05 }} />
          </>
        )}
      </g>
    );
  }

  return (
    <div className={`hg ${big ? 'big' : ''}`}>
      <div className="hg-stage">
        <svg viewBox="0 0 200 150" width={big ? undefined : 168} height={big ? undefined : 126} aria-hidden="true">
          <motion.circle cx="100" cy="82" r="64" fill={accent} animate={{ opacity: act === 'sleep' ? 0.05 : [0.1, 0.18, 0.1] }} transition={loop(4)} />
          <AnimatePresence mode="wait">
            <motion.g key={happy ? 'happy' : act} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
              {scene}
            </motion.g>
          </AnimatePresence>
        </svg>
        <AnimatePresence>
          {happy && Array.from({ length: 12 }, (_, i) => (
            <motion.span key={i} className="hg-confetti" style={{ background: ['#C6F432', '#F28DB2', '#7AA7F5', '#E7C66B', '#6FD3C7'][i % 5] }}
              initial={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
              animate={{ opacity: 0, x: (i - 5.5) * 15, y: [-10, -64 - (i % 3) * 14, 24], rotate: 300 }} transition={{ duration: 1.3, ease: 'easeOut' }} />
          ))}
          {act === 'sleep' && (
            <motion.span className="hg-zz" initial={{ opacity: 0, y: 0 }} animate={{ opacity: [0, 1, 0], y: -26, x: 8 }} transition={{ duration: 2.6, repeat: Infinity }}>z z</motion.span>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={line} className="hg-bubble" initial={{ opacity: 0, x: -8, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 8 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }}>
          <span className="hg-name">Home Girl</span>
          {line}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
