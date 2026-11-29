import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import type { Block } from '../core/blocks';
import { end, objectivesDone } from '../core/blocks';
import type { EventItem } from '../core/items';
import { areaById } from '../core/areas';
import { addDays, fmtDur, prettyDate, toHHMM, todayStr } from '../core/time';
import { HomeGirl, type Activity, type Mood } from './HomeGirl';
import { NowCard } from './NowCard';
import { Timeline } from './Timeline';
import { AreaIcon } from './icons';
import { buzz, sound } from '../core/feel';

interface Props {
  date: string; setDate: (d: string) => void; isToday: boolean; now: number;
  blocks: Block[]; events: EventItem[]; cur?: Block; nxt?: Block;
  mood: Mood; line: string; accent: string; activity: Activity;
  stats: { done: number; planned: number; pct: number };
  onOpen: (b: Block) => void; onDone: (b: Block) => void; onPush: (b: Block) => void; onLock: (b: Block) => void; onAdd: () => void;
}

const greet = (m: number) => (m < 12 * 60 ? 'Good morning' : m < 17 * 60 ? 'Good afternoon' : 'Good evening');

export function Today(p: Props) {
  const [full, setFull] = useState(false);
  const next3 = (p.isToday ? p.blocks.filter((b) => b.status === 'planned' && b.id !== p.cur?.id && b.id !== (p.cur ? undefined : p.nxt?.id) && end(b) > p.now) : p.blocks).slice(0, 3);
  const remaining = p.blocks.filter((b) => b.status === 'planned' && b.areaId !== 'rest').length;

  return (
    <div className="today">
      <header className="t-head">
        <div className="t-date">{p.isToday ? prettyDate(p.date) : `Planning · ${prettyDate(p.date)}`}</div>
        <h1>{p.isToday ? `${greet(p.now)}, Zach` : prettyDate(p.date).split(' ')[0]}</h1>
      </header>

      <HomeGirl mood={p.mood} line={p.line} accent={p.accent} activity={p.activity} />

      {p.isToday && (p.cur || p.nxt) && <NowCard cur={p.cur} next={p.nxt} onDone={p.onDone} onOpen={p.onOpen} onLock={p.onLock} />}

      <section className="t-sec">
        <div className="t-sec-h">
          <h2>{p.isToday ? 'Up next' : 'Plan'}</h2>
          {p.isToday && <span className="t-sum">{fmtDur(p.stats.done)} done · {remaining} to go</span>}
        </div>
        {next3.length === 0 && <div className="empty">Nothing else planned. Add something, or enjoy the rest of your day.</div>}
        <ul className="rows">
          {next3.map((b) => <Row key={b.id} b={b} onOpen={p.onOpen} onDone={p.onDone} />)}
        </ul>
        <button className="add-row" onClick={p.onAdd}><span>+</span> Add an activity</button>
      </section>

      <section className="t-sec">
        <button className="t-toggle" onClick={() => { setFull(!full); sound.pop(); }} aria-expanded={full}>
          <span>Your full day</span><motion.span animate={{ rotate: full ? 180 : 0 }}>⌄</motion.span>
        </button>
        <AnimatePresence initial={false}>
          {full && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
              <div className="daynav small">
                <button className="icon sm" onClick={() => p.setDate(addDays(p.date, -1))} aria-label="Previous day">‹</button>
                <button className={`linkbtn ${p.isToday ? 'on' : ''}`} onClick={() => p.setDate(todayStr())}>{p.isToday ? 'Today' : 'Back to today'}</button>
                <button className="icon sm" onClick={() => p.setDate(addDays(p.date, 1))} aria-label="Next day">›</button>
              </div>
              <p className="fine">Tip: swipe right to finish, left to move.</p>
              <Timeline events={p.events} blocks={p.blocks} now={p.now} isToday={p.isToday} onDone={p.onDone} onPush={p.onPush} onOpen={p.onOpen} />
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

function Row({ b, onOpen, onDone }: { b: Block; onOpen: (b: Block) => void; onDone: (b: Block) => void }) {
  const a = areaById(b.areaId);
  const n = b.objectives?.length ?? 0;
  return (
    <motion.li layout className="row" style={{ ['--area' as string]: a.color }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <button className="row-main" onClick={() => onOpen(b)}>
        <span className="row-time">{toHHMM(b.start)}</span>
        <span className="row-ic"><AreaIcon id={b.areaId} size={16} color={a.color} /></span>
        <span className="row-txt"><span className="row-title">{b.title}</span>
          <span className="row-sub">{fmtDur(b.duration)}{b.goal ? ` · ${b.goal}` : ''}{n ? ` · ${objectivesDone(b)}/${n} objectives` : ''}</span></span>
      </button>
      <motion.button className="row-check" whileTap={{ scale: 0.85 }} aria-label={`Mark ${b.title} done`} onClick={() => { buzz([10, 40, 18]); onDone(b); }}>✓</motion.button>
    </motion.li>
  );
}
