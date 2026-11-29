import { AnimatePresence, motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { activityFor, type Mood } from './components/HomeGirl';
import { LINES, milestoneLine } from './core/encourage';
import { Today } from './components/Today';
import { ActivitySheet } from './components/ActivitySheet';
import { Focus } from './components/Focus';
import { Me } from './components/Me';
import { QuickAdd, type AddKind } from './components/QuickAdd';
import { themeById } from './core/theme';
import type { EventItem } from './core/items';
import { applyChange, db, ensureDay, getSetting, setSetting, undo } from './data/db';
import { type Block, end, overlapsWith, currentBlock, dayStats, makeDay, markDone, newBlock, nextBlock, pushTo, shrink, skip, snap, sortBlocks } from './core/blocks';
import { areaById } from './core/areas';
import { addDays, fmtDur, nowMinutes, prettyDate, toHHMM, todayStr } from './core/time';
import { withTimeout } from './data/db';
import { setSound, sound } from './core/feel';

type Tab = 'today' | 'focus' | 'me';
const TABS: { id: Tab; label: string; d: string }[] = [
  { id: 'today', label: 'Today', d: 'M4 7h16M4 12h16M4 17h10' },
  { id: 'focus', label: 'Focus', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2' },
  { id: 'me', label: 'Me', d: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6' },
];

export default function App() {
  const [date, setDate] = useState(todayStr());
  const [now, setNow] = useState(nowMinutes());
  const [tab, setTab] = useState<Tab>('today');
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState<{ date: string; start: number } | null>(null);
  const [storageOk, setStorageOk] = useState(true);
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
  const [adding, setAdding] = useState<{ kind: AddKind; listen: boolean } | null>(null);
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
    withTimeout(ensureDay(date), 3000).catch(() => {
      setStorageOk(false);
      setMem((m) => (m && m.some((b) => b.date === date) ? m : [...(m ?? []), ...makeDay(date)]));
    });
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
  useEffect(() => { void getSetting('sound', true).then((v) => { setSoundOn(v); setSound(v); }); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpenId(null); setCreating(null); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 10000); return () => clearTimeout(t); }, [toast]);

  const dayEvents = useLiveQuery(() => db.events.where('date').equals(date).toArray().catch(() => [] as EventItem[]), [date]) ?? [];
  const raw = useLiveQuery(() => db.blocks.where('date').equals(date).toArray().catch(() => [] as Block[]), [date]);
  const blocks = useMemo(() => sortBlocks(mem ? mem.filter((b) => b.date === date) : raw ?? []), [raw, mem, date]);
  const stats = dayStats(blocks);
  const open = openId ? blocks.find((b) => b.id === openId) ?? null : null;
  const openBlock = (b: Block) => { setOpenId(b.id); setPeek(b); sound.pop(); };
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
    setOpenId(null);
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

  // Add, edit and delete activities; goals, objectives and notes are saved quietly as you type.
  const onSave = async (b: Block, patch: Partial<Block>) => {
    const after: Block = { ...b, ...patch };
    const timing = patch.start !== undefined || patch.duration !== undefined || patch.title !== undefined || patch.areaId !== undefined;
    if (timing && patch.duration !== undefined) after.minDuration = Math.min(after.minDuration, after.duration);
    if (mem) { setMem((m) => (m ?? []).map((x) => (x.id === b.id ? after : x))); return; }
    if (timing) { const logId = await applyChange(b, after, 'edit'); setToast({ text: `Updated: ${after.title}`, logId }); sound.pop(); }
    else await db.blocks.put(after).catch(() => undefined);
  };
  const onCreate = async (v: { title: string; areaId: string; start: number; duration: number }) => {
    const b = newBlock(date, v);
    setCreating(null);
    if (mem) setMem((m) => [...(m ?? []), b]); else await db.blocks.add(b);
    const clash = overlapsWith(b, blocks);
    sound.done(); react('happy', clash ? `Added ${b.title}. Heads up, it overlaps ${clash.title.split(':')[0]}.` : `Added ${b.title} at ${toHHMM(b.start)}. Tap it to set objectives.`, 4000);
    setToast({ text: `Added: ${b.title}` });
  };
  const onDelete = async (b: Block) => {
    setOpenId(null);
    if (mem) { setMem((m) => (m ?? []).filter((x) => x.id !== b.id)); return; }
    await db.blocks.delete(b.id);
    sound.soft(); setToast({ text: `Removed: ${b.title}` });
  };
  const startAdd = () => { setCreating({ date, start: isToday ? snap(now + 15, 15) : 9 * 60 }); sound.pop(); };
  const lock = (b: Block) => { setLockBlock(b); setLockReq(Date.now()); setTab('focus'); };

  return (
    <div className={`app ${immersive ? 'immersive' : ''}`} style={{ ['--accent' as string]: accent }}>
      {!storageOk && <div className="banner">Storage isn't available here, so changes won't be saved. Open the installed app for the real thing.</div>}
      <main>
        <AnimatePresence mode="wait">
          {tab === 'today' ? (
            <motion.section key="today" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Today date={date} setDate={setDate} isToday={isToday} now={now} blocks={blocks} events={dayEvents} cur={cur} nxt={nxt}
                mood={mood} line={line} accent={accent} activity={activity} stats={stats}
                onOpen={openBlock} onDone={onDone} onPush={openBlock} onLock={lock} onAdd={startAdd} />
            </motion.section>
          ) : tab === 'focus' ? (
            <motion.section key="focus" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Focus block={lockBlock ?? (cur && cur.areaId !== 'rest' ? cur : blocks.find((b) => b.status === 'planned' && b.areaId !== 'rest' && end(b) > now))} candidates={blocks} autoStart={lockReq} onAutoStarted={() => setLockReq(0)} onImmersive={setImmersive} onExit={() => setTab('today')}
                onFinish={(b) => { if (b) onDone(b); setTab('today'); }} />
            </motion.section>
          ) : (
            <motion.section key="me" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Me theme={theme} onTheme={pickTheme} soundOn={soundOn} onSound={toggleSound} mode={mode} onMode={pickMode}
                onSay={(l) => react('happy', l)} onAdd={(k) => setAdding({ kind: k, listen: false })} />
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

      <QuickAdd open={adding?.kind ?? null} listen={adding?.listen} onClose={() => setAdding(null)}
        onSaved={(k, t) => { react('happy', k === 'event' ? `Event saved: ${t}. I'll put it on your day.` : `Saved your ${k}: "${t}". Nothing gets lost now.`); setToast({ text: `Saved ${k}: ${t}` }); }} />

      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => { setTab(t.id); sound.pop(); window.scrollTo({ top: 0 }); }} aria-current={tab === t.id ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.d} /></svg>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      <ActivitySheet block={open} creating={creating} onClose={() => { setOpenId(null); setCreating(null); }}
        onDone={onDone} onMove={onPushTo} onTomorrow={(b) => void onTomorrow(b)} onShrink={onShrink} onSkip={onSkip}
        onSave={(b, patch) => void onSave(b, patch)} onCreate={(v) => void onCreate(v)} onDelete={(b) => void onDelete(b)} />
    </div>
  );
}
