import { AnimatePresence, motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HomeGirl, activityFor, type Mood } from './components/HomeGirl';
import { LINES, milestoneLine } from './core/encourage';
import { Timeline } from './components/Timeline';
import { Dial } from './components/Dial';
import { Sheet } from './components/Sheet';
import { NowCard } from './components/NowCard';
import { Focus } from './components/Focus';
import { Week } from './components/Week';
import { More } from './components/More';
import { Plan } from './components/Plan';
import { modeById } from './core/blocks';
import { QuickAdd, type AddKind } from './components/QuickAdd';
import { themeById } from './core/theme';
import type { EventItem } from './core/items';
import { applyChange, db, ensureDay, getSetting, setSetting, undo } from './data/db';
import { type Block, end, overlapsWith, currentBlock, dayStats, makeDay, markDone, nextBlock, pushTo, shrink, skip, sortBlocks } from './core/blocks';
import { areaById } from './core/areas';
import { addDays, fmtDur, nowMinutes, prettyDate, toHHMM, todayStr } from './core/time';
import { setSound, sound } from './core/feel';

type Tab = 'today' | 'lock' | 'week' | 'plan' | 'more';
const TABS: { id: Tab; label: string; stage: number }[] = [
  { id: 'today', label: 'Today', stage: 1 }, { id: 'lock', label: 'Lock in', stage: 2 },
  { id: 'week', label: 'Week', stage: 3 }, { id: 'plan', label: 'Plan', stage: 5 }, { id: 'more', label: 'More', stage: 4 },
];

