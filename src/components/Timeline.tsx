import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { useRef } from 'react';
import type { Block } from '../core/blocks';
import { end } from '../core/blocks';
import { areaById } from '../core/areas';
import { fmtDur, toHHMM } from '../core/time';
import { buzz } from '../core/feel';
import { AreaIcon } from './icons';
import type { EventItem } from '../core/items';

interface Props {
  events?: EventItem[];
  blocks: Block[];
  now: number;
  isToday: boolean;
  onDone: (b: Block) => void;
  onPush: (b: Block) => void;
  onOpen: (b: Block) => void;
}

export function Timeline({ events = [], blocks, now, isToday, onDone, onPush, onOpen }: Props) {
  const items: ({ t: 'b'; b: Block } | { t: 'e'; e: EventItem })[] = [
    ...blocks.map((b) => ({ t: 'b' as const, b })), ...events.map((e) => ({ t: 'e' as const, e })),
  ].sort((x, y) => (x.t === 'b' ? x.b.start : x.e.start) - (y.t === 'b' ? y.b.start : y.e.start));
  return (
    <motion.ul className="tl" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.04 } } }}>
      {items.map((it) => it.t === 'e' ? (
        <motion.li key={it.e.id} layout variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }} className="tl-item ev" style={{ ['--area' as string]: '#E58BE0' }}>
          <div className="tl-card event">
            <span className="tl-time">{toHHMM(it.e.start)}<small>{toHHMM(it.e.end)}</small></span>
            <span className="tl-icon"><AreaIcon id="network" size={18} color="#E58BE0" /></span>
            <span className="tl-main"><span className="tl-title">{it.e.title}</span>
              <span className="tl-sub">Event · {it.e.format === 'online' ? 'Online' : it.e.location ?? 'In person'} · fixed time</span></span>
            {it.e.url && <a className="ev-link" href={it.e.url} target="_blank" rel="noopener noreferrer">Join</a>}
          </div>
        </motion.li>
      ) : (
        <Row key={it.b.id} b={it.b} active={isToday && it.b.status === 'planned' && it.b.start <= now && now < end(it.b)}
          past={isToday && end(it.b) <= now} onDone={onDone} onPush={onPush} onOpen={onOpen} />
      ))}
    </motion.ul>
  );
}

const T = 80;
function Row({ b, active, past, onDone, onPush, onOpen }: { b: Block; active: boolean; past: boolean } & Omit<Props, 'blocks' | 'now' | 'isToday'>) {
  const x = useMotionValue(0);
  const crossed = useRef<0 | 1 | -1>(0);
  const area = areaById(b.areaId);
  const doneO = useTransform(x, [10, T], [0, 1]);
  const doneS = useTransform(x, [10, T, T + 40], [0.5, 1, 1.25]);
  const pushO = useTransform(x, [-T, -10], [1, 0]);
  const pushS = useTransform(x, [-T - 40, -T, -10], [1.25, 1, 0.5]);
  const tilt = useTransform(x, [-140, 0, 140], [-2.5, 0, 2.5]);
  const moved = b.start !== b.plannedStart;

  const onDrag = (_: unknown, info: PanInfo) => {
    const z = info.offset.x > T ? 1 : info.offset.x < -T ? -1 : 0;
    if (z !== crossed.current) { if (z !== 0) buzz(8); crossed.current = z; }
  };
  const onDragEnd = (_: unknown, info: PanInfo) => {
    crossed.current = 0;
    if (info.offset.x > T && b.status !== 'done') onDone(b);
    else if (info.offset.x < -T) onPush(b);
  };

  return (
    <motion.li layout variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }} className="tl-item" style={{ ['--area' as string]: area.color }}>
      <div className="tl-under">
        <motion.span className="tl-ic done" style={{ opacity: doneO, scale: doneS }}>✓ Done</motion.span>
        <motion.span className="tl-ic push" style={{ opacity: pushO, scale: pushS }}>Push ⟶</motion.span>
      </div>
      <motion.button
        className={`tl-card ${active ? 'active' : ''} ${b.status} ${past && b.status === 'planned' ? 'overdue' : ''}`}
        style={{ x, rotate: tilt }}
        drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.6} dragSnapToOrigin
        onDrag={onDrag} onDragEnd={onDragEnd} onClick={() => onOpen(b)}
        whileTap={{ scale: 0.97 }} whileHover={{ y: -2 }}
        aria-label={`${b.title}, ${toHHMM(b.start)}, ${b.status}`}
      >
        <span className="tl-time">{toHHMM(b.start)}<small>{toHHMM(end(b))}</small></span>
        <span className="tl-icon"><AreaIcon id={b.areaId} size={18} color={b.status === 'done' ? '#111214' : area.color} /></span>
        <span className="tl-main">
          <span className="tl-title">{b.title}</span>
          <span className="tl-sub">
            {area.name} · {fmtDur(b.duration)}
            {moved && <em> · moved from {toHHMM(b.plannedStart)}</em>}
            {b.status === 'skipped' && <em> · {b.skipReason}</em>}
          </span>
        </span>
        <span className="tl-state">
          {b.status === 'done' ? <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }} className="chk">✓</motion.span>
            : b.status === 'skipped' ? <span className="skp">skipped</span>
            : active ? <span className="live"><motion.i animate={{ scale: [1, 1.6, 1], opacity: [1, 0.4, 1] }} transition={{ duration: 1.4, repeat: Infinity }} />now</span> : null}
        </span>
      </motion.button>
    </motion.li>
  );
}
