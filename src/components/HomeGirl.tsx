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

// ---------- palette ----------
const C = {
  skin: '#8A5636', skinD: '#6C3F24', hair: '#1C1311', hairL: '#2C1F1B', top: '#F28DB2', topD: '#D96F98',
  jeans: '#41618F', jeansD: '#344F76', shoe: '#F4F3EE', sole: '#C9C8C2', ink: '#1C1311', lip: '#6A2333',
  blush: '#E36B8F', gold: '#E7C66B', dark: '#34373C', desk: '#2B2E33',
};

type P = [number, number];
type Eyes = 'open' | 'closed' | 'happy' | 'down';
type Mouth = 'smile' | 'grin' | 'talk' | 'chew' | 'o' | 'flat';

const path = (pts: P[]) => 'M' + pts.map((p) => `${p[0]} ${p[1]}`).join(' L');
const loop = (duration: number, delay = 0) => ({ duration, delay, repeat: Infinity, ease: 'easeInOut' as const });

/** A limb drawn as a rounded stroke. Give one frame for a still pose, several to animate between them. */
function Seg({ frames, w, color, dur = 1, delay = 0 }: { frames: P[][]; w: number; color: string; dur?: number; delay?: number }) {
  const common = { fill: 'none', stroke: color, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (frames.length === 1) return <path d={path(frames[0])} {...common} />;
  return <motion.path {...common} initial={{ d: path(frames[0]) }} animate={{ d: frames.map(path) }} transition={loop(dur, delay)} />;
}
function Dot({ frames, r, color, dur = 1, delay = 0 }: { frames: P[]; r: number; color: string; dur?: number; delay?: number }) {
  if (frames.length === 1) return <circle cx={frames[0][0]} cy={frames[0][1]} r={r} fill={color} />;
  return <motion.circle r={r} fill={color} initial={{ cx: frames[0][0], cy: frames[0][1] }}
    animate={{ cx: frames.map((f) => f[0]), cy: frames.map((f) => f[1]) }} transition={loop(dur, delay)} />;
}

/** Arm = [shoulder, elbow, wrist]. Short pink sleeve, skin forearm, round hand. */
function Arm({ f, dur, delay, sleeve = C.top }: { f: P[][]; dur?: number; delay?: number; sleeve?: string }) {
  const mid = (a: P, b: P): P => [a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55];
  return (
    <g>
      <Seg frames={f.map((x) => [x[0], x[1], x[2]])} w={9} color={C.skin} dur={dur} delay={delay} />
      <Seg frames={f.map((x) => [x[0], mid(x[0], x[1])])} w={12} color={sleeve} dur={dur} delay={delay} />
      <Dot frames={f.map((x) => x[2])} r={5.5} color={C.skin} dur={dur} delay={delay} />
    </g>
  );
}
/** Leg = [hip, knee, ankle] in jeans, with a sneaker pointing out to its side. */
function Leg({ f, side }: { f: P[]; side: -1 | 1 }) {
  const a = f[2];
  return (
    <g>
      <Seg frames={[f]} w={15} color={C.jeans} />
      <ellipse cx={a[0] + side * 4} cy={a[1] + 4} rx={9.5} ry={5.5} fill={C.shoe} />
      <path d={`M${a[0] + side * 4 - 9} ${a[1] + 6.5}h19`} stroke={C.sole} strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}
/** Top from the shoulders down. */
function Torso({ x = 100, y, h = 44, w = 46, color = C.top, belt }: { x?: number; y: number; h?: number; w?: number; color?: string; belt?: string }) {
  const l = x - w / 2, r = x + w / 2;
  return (
    <g>
      <rect x={x - 5.5} y={y - 12} width={11} height={16} rx={4} fill={C.skinD} />
      <path d={`M${l} ${y + 10}Q${l} ${y} ${l + 12} ${y}H${r - 12}Q${r} ${y} ${r} ${y + 10}L${r - 3} ${y + h}H${l + 3}Z`} fill={color} />
      <path d={`M${x - 8} ${y}Q${x} ${y + 7} ${x + 8} ${y}`} fill={C.skinD} />
      {belt && <rect x={l + 3} y={y + h * 0.62} width={w - 6} height={5} rx={2} fill={belt} />}
    </g>
  );
}

/** The head is drawn around its own centre so poses can place and tilt it. */
function Head({ x, y, eyes, mouth, glance = 0, tilt = 0, towel, headband, phones }: {
  x: number; y: number; eyes: Eyes; mouth: Mouth; glance?: number; tilt?: number; towel?: boolean; headband?: boolean; phones?: boolean;
}) {
  const puff = (cx: number) => (
    <g>
      <circle cx={cx} cy={-19} r={15} fill={C.hair} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const a = (i / 7) * Math.PI * 2;
        return <circle key={i} cx={cx + Math.cos(a) * 13} cy={-19 + Math.sin(a) * 13} r={4.5} fill={C.hair} />;
      })}
      <circle cx={cx - 4} cy={-24} r={4} fill={C.hairL} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      {towel ? (
        <path d="M-25 -2C-30 -30 -12 -42 4 -40C22 -38 32 -24 25 -2C18 -12 8 -16 0 -16S-18 -12 -25 -2Z" fill="#F4F3EE" />
      ) : (<>{puff(-24)}{puff(24)}</>)}
      <circle cx={-21} cy={3} r={4.5} fill={C.skin} /><circle cx={21} cy={3} r={4.5} fill={C.skin} />
      <ellipse cx={0} cy={0} rx={21} ry={23} fill={C.skin} />
      {towel
        ? <path d="M-21 -6C-18 -20 -8 -24 0 -24S18 -20 21 -6C12 -12 6 -13 0 -13S-12 -12 -21 -6Z" fill="#E6E5DF" />
        : <path d="M-21 -3C-20 -20 -10 -25 0 -25S20 -20 21 -3C15 -11 8 -14 0 -14S-15 -11 -21 -3Z" fill={C.hair} />}
      {headband && <path d="M-20 -8C-10 -15 10 -15 20 -8" stroke="#C6F432" strokeWidth={4.5} fill="none" strokeLinecap="round" />}
      {!towel && <><circle cx={-22} cy={10} r={3.6} fill="none" stroke={C.gold} strokeWidth={1.6} /><circle cx={22} cy={10} r={3.6} fill="none" stroke={C.gold} strokeWidth={1.6} /></>}
      {phones && (
        <g>
          <path d="M-22 2C-22 -30 22 -30 22 2" stroke={C.dark} strokeWidth={3.5} fill="none" />
          <rect x={-27} y={-4} width={9} height={14} rx={4} fill="#7AA7F5" /><rect x={18} y={-4} width={9} height={14} rx={4} fill="#7AA7F5" />
        </g>
      )}
      {/* eyes */}
      {eyes === 'closed' ? (
        <g stroke={C.ink} strokeWidth={2.2} strokeLinecap="round" fill="none"><path d="M-12 2q4 3.5 8 0" /><path d="M4 2q4 3.5 8 0" /></g>
      ) : eyes === 'happy' ? (
        <g stroke={C.ink} strokeWidth={2.4} strokeLinecap="round" fill="none"><path d="M-12 3q4-5.5 8 0" /><path d="M4 3q4-5.5 8 0" /></g>
      ) : (
        <motion.g animate={{ x: eyes === 'down' ? 0 : glance, y: eyes === 'down' ? 2.5 : 0 }} transition={{ duration: 0.3 }}>
          <ellipse cx={-8} cy={1} rx={3.3} ry={eyes === 'down' ? 2.6 : 4.1} fill={C.ink} />
          <ellipse cx={8} cy={1} rx={3.3} ry={eyes === 'down' ? 2.6 : 4.1} fill={C.ink} />
          {eyes === 'open' && <><circle cx={-6.8} cy={-0.6} r={1.2} fill="#fff" /><circle cx={9.2} cy={-0.6} r={1.2} fill="#fff" /></>}
          <path d="M-11.5 -2.5l-2.5-2M11.5 -2.5l2.5-2" stroke={C.ink} strokeWidth={1.4} strokeLinecap="round" />
        </motion.g>
      )}
      <g stroke={C.ink} strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.85}>
        <path d={eyes === 'happy' ? 'M-13 -7q5-3.5 9 0' : 'M-12 -6q4-2 8 0'} /><path d={eyes === 'happy' ? 'M4 -7q5-3.5 9 0' : 'M4 -6q4-2 8 0'} />
      </g>
      <path d="M-2 8q2 2 4 0" stroke={C.skinD} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <ellipse cx={-13} cy={9} rx={4.5} ry={2.6} fill={C.blush} opacity={0.4} /><ellipse cx={13} cy={9} rx={4.5} ry={2.6} fill={C.blush} opacity={0.4} />
      {mouth === 'grin' && <path d="M-6 13q6 8 12 0z" fill={C.lip} />}
      {mouth === 'smile' && <path d="M-4.5 14q4.5 4 9 0" stroke={C.lip} strokeWidth={2} fill="none" strokeLinecap="round" />}
      {mouth === 'flat' && <path d="M-3 15h6" stroke={C.lip} strokeWidth={2} strokeLinecap="round" />}
      {mouth === 'o' && <ellipse cx={0} cy={15} rx={2.3} ry={2.8} fill={C.lip} />}
      {(mouth === 'talk' || mouth === 'chew') && (
        <motion.ellipse cx={0} cy={15} rx={mouth === 'chew' ? 3.6 : 3.2} fill={C.lip} initial={{ ry: 1 }}
          animate={{ ry: mouth === 'chew' ? [1, 2.4, 1] : [1, 3.2, 1.4, 2.8, 1] }} transition={{ duration: mouth === 'chew' ? 0.5 : 0.9, repeat: Infinity }} />
      )}
    </g>
  );
}

