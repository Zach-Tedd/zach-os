import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import type { Block } from '../core/blocks';
import { areaById } from '../core/areas';
import { fmtDur, fromHHMM, toHHMM } from '../core/time';

const REASONS = ['Went out', 'Something came up', 'Tired', 'Called to DSAIL / Hub', 'Other'];

interface Props {
  block: Block | null;
  onClose: () => void;
  onDone: (b: Block) => void;
  onPushTo: (b: Block, start: number) => void;
  onTomorrow: (b: Block) => void;
  onShrink: (b: Block) => void;
  onSkip: (b: Block, reason: string) => void;
}

export function Sheet({ block, onClose, ...a }: Props) {
  const [custom, setCustom] = useState('19:00');
  return (
    <AnimatePresence>
      {block && (
        <>
          <motion.div className="scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div className="sheet" role="dialog" aria-label={block.title}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 120) onClose(); }}>
            <div className="grip" />
            <div className="sh-head" style={{ ['--area' as string]: areaById(block.areaId).color }}>
              <span className="sh-bar" />
              <div>
                <div className="sh-meta">{areaById(block.areaId).name} · {toHHMM(block.start)}–{toHHMM(block.start + block.duration)} · {fmtDur(block.duration)}</div>
                <div className="sh-title">{block.title}</div>
                <div className="sh-min">Minimum version: {fmtDur(block.minDuration)}</div>
              </div>
            </div>
            <button className="btn primary big" onClick={() => a.onDone(block)}>Mark done</button>
            <div className="sh-label">Push later</div>
            <div className="chips">
              <button className="chip" onClick={() => a.onPushTo(block, block.start + 30)}>+30 min</button>
              <button className="chip" onClick={() => a.onPushTo(block, block.start + 60)}>+1 h</button>
              <label className="chip time">
                <input type="time" value={custom} step={900} onChange={(e) => setCustom(e.target.value)} aria-label="Push to time" />
              </label>
              <button className="chip go" onClick={() => a.onPushTo(block, fromHHMM(custom))}>Move to {custom}</button>
              <button className="chip" onClick={() => a.onTomorrow(block)}>Tomorrow</button>
            </div>
            <div className="row2">
              <button className="btn ghost" onClick={() => a.onShrink(block)} disabled={block.duration === block.minDuration}>
                Shrink to minimum<small>{fmtDur(block.duration)} → {fmtDur(block.minDuration)}</small>
              </button>
            </div>
            <div className="sh-label">Skip: one tap, pick a reason</div>
            <div className="chips">
              {REASONS.map((r) => <button key={r} className="chip" onClick={() => a.onSkip(block, r)}>{r}</button>)}
            </div>
            <p className="sh-note">Every change is logged for your weekly report.</p>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
