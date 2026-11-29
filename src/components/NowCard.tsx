import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { Block } from '../core/blocks';
import { end, objectivesDone } from '../core/blocks';
import { areaById } from '../core/areas';
import { fmtDur, toHHMM } from '../core/time';
import { AreaIcon } from './icons';

interface Props { cur?: Block; next?: Block; onDone: (b: Block) => void; onOpen: (b: Block) => void; onLock: (b: Block) => void; }

const secsNow = () => { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); };
const clock = (s: number) => { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`; };

export function NowCard({ cur, next, onDone, onOpen, onLock }: Props) {
  const [t, setT] = useState(secsNow());
  useEffect(() => { const i = setInterval(() => setT(secsNow()), 1000); return () => clearInterval(i); }, []);
  const b = cur ?? next;
  if (!b) return null;
  const area = areaById(b.areaId);
  const isNow = !!cur;
  const rest = b.areaId === 'rest';
  const left = Math.max(0, isNow ? end(b) * 60 - t : b.start * 60 - t);
  const pct = isNow ? Math.min(1, Math.max(0, (t - b.start * 60) / (b.duration * 60))) : 0;
  const n = b.objectives?.length ?? 0;

  return (
    <AnimatePresence mode="wait">
      <motion.div key={b.id + (isNow ? 'n' : 'x')} className={`now2 ${isNow ? 'is-now' : 'is-next'} ${rest ? 'rest' : ''}`} style={{ ['--area' as string]: area.color }}
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}>
        <button className="now2-tap" onClick={() => onOpen(b)} aria-label={`Open ${b.title}`}>
          <div className="now2-tag"><AreaIcon id={b.areaId} size={14} color={area.color} /><span>{isNow ? 'Now' : 'Up next'}</span><span className="dot">·</span><span>{toHHMM(b.start)} – {toHHMM(end(b))}</span></div>
          <div className="now2-title">{b.title}</div>
          {b.goal && <div className="now2-goal">{b.goal}</div>}
          <div className="now2-row">
            <span className="now2-clock">{clock(left)}</span>
            <span className="now2-sub">{isNow ? `left of ${fmtDur(b.duration)}` : 'until it starts'}{n ? ` · ${objectivesDone(b)}/${n} done` : ''}</span>
          </div>
          {isNow && <div className="now2-track"><motion.i animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.9, ease: 'linear' }} /></div>}
        </button>
        <div className="now2-actions">
          {!rest && <motion.button whileTap={{ scale: 0.96 }} className="btn primary" onClick={() => onLock(b)}>{isNow ? 'Focus' : 'Start early'}</motion.button>}
          <motion.button whileTap={{ scale: 0.96 }} className="btn quiet" onClick={() => onDone(b)}>Done</motion.button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