const Shadow = ({ y = 194, w = 46 }: { y?: number; w?: number }) => <ellipse cx={100} cy={y} rx={w} ry={4} fill="#000" opacity={0.18} />;
/** Desk with thin legs, so her shins and sneakers show underneath. */
const Desk = ({ y = 126 }: { y?: number }) => (
  <g>
    <rect x={18} y={y} width={164} height={7} rx={3} fill={C.desk} />
    <rect x={28} y={y + 7} width={5} height={194 - y - 7} fill={C.desk} /><rect x={167} y={y + 7} width={5} height={194 - y - 7} fill={C.desk} />
  </g>
);
/** Chair back, drawn behind her so seated poses read as sitting. */
const Chair = ({ y }: { y: number }) => (
  <g>
    <rect x={62} y={y - 4} width={76} height={50} rx={14} fill="#474B52" />
    <rect x={58} y={y + 40} width={84} height={8} rx={4} fill="#53575E" />
  </g>
);
/** Seated at the desk: shins and shoes under it. */
const SeatedLegs = ({ y = 133 }: { y?: number }) => (
  <g>
    <Leg f={[[89, y], [89, y + 6], [88, 184]]} side={-1} />
    <Leg f={[[111, y], [111, y + 6], [112, 184]]} side={1} />
  </g>
);
const Steam = ({ x, y }: { x: number; y: number }) => (
  <>{[0, 1].map((i) => (
    <motion.path key={i} d={`M${x + i * 6} ${y}c-3-4 3-6 0-10`} stroke="#B8B9B4" strokeWidth={1.6} fill="none" strokeLinecap="round"
      animate={{ opacity: [0, 0.8, 0], y: [0, -6] }} transition={loop(2.4, i * 1.1)} />
  ))}</>
);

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
  const pose = happy ? 'happy' : mood === 'wave' && act === 'laptop' ? 'wave' : act;
  const eyes: Eyes = blink ? 'closed' : 'open';
  const scene = <Scene pose={pose} eyes={eyes} blink={blink} glance={glance} accent={accent} />;

  return (
    <div className={`hg ${big ? 'big' : ''}`}>
      <div className="hg-stage">
        <svg viewBox="0 0 200 200" width={big ? undefined : 150} height={big ? undefined : 150} aria-hidden="true">
          <motion.circle cx={100} cy={104} r={84} fill={accent} animate={{ opacity: act === 'sleep' ? 0.05 : [0.09, 0.16, 0.09] }} transition={loop(4)} />
          <AnimatePresence mode="wait">
            <motion.g key={pose} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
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
      {line && (
        <AnimatePresence mode="wait">
          <motion.div key={line} className="hg-bubble" initial={{ opacity: 0, x: -8, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 8 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }}>
            <span className="hg-name">Home Girl</span>
            {line}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

export type Pose = Activity | 'happy' | 'wave';

/** Every pose uses the same body: head, top, arms, jeans and sneakers. */
export function Scene({ pose, eyes, blink, glance, accent }: { pose: Pose; eyes: Eyes; blink: boolean; glance: number; accent: string }) {
  // standing body: head centre y 48, shoulders y 80, hips y 124
  const standLegs = (
    <>
      <Leg f={[[91, 122], [89, 154], [88, 184]]} side={-1} />
      <Leg f={[[109, 122], [111, 154], [112, 184]]} side={1} />
    </>
  );

  switch (pose) {
    case 'happy':
      return (
        <g>
          <Shadow />
          <motion.g animate={{ y: [0, -14, 0, -6, 0] }} transition={{ duration: 0.9 }}>
            {standLegs}
            <Torso y={80} />
            <Arm f={[[[78, 86], [66, 66], [60, 44]]]} /><Arm f={[[[122, 86], [134, 66], [140, 44]]]} />
            <Head x={100} y={48} eyes="happy" mouth="grin" />
          </motion.g>
        </g>
      );

    case 'wave':
      return (
        <g>
          <Shadow />
          {standLegs}
          <Torso y={80} />
          <Arm f={[[[78, 86], [72, 106], [76, 126]]]} />
          <Arm f={[[[122, 86], [138, 76], [142, 52]], [[122, 86], [140, 78], [152, 58]], [[122, 86], [138, 76], [142, 52]]]} dur={1.1} />
          <Head x={100} y={48} eyes={eyes} mouth="grin" glance={glance} />
        </g>
      );

    case 'workout': {
      const down: P[] = [[78, 86], [74, 108], [76, 128]];
      const up: P[] = [[78, 86], [74, 108], [84, 92]];
      const downR: P[] = [[122, 86], [126, 108], [124, 128]];
      const upR: P[] = [[122, 86], [126, 108], [116, 92]];
      const bell = (h: P): P[] => [[h[0] - 10, h[1]], [h[0] + 10, h[1]]];
      return (
        <g>
          <Shadow />
          <motion.g animate={{ y: [0, 3, 0] }} transition={loop(1.2)}>
            <Leg f={[[91, 122], [86, 154], [84, 184]]} side={-1} />
            <Leg f={[[109, 122], [114, 154], [116, 184]]} side={1} />
            <Torso y={80} color="#6FD3C7" />
            <Arm f={[down, up, down]} sleeve="#6FD3C7" dur={1.2} />
            <Arm f={[upR, downR, upR]} sleeve="#6FD3C7" dur={1.2} />
            <Seg frames={[bell(down[2]), bell(up[2]), bell(down[2])]} w={4} color={C.dark} dur={1.2} />
            <Seg frames={[bell(upR[2]), bell(downR[2]), bell(upR[2])]} w={4} color={C.dark} dur={1.2} />
            <Head x={100} y={48} eyes={eyes} mouth="o" glance={glance} headband />
          </motion.g>
          <motion.path d="M126 40q3 5 0 7q-3-2 0-7z" fill="#9DD9F5" animate={{ y: [0, 14], opacity: [1, 0] }} transition={loop(1.4)} />
        </g>
      );
    }

    case 'shower':
      return (
        <g>
          <Shadow />
          <Leg f={[[92, 140], [91, 160], [90, 184]]} side={-1} />
          <Leg f={[[108, 140], [109, 160], [110, 184]]} side={1} />
          <Torso y={80} h={66} w={50} color="#F4F3EE" belt="#9DD9F5" />
          <Arm f={[[[77, 86], [68, 66], [82, 34]], [[77, 86], [66, 64], [78, 30]], [[77, 86], [68, 66], [82, 34]]]} sleeve="#F4F3EE" dur={0.6} />
          <Arm f={[[[123, 86], [132, 66], [118, 34]], [[123, 86], [134, 64], [122, 30]], [[123, 86], [132, 66], [118, 34]]]} sleeve="#F4F3EE" dur={0.6} delay={0.3} />
          <Head x={100} y={48} eyes={blink ? 'closed' : 'happy'} mouth="smile" towel />
          {[0, 1, 2, 3].map((i) => (
            <motion.circle key={i} cx={40 + i * 40} cy={170} r={4 + (i % 2) * 3} fill="none" stroke="#9DD9F5" strokeWidth={1.5}
              animate={{ y: [0, -120], opacity: [0, 0.9, 0] }} transition={loop(3, i * 0.7)} />
          ))}
        </g>
      );

    case 'eat': {
      const rest: P[] = [[122, 92], [136, 110], [114, 118]];
      const lift: P[] = [[122, 92], [138, 102], [116, 92]];
      const spoon = (h: P): P[] => [h, [h[0] - 7, h[1] - 9]];
      return (
        <g>
          <Chair y={84} />
          <Torso y={90} />
          <Head x={100} y={58} eyes={eyes} mouth="chew" glance={glance} />
          <SeatedLegs />
          <Desk />
          <path d="M80 112h40a20 13 0 0 1-40 0z" fill="#F5A97F" />
          <ellipse cx={100} cy={112} rx={20} ry={3.5} fill={C.gold} />
          <Steam x={95} y={104} />
          <Arm f={[[[78, 92], [66, 110], [80, 120]]]} />
          <Seg frames={[spoon(rest[2]), spoon(lift[2]), spoon(rest[2])]} w={3} color="#D9D9D3" dur={1.8} />
          <Arm f={[rest, lift, rest]} dur={1.8} />
        </g>
      );
    }

    case 'write':
      return (
        <g>
          <Chair y={86} />
          <Torso y={92} />
          <Head x={100} y={60} eyes={blink ? 'closed' : 'down'} mouth="smile" tilt={-6} />
          <SeatedLegs />
          <Desk />
          <path d="M74 126l8-12h48l-8 12z" fill="#F4F3EE" />
          <path d="M84 119h40M80 123h40" stroke="#9D8CF2" strokeWidth={1} opacity={0.7} />
          <Arm f={[[[78, 98], [66, 114], [84, 122]]]} />
          <Arm f={[[[122, 98], [134, 114], [104, 120]], [[122, 98], [136, 114], [116, 118]], [[122, 98], [134, 114], [108, 121]], [[122, 98], [134, 114], [104, 120]]]} dur={2.4} />
        </g>
      );

    case 'read':
      return (
        <g>
          <Shadow y={180} w={56} />
          <ellipse cx={100} cy={174} rx={52} ry={9} fill={accent} opacity={0.35} />
          <Leg f={[[90, 152], [66, 164], [102, 172]]} side={1} />
          <Leg f={[[110, 152], [134, 164], [98, 172]]} side={-1} />
          <Torso y={110} />
          <Head x={100} y={78} eyes={blink ? 'closed' : 'down'} mouth="smile" />
          <path d="M76 126l24 4 24-4v18l-24 4-24-4z" fill={C.gold} />
          <path d="M100 130v18" stroke="#B89A3E" strokeWidth={1.5} />
          <motion.path d="M100 130l22-4v16l-22 4z" fill="#F7E7A6" style={{ originX: 0, originY: 0.5 }}
            animate={{ scaleX: [1, 1, -1, -1], opacity: [1, 1, 0.8, 0] }} transition={loop(5)} />
          <Arm f={[[[78, 116], [68, 132], [78, 138]]]} /><Arm f={[[[122, 116], [132, 132], [122, 138]]]} />
        </g>
      );

    case 'call':
      return (
        <g>
          <Shadow />
          {standLegs}
          <Torso y={80} />
          <Arm f={[[[122, 86], [136, 102], [146, 92]], [[122, 86], [138, 100], [150, 82]], [[122, 86], [136, 102], [146, 92]]]} dur={1.6} />
          <Head x={100} y={48} eyes={eyes} mouth="talk" glance={glance} tilt={-4} />
          <Arm f={[[[78, 86], [62, 84], [72, 58]]]} />
          <rect x={66} y={40} width={9} height={20} rx={2.5} fill={C.dark} transform="rotate(-8 70 50)" />
          {[0, 1, 2].map((i) => (
            <motion.circle key={i} cx={150 + i * 9} cy={34} r={3} fill={accent} animate={{ opacity: [0.2, 1, 0.2] }} transition={loop(1, i * 0.2)} />
          ))}
        </g>
      );

    case 'relax':
      return (
        <g>
          <ellipse cx={100} cy={160} rx={62} ry={30} fill={accent} opacity={0.28} />
          <Shadow y={190} w={60} />
          <Leg f={[[92, 156], [80, 138], [80, 176]]} side={-1} />
          <Leg f={[[108, 156], [120, 138], [120, 176]]} side={1} />
          <Torso y={112} />
          <motion.g animate={{ x: [-1.5, 1.5, -1.5], y: [0, 1.5, 0] }} transition={loop(1.6)}>
            <Head x={100} y={80} eyes={blink ? 'closed' : 'happy'} mouth="smile" phones />
          </motion.g>
          <Arm f={[[[78, 118], [70, 134], [80, 140]]]} /><Arm f={[[[122, 118], [130, 134], [120, 140]]]} />
          {['♪', '♫'].map((n, i) => (
            <motion.text key={n} x={146 + i * 14} y={70} fill={accent} fontSize={16} animate={{ y: [0, -24], opacity: [0, 1, 0] }} transition={loop(2.6, i * 1.3)}>{n}</motion.text>
          ))}
        </g>
      );

    case 'sleep':
      // seen from above: tucked into bed, face up on the pillow
      return (
        <g>
          <rect x={46} y={30} width={108} height={164} rx={14} fill={C.desk} />
          <rect x={52} y={36} width={96} height={152} rx={10} fill="#3A3D42" />
          <ellipse cx={100} cy={64} rx={40} ry={18} fill="#F4F3EE" />
          <Head x={100} y={72} eyes="closed" mouth="o" />
          <motion.g animate={{ y: [0, -1.5, 0] }} transition={loop(4)}>
            <path d="M54 104Q100 92 146 104V180Q146 186 140 186H60Q54 186 54 180Z" fill="#9D8CF2" />
            <path d="M54 104Q100 92 146 104V114Q100 102 54 114Z" fill="#B9ACF7" />
            <Dot frames={[[78, 118]]} r={5.5} color={C.skin} /><Dot frames={[[122, 118]]} r={5.5} color={C.skin} />
          </motion.g>
        </g>
      );

    case 'laptop':
    default:
      return (
        <g>
          <Chair y={84} />
          <motion.g animate={{ y: [0, -1.5, 0] }} transition={loop(2.2)}>
            <Torso y={90} />
            <Head x={100} y={58} eyes={eyes} mouth="smile" glance={glance} />
          </motion.g>
          <SeatedLegs />
          <Desk />
          <path d="M70 126l6-32h48l6 32z" fill={C.dark} />
          <motion.circle cx={100} cy={110} r={4} fill={accent} animate={{ opacity: [0.5, 1, 0.5] }} transition={loop(2)} />
          <Arm f={[[[78, 96], [62, 112], [72, 122]], [[78, 96], [62, 112], [72, 120]], [[78, 96], [62, 112], [72, 122]]]} dur={0.5} />
          <Arm f={[[[122, 96], [138, 112], [128, 120]], [[122, 96], [138, 112], [128, 122]], [[122, 96], [138, 112], [128, 120]]]} dur={0.5} />
          <g transform="translate(146 108)">
            <rect width={15} height={18} rx={3} fill="#F4F3EE" />
            <path d="M15 5h4a4 4 0 0 1 0 8h-4" stroke="#F4F3EE" strokeWidth={2.5} fill="none" />
          </g>
          <Steam x={151} y={104} />
        </g>
      );
  }
}
