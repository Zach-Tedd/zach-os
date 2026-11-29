import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { HomeGirl, activityFor } from './HomeGirl';
import { AreaIcon } from './icons';
import { areaById } from '../core/areas';
import type { Block } from '../core/blocks';
import {
  BREAK_REASON, PRESETS, type Preset, type Session, catchUp, focusIndex, lostMs, mmss, pause, phaseKind, phaseMs, phases, remaining, resume, start, tagPause, totalFocusMs,
} from '../core/focus';
import { askMotionPermission, useFaceDown } from '../core/flip';
import { buzz, sound } from '../core/feel';
import { LINES } from '../core/encourage';
import { db, getSetting, setSetting } from '../data/db';
import { fmtDur, todayStr } from '../core/time';

const REASONS = ['Phone / social', 'Someone called', 'Tired', 'Stuck on a problem', 'Other'];

interface Props { block?: Block; candidates: Block[]; autoStart: number; onAutoStarted: () => void; onFinish: (b: Block | undefined, focusMin: number) => void; onImmersive: (on: boolean) => void; onExit: () => void; }

export function Focus({ block, candidates, autoStart, onAutoStarted, onFinish, onImmersive, onExit }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [preset, setPreset] = useState<Preset>(PRESETS[1]);
  const [pick, setPick] = useState<string | undefined>(block?.id);
  const [flipOn, setFlipOn] = useState(false);
  const [askWhy, setAskWhy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [summary, setSummary] = useState<Session | null>(null);
  const [lineIx, setLineIx] = useState(0);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);
  const { faceDown, sensor } = useFaceDown(flipOn);
  const [armed, setArmed] = useState(false); // flip on: waiting for the phone to go face down
  const [flipNote, setFlipNote] = useState('');
  const flipRef = useRef(false); const downRef = useRef(false);
  useEffect(() => { flipRef.current = flipOn && sensor === 'ready'; downRef.current = faceDown; }, [flipOn, sensor, faceDown]);
  const immersive = !!session?.runningSince;
  useEffect(() => { onImmersive(immersive); }, [immersive]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onImmersive(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  const chosen = candidates.find((b) => b.id === pick) ?? block;
  const area = areaById(session?.areaId ?? chosen?.areaId ?? 'build');

  // restore a running session after reload
  const loaded = useRef(false);
  useEffect(() => {
    void getSetting<Session | null>('activeSession', null).then((s) => {
      if (s && !s.finished) {
        const { session: n } = catchUp(s, Date.now());
        if (n.finished) finish(n); else setSession(n);
      }
      loaded.current = true;
    });
    void getSetting('flip', false).then((v) => setFlipOn(!!v));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loaded.current) void setSetting('activeSession', session); }, [session]);
  useEffect(() => { if (block) setPick(block.id); }, [block?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // start straight away when "Lock in" was pressed on Today
  const lastAuto = useRef(0);
  useEffect(() => { if (autoStart && autoStart !== lastAuto.current && !session) { lastAuto.current = autoStart; begin(); onAutoStarted(); } }, [autoStart]); // eslint-disable-line react-hooks/exhaustive-deps

  // the clock
  const sref = useRef<Session | null>(session);
  useEffect(() => { sref.current = session; }, [session]);
  useEffect(() => {
    if (!session) return;
    const i = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const s = sref.current;
      if (!s) return;
      const { session: n, changed } = catchUp(s, t);
      if (!changed) return;
      if (n.finished) { sound.done(); buzz([30, 60, 30, 60, 60]); finish(n); return; }
      if (phaseKind(n) === 'break') { sound.soft(); buzz([20, 80, 20]); notify('Break time', 'Stand up, stretch, drink water.'); }
      else { sound.pop(); buzz(30); notify('Back to it', `Interval ${focusIndex(n)} of ${n.intervals}`); }
      // break over but the phone is still in your hand: wait for it to go face down (counted as break, not lost)
      const m = phaseKind(n) === 'focus' && flipRef.current && !downRef.current && n.runningSince ? tagPause(pause(n, t), BREAK_REASON) : n;
      sref.current = m;
      setSession(m);
    }, 500);
    return () => clearInterval(i);
  }, [session?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const i = setInterval(() => setLineIx((x) => x + 1), 20000); return () => clearInterval(i); }, []);

  // flip to focus: face down = run, picked up = pause and ask why
  useEffect(() => {
    if (!flipOn) return;
    if (armed && faceDown) { setArmed(false); startNow(); return; }
    const s = sref.current;
    if (!s) return;
    const t = Date.now();
    if (faceDown && !s.runningSince) { setSession(resume(s, t)); setAskWhy(false); sound.pop(); }
    if (!faceDown && s.runningSince && phaseKind(s) === 'focus') { setSession(pause(s, t)); setAskWhy(true); buzz(15); sound.soft(); }
  }, [faceDown]); // eslint-disable-line react-hooks/exhaustive-deps

  // no motion sensor (laptop, some tablets): switch flip off and carry on with the normal timer
  useEffect(() => {
    if (sensor !== 'missing') return;
    setFlipOn(false); void setSetting('flip', false);
    setFlipNote("This device has no motion sensor, so Flip to focus is off. The timer works the normal way.");
    if (armed) { setArmed(false); startNow(); }
  }, [sensor]); // eslint-disable-line react-hooks/exhaustive-deps

  // keep the screen awake while locked in (when not flipped)
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (session?.runningSince && nav.wakeLock && !wake.current) nav.wakeLock.request('screen').then((w) => { wake.current = w; }).catch(() => undefined);
    if (!session && wake.current) { void wake.current.release().catch(() => undefined); wake.current = null; }
  }, [session?.runningSince, session]);

  function notify(title: string, body: string) {
    try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification(title, { body }); } catch { /* unsupported */ }
  }
  function begin() {
    if (flipOn && sensor !== 'missing') { setArmed(true); setSummary(null); sound.pop(); buzz(15); return; }
    startNow();
  }
  function startNow() {
    const b = chosen;
    sound.done();
    buzz([15, 40, 15]);
    try { if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission(); } catch { /* ignore */ }
    setSummary(null);
    setSession(start({ title: b?.title ?? 'Focus session', areaId: b?.areaId ?? 'build', blockId: b?.id, date: todayStr(), preset }, Date.now()));
  }
  function finish(s: Session) {
    const t = Date.now();
    const done: Session = { ...s, focusMs: totalFocusMs(s, t), finished: true, runningSince: null,
      pauses: s.pauses.map((p) => (p.end ? p : { ...p, end: t })) };
    sref.current = null;
    void db.sessions.put(done).catch(() => undefined);
    setSummary(done);
    setSession(null);
    setAskWhy(false);
  }
  const togglePause = () => {
    if (!session) return;
    const t = Date.now();
    if (session.runningSince) {
      const p = pause(session, t);
      if (phaseKind(session) === 'focus') { setSession(p); setAskWhy(true); } else setSession(tagPause(p, BREAK_REASON));
      sound.soft();
    }
    else { setSession(resume(session, t)); setAskWhy(false); sound.pop(); }
  };
  const toggleFlip = async () => {
    setFlipNote('');
    if (flipOn) { setFlipOn(false); void setSetting('flip', false); return; }
    const ok = await askMotionPermission();
    if (!ok) { setFlipNote('Motion access was blocked. On iPhone, allow Motion & Orientation for this site, then try again.'); return; }
    setFlipOn(true);
    void setSetting('flip', true);
  };
  // iPhone forgets the motion permission between visits, so ask again from the tap that starts a session
  const lockIn = async () => { if (flipOn) await askMotionPermission(); begin(); };

  // ---------- waiting for face down ----------
  if (armed && !session) {
    return (
      <div className="focus armed" style={{ ['--area' as string]: area.color }}>
        <motion.div className="flip-demo" animate={{ rotateX: [0, 0, 180, 180, 0] }} transition={{ duration: 3, repeat: Infinity, times: [0, 0.2, 0.5, 0.8, 1] }}>
          <div className="phone"><i /></div>
        </motion.div>
        <h2 className="armed-t">Turn your phone face down</h2>
        <p className="armed-s">The timer starts when it's flat on the table. Pick it up and it pauses.</p>
        <p className="armed-s small">{chosen ? chosen.title : 'Focus session'} · {preset.label}</p>
        {sensor === 'checking' && <p className="fine">Checking the motion sensor…</p>}
        <div className="f-actions">
          <button className="btn glass" onClick={() => { setArmed(false); startNow(); }}>Start without flipping</button>
          <button className="btn quiet" onClick={() => setArmed(false)}>Cancel</button>
        </div>
      </div>
    );
  }

  // ---------- running ----------
  if (session) {
    const kind = phaseKind(session);
    const left = remaining(session, now);
    const pct = 1 - left / phaseMs(session);
    const running = !!session.runningSince;
    const R = 112;
    const circ = 2 * Math.PI * R;
    const act = kind === 'break' ? 'relax' : activityFor(session.title, session.areaId, false);
    const pool = kind === 'break' ? ['Break! Stand up, stretch, drink some water.', 'Look at something far away for a minute.', 'Breathe. The next round will be easy.'] : LINES[act];
    const hgLine = !running ? "I'll wait. Tap resume when you're back." : pool[lineIx % pool.length];
    const clock = (
      <div className="f-time-inline">
        <div className="f-clock">{mmss(left)}</div>
        <div className="f-sub">{!running ? 'paused' : kind === 'break' ? 'break' : `interval ${focusIndex(session)} of ${session.intervals}`}</div>
      </div>
    );
    return (
      <div className={`focus run ${kind} ${running ? 'immersive' : 'paused'}`} style={{ ['--area' as string]: kind === 'break' ? '#6FD3C7' : area.color }}>
        {flipOn && faceDown && running && (
          <div className="facedown" aria-live="polite"><span>{mmss(left)}</span><small>{kind === 'break' ? 'Break. Pick me up and stretch.' : 'Focusing. Pick up the phone to pause.'}</small></div>
        )}
        <motion.div className="breath" animate={running ? { scale: [1, 1.18, 1], opacity: [0.35, 0.65, 0.35] } : { scale: 1, opacity: 0.15 }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} />
        <div className="f-top">
          <span className="f-tag"><AreaIcon id={session.areaId} size={14} /> {kind === 'break' ? 'BREAK' : running ? 'LOCKED IN' : 'PAUSED'} · {session.title}</span>
          <span className="f-dots">
            {phases(session).map((p, i) => <i key={i} className={`${p} ${i < session.phase ? 'past' : i === session.phase ? 'cur' : ''}`} />)}
          </span>
        </div>
        {running ? (
          <motion.div className="f-stage" layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 22 }}>
            <HomeGirl big mood="idle" activity={act} line={hgLine} accent={kind === 'break' ? '#6FD3C7' : area.color} />
            <div className="f-line"><motion.i animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.5, ease: 'linear' }} /></div>
            {clock}
          </motion.div>
        ) : (
          <>
            <div className="f-ring">
              <svg viewBox="0 0 260 260" aria-hidden="true">
                <circle cx="130" cy="130" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" />
                <circle cx="130" cy="130" r={R} fill="none" stroke="var(--area)" strokeWidth="14" strokeLinecap="round" strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - pct)} transform="rotate(-90 130 130)" />
              </svg>
              <div className="f-time">{clock}</div>
            </div>
            <HomeGirl mood="calm" activity="relax" line={hgLine} accent={area.color} />
          </>
        )}
        <AnimatePresence>
          {askWhy && !running && (
            <motion.div className="why" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
              <div className="why-t">What pulled you away? (it helps your weekly report)</div>
              <div className="chips">
                {REASONS.map((r) => <button key={r} className="chip" onClick={() => { setSession(tagPause(session, r)); setAskWhy(false); sound.pop(); }}>{r}</button>)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="f-actions">
          <motion.button whileTap={{ scale: 0.94 }} className="btn primary" onClick={togglePause}>{running ? 'Pause' : 'Resume'}</motion.button>
          <motion.button whileTap={{ scale: 0.94 }} className="btn glass" onClick={() => finish(session)}>End</motion.button>
        </div>
        {!running && <button className="linkbtn on" onClick={onExit}>See today's cards while paused →</button>}
        <div className="f-flip">
          {flipOn ? (sensor === 'ready' ? (faceDown ? 'Face down: focusing' : kind === 'break' ? 'Break: no need to flip' : 'Put the phone face down to carry on') : 'Checking the motion sensor…') : running ? 'Pause any time to see the rest of your day' : 'Tip: switch on Flip to focus before your next session'}
        </div>
      </div>
    );
  }

  // ---------- summary ----------
  if (summary) {
    const f = totalFocusMs(summary, summary.startedAt + 1);
    const lost = lostMs(summary, Date.now());
    const reasons = summary.pauses.filter((p) => p.reason).map((p) => p.reason);
    const b = candidates.find((x) => x.id === summary.blockId);
    return (
      <div className="focus" style={{ ['--area' as string]: area.color }}>
        <HomeGirl mood="happy" line={`Session done: ${fmtDur(Math.round(f / 60000))} of real focus. Proud of you!`} accent={area.color} />
        <div className="sum">
          <div><b>{fmtDur(Math.round(f / 60000))}</b><span>focused</span></div>
          <div><b>{summary.pauses.length}</b><span>pauses</span></div>
          <div><b>{fmtDur(Math.round(lost / 60000))}</b><span>lost</span></div>
        </div>
        {reasons.length > 0 && <p className="f-note">Pulled away by: {reasons.join(', ')}</p>}
        <div className="f-actions">
          {b && b.status !== 'done' && <button className="btn primary" onClick={() => { onFinish(b, Math.round(f / 60000)); setSummary(null); }}>Mark "{b.title.split(':')[0]}" done</button>}
          <button className="btn glass" onClick={() => setSummary(null)}>New session</button>
        </div>
      </div>
    );
  }

  // ---------- set-up ----------
  return (
    <div className="focus setup" style={{ ['--area' as string]: area.color }}>
      <HomeGirl mood="idle" activity={activityFor(chosen?.title, chosen?.areaId, false)} accent={area.color} line="Pick what we're working on. I'll sit right here with you." />
      <div className="sh-label">Working on</div>
      <div className="chips">
        {candidates.filter((b) => b.status === 'planned' && b.areaId !== 'rest').map((b) => (
          <button key={b.id} className={`chip ${pick === b.id ? 'sel' : ''}`} style={{ ['--area' as string]: areaById(b.areaId).color }} onClick={() => { setPick(b.id); sound.pop(); }}>
            <AreaIcon id={b.areaId} size={14} color={areaById(b.areaId).color} /> {b.title.split(':')[0]}
          </button>
        ))}
      </div>
      <div className="sh-label">Rhythm</div>
      <div className="chips">
        {PRESETS.map((p) => <button key={p.id} className={`chip ${preset.id === p.id ? 'sel' : ''}`} onClick={() => { setPreset(p); sound.pop(); }}>{p.label}</button>)}
      </div>
      <button className={`flip ${flipOn ? 'on' : ''}`} onClick={() => void toggleFlip()}>
        <span className="flip-ic"><motion.span animate={flipOn ? { rotateX: [0, 180, 180, 0] } : {}} transition={{ duration: 2.4, repeat: Infinity }}>▭</motion.span></span>
        <span><b>Flip to focus</b><small>Phone face down starts the timer. Pick it up and it pauses and asks why.</small></span>
        <span className={`toggle ${flipOn ? 'on' : ''}`}><i /></span>
      </button>
      {flipNote && <p className="fine flip-note">{flipNote}</p>}
      <motion.button whileTap={{ scale: 0.96 }} className="btn primary big lock" onClick={() => void lockIn()}>{flipOn ? 'Ready' : 'Lock in'}{chosen ? `: ${chosen.title.split(':')[0]}` : ''}</motion.button>
    </div>
  );
}
