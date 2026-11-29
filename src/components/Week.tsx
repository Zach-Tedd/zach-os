import { AnimatePresence, motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useRef, useState } from 'react';
import { Fingerprint } from './Fingerprint';
import { copy, download } from '../core/files';
import { db } from '../data/db';
import type { Block } from '../core/blocks';
import type { Session } from '../core/focus';
import { addDays, fmtDur, prettyDate, todayStr } from '../core/time';
import { demoWeek, weekDays, weekMarkdown, weekStats } from '../core/week';
import { AreaIcon } from './icons';
import { Wrapped } from './Wrapped';
import { sound } from '../core/feel';

const short = (d: string) => prettyDate(d).split(' ').slice(1).join(' ');

export function Week() {
  const [anchor, setAnchor] = useState(todayStr());
  const [demo, setDemo] = useState(false);
  const [wrapped, setWrapped] = useState(false);
  const [extras, setExtras] = useState(false);
  const [note, setNote] = useState('');
  const fp = useRef<SVGSVGElement>(null);
  const days = useMemo(() => weekDays(anchor), [anchor]);

  const realBlocks = useLiveQuery(() => db.blocks.where('date').between(days[0], days[6], true, true).toArray().catch(() => [] as Block[]), [days[0]]) ?? [];
  const realSessions = useLiveQuery(() => db.sessions.where('date').between(days[0], days[6], true, true).toArray().catch(() => [] as Session[]), [days[0]]) ?? [];
  const demoData = useMemo(() => (demo ? demoWeek(days) : null), [demo, days]);
  const blocks = demoData ? demoData.blocks : realBlocks;
  const sessions = demoData ? demoData.sessions : realSessions;
  const s = useMemo(() => weekStats(days, blocks, sessions), [days, blocks, sessions]);
  const empty = !demo && s.blocksDone < 3;
  const isThisWeek = days.includes(todayStr());
  const today = todayStr();

  const pct = s.plannedMin ? Math.min(1, s.doneMin / s.plannedMin) : 0;
  const maxDay = Math.max(60, ...s.perDay.map((d) => d.done));
  const areas = s.areas.filter((a) => a.planned > 0 || a.done > 0);
  const maxArea = Math.max(60, ...areas.map((a) => Math.max(a.done, a.planned)));
  const topReason = s.reasons[0];

  return (
    <div className="wk2">
      <div className="wk-nav">
        <button className="icon sm" onClick={() => setAnchor(addDays(days[0], -7))} aria-label="Previous week">‹</button>
        <button className="wk-label" onClick={() => setAnchor(todayStr())} disabled={isThisWeek}>
          {isThisWeek ? 'This week' : `${short(days[0])} – ${short(days[6])}`}
        </button>
        <button className="icon sm" onClick={() => setAnchor(addDays(days[0], 7))} aria-label="Next week">›</button>
      </div>

      {demo && <div className="note-soft">Showing a demo week, nothing saved. <button className="linkbtn on" onClick={() => setDemo(false)}>Back to my data</button></div>}

      <section className="card2 hero">
        <span className="k">Real work done</span>
        <b className="big">{fmtDur(s.doneMin)}</b>
        <span className="k">of {fmtDur(s.plannedMin)} planned</span>
        <div className="track"><motion.i initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} /></div>
        <div className="hero-sub">
          <span><b>{s.blocksDone}</b>/{s.blocksTotal} activities</span>
          <span><b>{s.moved}</b> moved</span>
          <span><b>{fmtDur(s.lostMin)}</b> lost in focus</span>
        </div>
      </section>

      {empty && (
        <div className="note-soft">Not much logged yet. Tick activities off and use Focus, and this fills itself.
          <button className="linkbtn on" onClick={() => setDemo(true)}>See a demo week</button></div>
      )}

      <section className="t-sec">
        <div className="t-sec-h"><h2>Your days</h2>{s.bestDay && s.bestDay.done > 0 && <span className="t-sum">Best: {prettyDate(s.bestDay.date).split(' ')[0]}</span>}</div>
        <div className="days7" role="img" aria-label={s.perDay.map((d) => `${prettyDate(d.date).split(' ')[0]} ${fmtDur(d.done)}`).join(', ')}>
          {s.perDay.map((d, i) => (
            <div key={d.date} className={`d7 ${d.date === today ? 'today' : ''}`} title={`${prettyDate(d.date)}: ${fmtDur(d.done)}`}>
              <div className="d7-bar"><motion.i initial={{ height: 0 }} animate={{ height: `${(d.done / maxDay) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.04 }} /></div>
              <span>{prettyDate(d.date).slice(0, 1)}</span>
            </div>
          ))}
        </div>
      </section>

      {areas.length > 0 && (
        <section className="t-sec">
          <div className="t-sec-h"><h2>Where your time went</h2><span className="t-sum">done / planned</span></div>
          <div className="list">
            {areas.map((a) => (
              <div key={a.id} className="li static" style={{ ['--area' as string]: a.color }}>
                <span className="row-ic"><AreaIcon id={a.id} size={16} color={a.color} /></span>
                <span className="ar2"><span className="ar2-top"><b>{a.name}</b><small>{fmtDur(a.done)} / {fmtDur(a.planned)}</small></span>
                  <span className="ar2-track"><i style={{ width: `${(a.planned / maxArea) * 100}%` }} className="plan" /><motion.i initial={{ width: 0 }} animate={{ width: `${(a.done / maxArea) * 100}%` }} /></span></span>
              </div>
            ))}
          </div>
        </section>
      )}

      {(s.weakest || topReason) && (
        <div className="insight">
          <span className="hg-name">Home Girl noticed</span>
          {s.weakest && <>{s.weakest.name} got {Math.round((s.weakest.done / Math.max(1, s.weakest.planned)) * 100)}% of its plan. Try it in your sharpest hours next week. </>}
          {topReason && <>Most missed because: {topReason.reason.toLowerCase()} ({topReason.count}×).</>}
        </div>
      )}

      <div className="list" style={{ marginTop: 16 }}>
        <button className="li" onClick={() => { setWrapped(true); sound.done(); }}><span><b>Play your week, wrapped</b><small>Story cards you can share</small></span><span className="chev">▶</span></button>
        <button className="li" onClick={() => setExtras(!extras)} aria-expanded={extras}><span><b>Export & fingerprint</b><small>Report file and your week as art</small></span><span className="chev">{extras ? '⌃' : '⌄'}</span></button>
      </div>
      <AnimatePresence initial={false}>
        {extras && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
            <div className="fp"><Fingerprint ref={fp} days={days} blocks={blocks} size={240} /></div>
            <div className="row-btns">
              <button className="btn quiet" onClick={async () => {
                const md = weekMarkdown(s, fmtDur, (d) => prettyDate(d).split(' ')[0]);
                const ok = download(`week-${days[0]}.md`, md, 'text/markdown');
                setNote(ok ? 'Report saved.' : (await copy(md)) ? 'Report copied: paste it anywhere.' : 'Couldn’t export here.'); sound.pop();
              }}>Export report</button>
              <button className="btn quiet" onClick={async () => {
                if (!fp.current) return;
                const svg = new XMLSerializer().serializeToString(fp.current);
                const ok = download(`fingerprint-${days[0]}.svg`, svg, 'image/svg+xml');
                setNote(ok ? 'Fingerprint saved.' : (await copy(svg)) ? 'Image code copied.' : 'Couldn’t save here.'); sound.pop();
              }}>Save fingerprint</button>
            </div>
            {note && <p className="fine" style={{ marginTop: 8 }}>{note}</p>}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{wrapped && <Wrapped s={s} onClose={() => setWrapped(false)} />}</AnimatePresence>
    </div>
  );
}
