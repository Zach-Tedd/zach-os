import { AnimatePresence, motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useRef, useState } from 'react';
import { Fingerprint } from './Fingerprint';
import { copy, download } from '../core/files';
import { db } from '../data/db';
import type { Block } from '../core/blocks';
import type { Session } from '../core/focus';
import { addDays, fmtDur, prettyDate, todayStr } from '../core/time';
import { demoWeek, levelOf, weekDays, weekMarkdown, weekStats } from '../core/week';
import { AREAS } from '../core/areas';
import { AreaIcon } from './icons';
import { Wrapped } from './Wrapped';
import { sound } from '../core/feel';

export function Week() {
  const [anchor, setAnchor] = useState(todayStr());
  const [demo, setDemo] = useState(false);
  const [wrapped, setWrapped] = useState(false);
  const [heatArea, setHeatArea] = useState<string>('all');
  const [note, setNote] = useState('');
  const fp = useRef<SVGSVGElement>(null);
  const days = useMemo(() => weekDays(anchor), [anchor]);
  const from = addDays(days[0], -49);

  const realBlocks = useLiveQuery(() => db.blocks.where('date').between(from, days[6], true, true).toArray().catch(() => [] as Block[]), [from, days[6]]) ?? [];
  const realSessions = useLiveQuery(() => db.sessions.where('date').between(days[0], days[6], true, true).toArray().catch(() => [] as Session[]), [days[0]]) ?? [];
  const allDone = useLiveQuery(() => db.blocks.where('status').equals('done').toArray().catch(() => [] as Block[]), []) ?? [];

  const demoData = useMemo(() => (demo ? demoWeek(days) : null), [demo, days]);
  const blocks = demoData ? demoData.blocks : realBlocks;
  const sessions = demoData ? demoData.sessions : realSessions;
  const s = useMemo(() => weekStats(days, blocks, sessions), [days, blocks, sessions]);
  const empty = !demo && s.blocksDone < 3;

  // heatmap: 8 weeks x 7 days
  const heatDays = useMemo(() => Array.from({ length: 56 }, (_, i) => addDays(days[0], i - 49)), [days]);
  const heat = useMemo(() => {
    const src = demo ? blocks : realBlocks;
    const m = new Map<string, number>();
    src.filter((b) => b.status === 'done' && b.areaId !== 'rest' && (heatArea === 'all' || b.areaId === heatArea))
      .forEach((b) => m.set(b.date, (m.get(b.date) ?? 0) + b.duration));
    return m;
  }, [demo, blocks, realBlocks, heatArea]);
  const heatColor = heatArea === 'all' ? '#C6F432' : AREAS.find((a) => a.id === heatArea)!.color;
  const maxHeat = Math.max(60, ...heat.values());

  const totals = useMemo(() => {
    const src = demo ? blocks : allDone;
    const m = new Map<string, number>();
    src.filter((b) => b.status === 'done').forEach((b) => m.set(b.areaId, (m.get(b.areaId) ?? 0) + b.duration));
    return m;
  }, [demo, blocks, allDone]);
  const maxArea = Math.max(60, ...s.areas.map((a) => Math.max(a.done, a.planned)));
  const isThisWeek = days.includes(todayStr());

  return (
    <div className="week">
      <div className="bar">
        <div className="daynav">
          <button className="icon sm" onClick={() => setAnchor(addDays(days[0], -7))} aria-label="Previous week">‹</button>
          <span className="wk-range">{prettyDate(days[0]).split(' ').slice(1).join(' ')} – {prettyDate(days[6]).split(' ').slice(1).join(' ')}</span>
          <button className="icon sm" onClick={() => setAnchor(addDays(days[0], 7))} aria-label="Next week">›</button>
        </div>
        {!isThisWeek && <button className="linkbtn" onClick={() => setAnchor(todayStr())}>This week</button>}
      </div>

      <motion.button className="wrap-cta" onClick={() => { setWrapped(true); sound.done(); }} whileTap={{ scale: 0.97 }}
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <motion.span className="wrap-glow" animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }} />
        <span className="wrap-in"><b>Play your week, wrapped</b><small>{demo ? 'demo data' : 'story cards of your week'}</small></span>
        <span className="wrap-play">▶</span>
      </motion.button>

      {empty && (
        <div className="empty">
          Not much logged this week yet. Mark blocks done and lock in, and your report fills itself.
          <button className="linkbtn on" onClick={() => setDemo(true)}>See it with a demo week</button>
        </div>
      )}
      {demo && <div className="empty demo">Showing a demo week (not saved). <button className="linkbtn on" onClick={() => setDemo(false)}>Back to my data</button></div>}

      <div className="kpis">
        <div><span>Work done</span><b>{fmtDur(s.doneMin)}</b><small>of {fmtDur(s.plannedMin)} planned</small></div>
        <div><span>Blocks</span><b>{s.blocksDone}/{s.blocksTotal}</b><small>{s.moved} moved</small></div>
        <div><span>Lost time</span><b className="bad">{fmtDur(s.lostMin)}</b><small>in focus sessions</small></div>
      </div>

      <h3 className="h3">Where your time went <small>bar = done · outline = plan</small></h3>
      <div className="areas">
        {s.areas.map((a, i) => (
          <div key={a.id} className="ar" style={{ ['--area' as string]: a.color }}>
            <div className="ar-top"><span><AreaIcon id={a.id} size={14} color={a.color} /> {a.name}</span><span>{fmtDur(a.done)} <em>/ {fmtDur(a.planned)}</em></span></div>
            <div className="ar-track">
              <div className="ar-plan" style={{ width: `${(a.planned / maxArea) * 100}%` }} />
              <motion.div className="ar-done" initial={{ width: 0 }} animate={{ width: `${(a.done / maxArea) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.05, ease: 'easeOut' }} />
            </div>
          </div>
        ))}
      </div>

      {s.reasons.length > 0 && (
        <div className="card-s">
          <div className="h4">Why blocks were missed</div>
          {s.reasons.slice(0, 4).map((r) => <div key={r.reason} className="rs"><span>{r.reason}</span><b>{r.count}×</b></div>)}
        </div>
      )}
      {s.weakest && (
        <div className="pattern">
          <b>Pattern:</b> {s.weakest.name} got {Math.round((s.weakest.done / s.weakest.planned) * 100)}% of its plan. Try moving it to your sharpest hours next week.
        </div>
      )}

      <h3 className="h3">Consistency <small>last 8 weeks</small></h3>
      <div className="chips small">
        <button className={`chip ${heatArea === 'all' ? 'sel' : ''}`} onClick={() => setHeatArea('all')}>All</button>
        {AREAS.filter((a) => a.id !== 'rest').map((a) => (
          <button key={a.id} className={`chip ${heatArea === a.id ? 'sel' : ''}`} style={{ ['--area' as string]: a.color }} onClick={() => setHeatArea(a.id)}>{a.name.split(' ')[0]}</button>
        ))}
      </div>
      <div className="heat">
        {Array.from({ length: 8 }, (_, w) => (
          <div key={w} className="heat-col">
            {heatDays.slice(w * 7, w * 7 + 7).map((d, k) => {
              const v = heat.get(d) ?? 0;
              return <motion.i key={d} title={`${d}: ${fmtDur(v)}`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: (w * 7 + k) * 0.006 }}
                style={{ background: v ? `color-mix(in srgb, ${heatColor} ${20 + (v / maxHeat) * 80}%, var(--track))` : 'var(--track)' }} />;
            })}
          </div>
        ))}
      </div>

      <h3 className="h3">Week fingerprint <small>unique to how you worked</small></h3>
      <div className="fp"><Fingerprint ref={fp} days={days} blocks={blocks} size={260} /></div>
      <div className="row-btns">
        <button className="btn glass" onClick={async () => {
          const md = weekMarkdown(s, fmtDur, (d) => prettyDate(d).split(' ')[0]);
          const ok = download(`week-${days[0]}.md`, md, 'text/markdown');
          setNote(ok ? 'Report saved.' : (await copy(md)) ? 'Report copied: paste it anywhere.' : 'Couldn\u2019t export here.'); sound.pop();
        }}>Export report</button>
        <button className="btn glass" onClick={async () => {
          if (!fp.current) return;
          const svg = new XMLSerializer().serializeToString(fp.current);
          const ok = download(`fingerprint-${days[0]}.svg`, svg, 'image/svg+xml');
          setNote(ok ? 'Fingerprint saved. Share it on LinkedIn!' : (await copy(svg)) ? 'Image code copied.' : 'Couldn\u2019t save here.'); sound.pop();
        }}>Save fingerprint</button>
      </div>
      {note && <p className="fine">{note}</p>}

      <h3 className="h3">Levels</h3>
      <div className="levels">
        {AREAS.filter((a) => a.id !== 'rest').map((a) => {
          const l = levelOf(totals.get(a.id) ?? 0);
          return (
            <div key={a.id} className="lv" style={{ ['--area' as string]: a.color }}>
              <span className="lv-ic"><AreaIcon id={a.id} size={16} color={a.color} /></span>
              <span className="lv-main"><span>{a.name}</span><span className="lv-bar"><motion.i initial={{ width: 0 }} animate={{ width: `${l.into * 100}%` }} transition={{ duration: 0.8 }} /></span></span>
              <b>Lv {l.level}</b>
            </div>
          );
        })}
      </div>

      <AnimatePresence>{wrapped && <Wrapped s={s} onClose={() => setWrapped(false)} />}</AnimatePresence>
    </div>
  );
}