export default function App() {
  const [date, setDate] = useState(todayStr());
  const [now, setNow] = useState(nowMinutes());
  const [view, setView] = useState<'list' | 'dial'>('list');
  const [tab, setTab] = useState<Tab>('today');
  const [open, setOpen] = useState<Block | null>(null);
  const [toast, setToast] = useState<{ text: string; logId?: number } | null>(null);
  const [mood, setMood] = useState<Mood>('wave');
  const [line, setLine] = useState<string>('');
  const [soundOn, setSoundOn] = useState(true);
  const [lockReq, setLockReq] = useState(0);
  const [lockBlock, setLockBlock] = useState<Block | undefined>();
  const [immersive, setImmersive] = useState(false);
  const [theme, setTheme] = useState('midnight');
  const [mode, setModeState] = useState('build');
  useEffect(() => { void getSetting('mode', 'build').then((m) => setModeState(String(m))); }, []);
  const pickMode = (id: string) => { setModeState(id); void setSetting('mode', id); };
  const [moreSec, setMoreSec] = useState<'projects' | 'events' | 'theme'>('projects');
  const [adding, setAdding] = useState<{ kind: AddKind; listen: boolean } | null>(null);
  const press = useRef<number | null>(null);
  useEffect(() => { void getSetting('theme', 'midnight').then((t) => setTheme(String(t))); }, []);
  useEffect(() => {
    const t = themeById(theme);
    Object.entries(t.vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.vars['--bg']);
  }, [theme]);
  const pickTheme = (id: string) => { setTheme(id); void setSetting('theme', id); };
  const isToday = date === todayStr();

  // If on-device storage is blocked (some embedded previews), fall back to memory so the app still works.
  const [mem, setMem] = useState<Block[] | null>(null);
  useEffect(() => {
    ensureDay(date).catch(() => setMem((m) => (m && m.some((b) => b.date === date) ? m : [...(m ?? []), ...makeDay(date)])));
  }, [date]);
  const today = useRef(todayStr());
  useEffect(() => {
    const t = setInterval(() => {
      setNow(nowMinutes());
      const d = todayStr();
      if (d !== today.current) { setDate((cur) => (cur === today.current ? d : cur)); today.current = d; } // follow midnight
    }, 20000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { const t = setTimeout(() => setMood((m) => (m === 'wave' ? 'idle' : m)), 4000); return () => clearTimeout(t); }, []);
  useEffect(() => { void getSetting('sound', true).then((v) => { setSoundOn(v); setSound(v); }); void getSetting('view', 'list').then((v) => setView(v as 'list' | 'dial')); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 10000); return () => clearTimeout(t); }, [toast]);

  const dayEvents = useLiveQuery(() => db.events.where('date').equals(date).toArray().catch(() => [] as EventItem[]), [date]) ?? [];
  const raw = useLiveQuery(() => db.blocks.where('date').equals(date).toArray().catch(() => [] as Block[]), [date]);
  const blocks = useMemo(() => sortBlocks(mem ? mem.filter((b) => b.date === date) : raw ?? []), [raw, mem, date]);
  const stats = dayStats(blocks);
  const cur = isToday ? currentBlock(blocks, now) : undefined;
  const nxt = isToday ? nextBlock(blocks, now) : undefined;
  const accent = cur ? areaById(cur.areaId).color : themeById(theme).vars['--base-accent'];

  const night = isToday && (now >= 22 * 60 || now < 4 * 60);
  const [peek, setPeek] = useState<Block | null>(null); // tapping a block shows Home Girl doing it
  useEffect(() => { if (!peek) return; const t = setTimeout(() => setPeek(null), 6000); return () => clearTimeout(t); }, [peek]);
  const shown = peek ?? cur;
  const activity = activityFor(shown?.title, shown?.areaId, night && !peek);
  const [tick, setTick] = useState(0);
  useEffect(() => { const i = setInterval(() => setTick((x) => x + 1), 25000); return () => clearInterval(i); }, []);

  // Home Girl matches what you're doing and keeps encouraging you.
  useEffect(() => {
    if (mood === 'happy') return;
    if (!isToday) { setMood('calm'); setLine(`Planning ${prettyDate(date)}. I'll keep the seat warm.`); return; }
    if (night) { setMood('sleepy'); setLine(LINES.sleep[tick % LINES.sleep.length]); return; }
    if (cur) {
      setMood(mood === 'wave' ? 'wave' : 'idle');
      const m = milestoneLine(end(cur) - now, cur.duration);
      const pool = LINES[activity];
      setLine(m ?? pool[tick % pool.length]);
      return;
    }
    if (nxt) { setMood('idle'); setLine(`Next up at ${toHHMM(nxt.start)}: ${nxt.title}. Want to start early?`); return; }
    setMood('calm'); setLine(stats.doneCount ? `That's the day. ${fmtDur(stats.done)} of real work. Proud of you.` : 'Fresh day. Pick something small to start.');
  }, [now, tick, cur?.id, nxt?.id, isToday, date, stats.doneCount, activity]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!cur) return;
    sound.soft(); // a soft chime when a new block begins
    try {
      if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
        new Notification(`Time for: ${cur.title}`, { body: `Home Girl: ${LINES[activity][0]}`, icon: './icon-192.png', tag: 'block' });
      }
    } catch { /* not supported */ }
  }, [cur?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void navigator.storage?.persist?.().catch(() => undefined); }, []);

  const react = (m: Mood, l: string, ms = 2600) => { setMood(m); setLine(l); window.setTimeout(() => setMood('idle'), ms); };

  const act = async (before: Block, after: Block, action: Parameters<typeof applyChange>[2], text: string, reason?: string) => {
    setOpen(null);
    if (mem) {
      setMem((m) => (m ?? []).map((b) => (b.id === after.id ? after : b)));
      setToast({ text });
      return;
    }
    const logId = await applyChange(before, after, action, reason);
    setToast({ text, logId });
  };

  const onDone = (b: Block) => { sound.done(); react('happy', ['Yes! Block done.', 'Look at you go!', 'Ticked off. Next one?'][Math.floor(Math.random() * 3)]); void act(b, markDone(b), 'done', `Done: ${b.title}`); };
  const onPushTo = (b: Block, s: number) => {
    sound.whoosh();
    const moved = pushTo(b, s);
    const clash = overlapsWith(moved, blocks);
    react('calm', clash ? `Moved to ${toHHMM(s)}, but it now overlaps ${clash.title.split(':')[0]}. Want to move that too?` : `No stress. Moved to ${toHHMM(s)}.`, clash ? 6000 : 2600);
    void act(b, moved, 'push', clash ? `Moved to ${toHHMM(s)} · overlaps ${clash.title.split(':')[0]}` : `Moved to ${toHHMM(s)}`);
  };
  const onShrink = (b: Block) => { sound.pop(); react('calm', `Minimum version it is: ${fmtDur(b.minDuration)}. Still counts.`); void act(b, shrink(b), 'shrink', `Shrunk to ${fmtDur(b.minDuration)}`); };
  const onSkip = (b: Block, r: string) => { sound.soft(); react('calm', `Okay, skipped (${r.toLowerCase()}). I've noted why.`); void act(b, skip(b, r), 'skip', `Skipped: ${r}`, r); };
  const onTomorrow = async (b: Block) => {
    sound.whoosh();
    const tomorrow = addDays(b.date, 1);
    const moved = { ...b, id: `${b.id}-t`, date: tomorrow, status: 'planned' as const };
    if (mem) setMem((m) => [...(m ?? []), moved]);
    else { await ensureDay(tomorrow); await db.blocks.put(moved); }
    react('calm', 'Sent to tomorrow. I wrote it down.');
    await act(b, skip(b, 'Moved to tomorrow'), 'skip', 'Moved to tomorrow', 'Moved to tomorrow');
  };
  const onUndo = async () => { if (toast?.logId) { await undo(toast.logId); sound.pop(); setToast(null); setLine('Undone. As you were.'); } };
  const toggleSound = () => { const v = !soundOn; setSoundOn(v); setSound(v); void setSetting('sound', v); if (v) sound.pop(); };
  const switchView = (v: 'list' | 'dial') => { setView(v); void setSetting('view', v); sound.pop(); };

  return (
    <div className={`app ${immersive ? 'immersive' : ''}`} style={{ ['--accent' as string]: accent }}>
      <header className="top">
        <div>
          <div className="eyebrow">{isToday ? 'Today' : 'Planning'} · {prettyDate(date)}</div>
          <h1>{tab === 'today' ? (isToday ? 'Today' : prettyDate(date).split(' ')[0]) : TABS.find((t) => t.id === tab)!.label}</h1>
        </div>
        <div className="top-r">
          <button className="icon" onClick={() => { setMoreSec('theme'); setTab('more'); sound.pop(); }} aria-label="Change theme">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8.5-9-8.5z M7.5 11.5h.01 M10 7.5h.01 M14.5 7.5h.01" /></svg>
          </button>
          <button className="icon" onClick={toggleSound} aria-label={soundOn ? 'Mute sounds' : 'Turn sounds on'}>
            {soundOn ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z M16 9a4 4 0 0 1 0 6 M18.5 6.5a7.5 7.5 0 0 1 0 11" /></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z M17 9l5 6 M22 9l-5 6" /></svg>}
          </button>
          <button className="mode" onClick={() => { setTab('plan'); sound.pop(); }}><i />Mode: {modeById(mode).name}</button>
        </div>
      </header>

      <main>
        <AnimatePresence mode="wait">
          {tab === 'today' ? (
            <motion.section key="today" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <HomeGirl mood={mood} line={line} accent={accent} activity={activity} />
              {isToday && <NowCard cur={cur} next={nxt} onDone={onDone} onOpen={setOpen}
                onLock={(b) => { setLockBlock(b); setLockReq(Date.now()); setTab('lock'); }} />}

              <div className="progress">
                <div className="pg-top"><span>{fmtDur(stats.done)} done</span><span>target {fmtDur(stats.planned)}</span></div>
                <div className="pg-track"><motion.div className="pg-fill" animate={{ width: `${stats.pct * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} /></div>
              </div>

              <div className="bar">
                <div className="daynav">
                  <button className="icon sm" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">‹</button>
                  <button className={`linkbtn ${isToday ? 'on' : ''}`} onClick={() => setDate(todayStr())}>Today</button>
                  <button className="icon sm" onClick={() => setDate(addDays(date, 1))} aria-label="Next day">›</button>
                </div>
                <div className="seg" role="tablist" aria-label="View">
                  <button role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'on' : ''} onClick={() => switchView('list')}>Timeline</button>
                  <button role="tab" aria-selected={view === 'dial'} className={view === 'dial' ? 'on' : ''} onClick={() => switchView('dial')}>Dial</button>
                </div>
              </div>

              {view === 'list' ? (
                <>
                  <p className="hint">Swipe right = done · swipe left = push · tap for more</p>
                  <Timeline events={dayEvents} blocks={blocks} now={now} isToday={isToday} onDone={onDone} onPush={(b) => setOpen(b)} onOpen={(b) => { setOpen(b); setPeek(b); }} />
                </>
              ) : (
                <Dial blocks={blocks} now={now} isToday={isToday} onOpen={(b) => { setOpen(b); setPeek(b); }} onMove={(b, s) => onPushTo(b, s)} />
              )}
            </motion.section>
          ) : tab === 'lock' ? (
            <motion.section key="lock" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Focus block={lockBlock ?? cur ?? nxt} candidates={blocks} autoStart={lockReq} onAutoStarted={() => setLockReq(0)} onImmersive={setImmersive} onExit={() => setTab('today')}
                onFinish={(b) => { if (b) onDone(b); setTab('today'); }} />
            </motion.section>
          ) : tab === 'plan' ? (
            <motion.section key="plan" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Plan mode={mode} onMode={pickMode} onSay={(l) => react('happy', l)} />
            </motion.section>
          ) : tab === 'more' ? (
            <motion.section key={'more' + moreSec} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <More theme={theme} onTheme={pickTheme} startSection={moreSec} onAdd={(k) => setAdding({ kind: k, listen: false })} />
            </motion.section>
          ) : tab === 'week' ? (
            <motion.section key="week" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Week />
            </motion.section>
          ) : (
            <motion.section key={tab} className="soon" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <HomeGirl mood="idle" accent={accent} line={`${TABS.find((t) => t.id === tab)!.label} arrives in Stage ${TABS.find((t) => t.id === tab)!.stage}. I'm already practising.`} />
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div className="toast" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}>
            <span>{toast.text}</span>
            {toast.logId && <button onClick={onUndo}>Undo</button>}
          </motion.div>
        )}
      </AnimatePresence>

      {(tab === 'today' || tab === 'more') && !immersive && (
        <motion.button className="fab" aria-label="Quick add: tap to type, hold to speak"
          initial={{ scale: 0 }} animate={{ scale: 1 }} whileTap={{ scale: 0.9 }}
          onPointerDown={() => { press.current = window.setTimeout(() => { press.current = null; setAdding({ kind: 'idea', listen: true }); sound.pop(); }, 450); }}
          onPointerUp={() => { if (press.current) { clearTimeout(press.current); press.current = null; setAdding({ kind: 'idea', listen: false }); sound.pop(); } }}
          onPointerLeave={() => { if (press.current) { clearTimeout(press.current); press.current = null; } }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </motion.button>
      )}
      <QuickAdd open={adding?.kind ?? null} listen={adding?.listen} onClose={() => setAdding(null)}
        onSaved={(k, t) => { react('happy', k === 'event' ? `Event saved: ${t}. I'll put it on your day.` : `Saved your ${k}: "${t}". Nothing gets lost now.`); setToast({ text: `Saved ${k}: ${t}` }); }} />

      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => { setTab(t.id); sound.pop(); }} aria-current={tab === t.id ? 'page' : undefined}>
            {tab === t.id && <motion.span layoutId="tabdot" className="tabdot" />}
            {t.label}
          </button>
        ))}
      </nav>

      <Sheet block={open} onClose={() => setOpen(null)} onDone={onDone} onPushTo={onPushTo} onTomorrow={(b) => void onTomorrow(b)} onShrink={onShrink} onSkip={onSkip} />
    </div>
  );
}
