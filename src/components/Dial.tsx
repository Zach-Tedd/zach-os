import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState } from 'react';
import type { Block } from '../core/blocks';
import { snap } from '../core/blocks';
import { areaById } from '../core/areas';
import { fmtDur, toHHMM } from '../core/time';
import { buzz, sound } from '../core/feel';
import { AreaIcon, ICON_PATHS } from './icons';

const SIZE = 340;
const C = SIZE / 2;
const R = 122;
const DAY0 = 4 * 60; // the dial covers 04:00 → 24:00
const SPAN = 20 * 60;
const ang = (m: number) => ((m - DAY0) / SPAN) * Math.PI * 2 - Math.PI / 2;
const pt = (m: number, r: number) => [C + r * Math.cos(ang(m)), C + r * Math.sin(ang(m))] as const;
function arc(s: number, e: number, r: number) {
  const [x1, y1] = pt(s, r);
  const [x2, y2] = pt(e, r);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${e - s > SPAN / 2 ? 1 : 0} 1 ${x2} ${y2}`;
}

interface Props { blocks: Block[]; now: number; isToday: boolean; onOpen: (b: Block) => void; onMove: (b: Block, start: number) => void; }

export function Dial({ blocks, now, isToday, onOpen, onMove }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; start: number; grab: number; moved: boolean } | null>(null);

  const minutesAt = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    let a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) + Math.PI / 2;
    if (a < 0) a += Math.PI * 2;
    return DAY0 + (a / (Math.PI * 2)) * SPAN;
  };
  const down = (b: Block) => (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    setSel(b.id);
    buzz(6);
    setDrag({ id: b.id, start: b.start, grab: minutesAt(e) - b.start, moved: false });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const s = Math.max(DAY0, Math.min(24 * 60 - 15, snap(minutesAt(e) - drag.grab)));
    if (s !== drag.start) { buzz(5); setDrag({ ...drag, start: s, moved: true }); }
  };
  const up = () => {
    if (!drag) return;
    const b = blocks.find((x) => x.id === drag.id);
    if (b && drag.moved && drag.start !== b.start) { sound.whoosh(); onMove(b, drag.start); }
    setDrag(null);
  };

  const selected = blocks.find((b) => b.id === (drag?.id ?? sel));
  const doneMin = blocks.filter((b) => b.status === 'done').reduce((s, b) => s + b.duration, 0);
  const plannedMin = blocks.reduce((s, b) => s + b.duration, 0) || 1;

  return (
    <div className="dial-wrap">
      <svg ref={ref} viewBox={`0 0 ${SIZE} ${SIZE}`} className="dial" onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}
        onClick={(e) => { if (e.target === ref.current) setSel(null); }}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        {/* outer progress ring */}
        <circle cx={C} cy={C} r={R + 44} fill="none" style={{ stroke: 'var(--track)' }} strokeWidth="4" />
        <motion.circle cx={C} cy={C} r={R + 44} fill="none" style={{ stroke: 'var(--base-accent, #C6F432)' }} strokeWidth="4" strokeLinecap="round"
          transform={`rotate(-90 ${C} ${C})`} strokeDasharray={2 * Math.PI * (R + 44)}
          animate={{ strokeDashoffset: 2 * Math.PI * (R + 44) * (1 - Math.min(1, doneMin / plannedMin)) }} transition={{ duration: 1 }} />
        <circle cx={C} cy={C} r={R} fill="none" style={{ stroke: 'var(--card2)' }} strokeWidth="40" />
        {Array.from({ length: 21 }, (_, i) => {
          const h = 4 + i;
          const [x1, y1] = pt(h * 60, R + 22);
          const [x2, y2] = pt(h * 60, R + (h % 3 === 0 ? 30 : 26));
          const [tx, ty] = pt(h * 60, R + 37);
          return h < 24 ? (
            <g key={h}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: 'var(--line2)' }} strokeWidth={h % 3 === 0 ? 2 : 1} />
              {h % 3 === 0 && <text x={tx} y={ty} className="dial-num" textAnchor="middle" dominantBaseline="middle">{String(h).padStart(2, '0')}</text>}
            </g>
          ) : null;
        })}
        {blocks.map((b, i) => {
          const s = drag?.id === b.id ? drag.start : b.start;
          const e = s + b.duration;
          const col = areaById(b.areaId).color;
          const isSel = selected?.id === b.id;
          const dim = selected && !isSel;
          const r = isSel ? R + 8 : R;
          const [ix, iy] = pt(s + b.duration / 2, r);
          return (
            <g key={b.id} style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={down(b)}>
              {isSel && <path d={arc(s + 3, e - 3, r)} stroke={col} strokeWidth="44" fill="none" filter="url(#glow)" opacity="0.6" />}
              <motion.path d={arc(s + 3, e - 3, r)} stroke={col} strokeWidth={isSel ? 40 : 34} strokeLinecap="round" fill="none"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: b.status === 'skipped' ? 0.2 : dim ? 0.3 : b.status === 'done' ? 0.55 : 1 }}
                transition={{ pathLength: { duration: 0.6, delay: i * 0.05, ease: 'easeOut' }, opacity: { duration: 0.25 } }} />
              {b.duration >= 45 && (
                <g transform={`translate(${ix - 9} ${iy - 9})`} pointerEvents="none" opacity={dim ? 0.4 : 1}>
                  <path d={ICON_PATHS[b.areaId] ?? ICON_PATHS.rest} transform="scale(0.75)" fill="none" stroke="#111214" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              )}
              {b.status === 'done' && b.duration >= 45 && (() => { const [dx, dy] = pt(e - 12, r); return <circle cx={dx} cy={dy} r="4" fill="#111214" />; })()}
            </g>
          );
        })}
        {isToday && now >= DAY0 && (() => {
          const [hx, hy] = pt(now, R + 26);
          const [ix, iy] = pt(now, 58);
          return (
            <g pointerEvents="none">
              <line x1={ix} y1={iy} x2={hx} y2={hy} style={{ stroke: 'var(--text)' }} strokeWidth="2" strokeLinecap="round" strokeDasharray="2 5" />
              <motion.circle cx={hx} cy={hy} r="6" style={{ fill: 'var(--text)' }} animate={{ r: [5, 8, 5] }} transition={{ duration: 2, repeat: Infinity }} />
            </g>
          );
        })()}
      </svg>
      <div className="dial-center">
        <AnimatePresence mode="wait">
          {selected ? (
            <motion.div key={selected.id + (drag ? 'd' : '')} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              className="dc-box" style={{ ['--area' as string]: areaById(selected.areaId).color }}>
              <span className="dc-ic"><AreaIcon id={selected.areaId} size={20} color={areaById(selected.areaId).color} /></span>
              <div className="dc-title">{selected.title.replace(/^.*?: /, '')}</div>
              <div className="dc-time">{toHHMM(drag ? drag.start : selected.start)}–{toHHMM((drag ? drag.start : selected.start) + selected.duration)}</div>
              <div className="dc-sub">{drag?.moved ? 'release to move' : fmtDur(selected.duration)}</div>
            </motion.div>
          ) : (
            <motion.div key="now" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="dc-box">
              <div className="dc-big">{isToday ? toHHMM(now) : 'Plan'}</div>
              <div className="dc-sub">tap an arc · drag to move it</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {selected && !drag && (
          <motion.div className="dial-actions" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            <button className="btn primary" onClick={() => onOpen(selected)}>Open {selected.title.split(':')[0]}</button>
            <button className="btn glass" onClick={() => setSel(null)}>Close</button>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="legend">
        {blocks.map((b) => (
          <button key={b.id} className={`lg ${selected?.id === b.id ? 'on' : ''} ${b.status}`} style={{ ['--area' as string]: areaById(b.areaId).color }}
            onClick={() => { setSel(b.id); sound.pop(); }}>
            <i />{toHHMM(b.start)} {b.title.split(':')[0]}
          </button>
        ))}
      </div>
    </div>
  );
}
