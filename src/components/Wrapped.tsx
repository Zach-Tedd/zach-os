import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { WeekStats } from '../core/week';
import { prettyDate } from '../core/time';
import { HomeGirl } from './HomeGirl';
import { AreaIcon } from './icons';
import { sound } from '../core/feel';

function Count({ to, suffix = '' }: { to: number; suffix?: string }) {
  const v = useMotionValue(0);
  const txt = useTransform(v, (x) => `${Number.isInteger(to) ? Math.round(x) : x.toFixed(1)}${suffix}`);
  useEffect(() => { const c = animate(v, to, { duration: 1.4, ease: 'easeOut' }); return () => c.stop(); }, [to, v]);
  return <motion.span>{txt}</motion.span>;
}

interface Card { bg: string; node: React.ReactNode; }

export function Wrapped({ s, onClose }: { s: WeekStats; onClose: () => void }) {
  const [i, setI] = useState(0);
  const hours = Math.round(s.doneMin / 6) / 10;
  const top = s.strongest;
  const weak = s.weakest;
  const best = s.bestDay;
  const reason = s.reasons[0];
  const cards: Card[] = [
    { bg: 'linear-gradient(160deg,#2A1B3D,#111214)', node: (
      <><HomeGirl mood="wave" activity="laptop" line="Your week, wrapped. Ready?" accent="#F28DB2" />
        <h2 className="w-h">{prettyDate(s.days[0]).split(' ').slice(1).join(' ')} – {prettyDate(s.days[6]).split(' ').slice(1).join(' ')}</h2>
        <p className="w-p">Tap to go through it.</p></>) },
    { bg: 'linear-gradient(160deg,#3B4A0F,#111214)', node: (
      <><p className="w-p">This week you put in</p><div className="w-big"><Count to={hours} /><small>h</small></div>
        <p className="w-p">of real work across {s.blocksDone} blocks{s.focusMin ? `, ${Math.round(s.focusMin / 6) / 10}h of it fully locked in` : ''}.</p></>) },
    ...(top && top.done ? [{ bg: `linear-gradient(160deg, color-mix(in srgb, ${top.color} 45%, #111214), #111214)`, node: (
      <><span className="w-ic" style={{ background: top.color }}><AreaIcon id={top.id} size={34} color="#111214" /></span>
        <p className="w-p">Your top area was</p><h2 className="w-h" style={{ color: top.color }}>{top.name}</h2>
        <p className="w-p"><Count to={Math.round(top.done / 6) / 10} />h done</p></>) }] : []),
    ...(best && best.done ? [{ bg: 'linear-gradient(160deg,#16314A,#111214)', node: (
      <><p className="w-p">Your sharpest day</p><h2 className="w-h">{prettyDate(best.date).split(' ')[0]}</h2>
        <div className="w-bars">{s.perDay.map((d) => (
          <motion.i key={d.date} className={d.date === best.date ? 'on' : ''} initial={{ height: 0 }} animate={{ height: `${Math.max(4, (d.done / best.done) * 100)}%` }} transition={{ duration: 0.8, delay: 0.2 }} />))}</div>
        <div className="w-days">{s.days.map((d) => <span key={d}>{prettyDate(d)[0]}</span>)}</div></>) }] : []),
    ...(reason ? [{ bg: 'linear-gradient(160deg,#4A1E24,#111214)', node: (
      <><p className="w-p">What pulled you away most</p><h2 className="w-h">{reason.reason}</h2>
        <p className="w-p"><Count to={reason.count} /> times{s.lostMin ? ` · ${s.lostMin} min lost in focus sessions` : ''}</p></>) }] : []),
    { bg: 'linear-gradient(160deg,#1E3B38,#111214)', node: (
      <><HomeGirl mood="happy" activity="laptop" accent="#6FD3C7"
          line={weak ? `Next week: give ${weak.name} a better slot. It got ${Math.round((weak.done / weak.planned) * 100)}% of its plan.` : 'Next week: same energy. Proud of you!'} />
        <h2 className="w-h">See you Monday</h2></>) },
  ];

  useEffect(() => { const t = setTimeout(() => { if (i < cards.length - 1) setI(i + 1); }, 6000); return () => clearTimeout(t); }, [i, cards.length]);
  const go = (d: number) => { const n = i + d; if (n < 0) return; if (n >= cards.length) { onClose(); return; } setI(n); sound.pop(); };

  return (
    <motion.div className="wrapped" initial={{ opacity: 0 }} animate={{ opacity: 1, background: cards[i].bg }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
      <div className="w-prog">{cards.map((_, k) => (
        <span key={k}><motion.i initial={{ width: k < i ? '100%' : 0 }} animate={{ width: k < i ? '100%' : k === i ? '100%' : 0 }} transition={{ duration: k === i ? 6 : 0, ease: 'linear' }} /></span>))}</div>
      <button className="w-close" onClick={onClose} aria-label="Close">✕</button>
      <AnimatePresence mode="wait">
        <motion.div key={i} className="w-card" initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20 }}
          transition={{ type: 'spring', stiffness: 220, damping: 22 }}>
          {cards[i].node}
        </motion.div>
      </AnimatePresence>
      <button className="w-tap left" onClick={() => go(-1)} aria-label="Previous" />
      <button className="w-tap right" onClick={() => go(1)} aria-label="Next" />
    </motion.div>
  );
}
