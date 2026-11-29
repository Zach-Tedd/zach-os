import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { Block } from '../core/blocks';
import { end } from '../core/blocks';
import { areaById } from '../core/areas';
import { fmtDur, toHHMM } from '../core/time';
import { AreaIcon } from './icons';

interface Props { cur?: Block; next?: Block; onDone: (b: Block) => void; onOpen: (b: Block) => void; onLock: (b: Block) => void; }

const secsNow = () => { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); };
const mmss = (s: number) => { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`; };

export function NowCard({ cur, next, onDone, onOpen, onLock }: Props) {
  const [t, setT] = useState(secsNow());
  useEffect(() => { const i = setInterval(() => setT(secsNow()), 1000); return () => clearInterval(i); }, []);
  const b = cur ?? next;
  if (!b) return null;
  const area = areaById(b.areaId);
  const isNow = !!cur;
  const left = Math.max(0, isNow ? end(b) * 60 - t : b.start * 60 - t);
  const pct = isNow ? Math.min(1, Math.max(0, (t - b.start * 60) / (b.duration * 60))) : 0;
  const R = 32;
  const circ = 2 * Math.PI * R;

  return (
    <AnimatePresence mode="wait">
      <motion.div key={b.id + (isNow ? 'n' : 'x')} className={`now ${isNow ? 'live' : 'next'}`} style={{ ['--area' as string]: area.color }}
        initial={{ opacity: 0, y: 24, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
        {isNow && <motion.div className="now-pulse" animate={{ opacity: [0.35, 0.8, 0.35] }} transition={{ duration: 2.4, repeat: Infinity }} />}
        <motion.div className="now-shine" animate={{ x: ['-120%', '220%'] }} transition={{ duration: 3, repeat: Infinity, repeatDelay: 2, ease: 'easeInOut' }} />
        <div className="now-top">
          <span className="now-tag"><AreaIcon id={b.areaId} size={14} /> {isNow ? 'NOW' : 'UP NEXT'} · {area.name}</span>
          <span className="now-time">{toHHMM(b.start)}–{toHHMM(end(b))}</span>
        </div>
        <div className="now-body">
          <div className="now-text">
            <div className="now-title">{b.title}</div>
            <div className="now-clock">{mmss(left)}</div>
            <div className="now-sub">{isNow ? `left of ${fmtDur(b.duration)}` : 'until it starts'}</div>
          </div>
          <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
            <circle cx="42" cy="42" r={R} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="8" />
            <motion.circle cx="42" cy="42" r={R} fill="none" stroke={area.color} strokeWidth="8" strokeLinecap="round"
              strokeDasharray={circ} animate={{ strokeDashoffset: circ * (1 - pct) }} transform="rotate(-90 42 42)" transition={{ duration: 0.9, ease: 'linear' }} />
            <text x="42" y="47" textAnchor="middle" className="now-pct">{isNow ? `${Math.round(pct * 100)}%` : '→'}</text>
          </svg>
        </div>
        <div className="now-actions">
          <motion.button whileTap={{ scale: 0.94 }} className="btn primary" onClick={() => onLock(b)}>{isNow ? 'Lock in' : 'Start early'}</motion.button>
          <motion.button whileTap={{ scale: 0.94 }} className="btn glass" onClick={() => onDone(b)}>Done</motion.button>
          <motion.button whileTap={{ scale: 0.94 }} className="btn glass" onClick={() => onOpen(b)}>Move</motion.button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
