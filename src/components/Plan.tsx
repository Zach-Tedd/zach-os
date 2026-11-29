import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { MODES, modeById } from '../core/blocks';
import { type BudgetLine, type Meals, carryOver, kes, monthKey, prevMonth, totals } from '../core/budget';
import { BACKUP_VERSION, TABLE_NAMES, validateBackup } from '../core/backup';
import { applyModeToday, db, getSetting, setSetting } from '../data/db';
import { nowMinutes, prettyDate, todayStr } from '../core/time';
import { weekDays } from '../core/week';
import { copy, download } from '../core/files';
import { sound } from '../core/feel';

export type Sec = 'mode' | 'budget' | 'meals' | 'data';
interface Props { mode: string; onMode: (id: string) => void; onSay: (line: string) => void; only?: Sec; }

export function Plan({ mode, onMode, onSay, only }: Props) {
  const [sec, setSec] = useState<Sec>(only ?? 'mode');
  return (
    <div className="more">
      {!only && <div className="seg wide" role="tablist" aria-label="Plan section">
        {(['mode', 'budget', 'meals', 'data'] as Sec[]).map((s) => (
          <button key={s} role="tab" aria-selected={sec === s} className={sec === s ? 'on' : ''} onClick={() => { setSec(s); sound.pop(); }}>
            {s === 'mode' ? 'Mode' : s === 'budget' ? 'Budget' : s === 'meals' ? 'Meals' : 'Your data'}
          </button>
        ))}
      </div>}
      <AnimatePresence mode="wait">
        <motion.div key={sec} className="more-sec" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
          {sec === 'mode' && <ModeSec mode={mode} onMode={onMode} onSay={onSay} />}
          {sec === 'budget' && <BudgetSec />}
          {sec === 'meals' && <MealsSec />}
          {sec === 'data' && <DataSec onSay={onSay} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ModeSec({ mode, onMode, onSay }: Props) {
  const [applied, setApplied] = useState(false);
  return (
    <>
      <p className="fine">Your mode decides how new days are split. Switch any time; finished work is never touched.</p>
      <div className="modes">
        {MODES.map((m) => {
          const counts = m.tpl.reduce<Record<string, number>>((acc, t) => { if (t[1] !== 'rest') acc[t[1]] = (acc[t[1]] ?? 0) + t[3]; return acc; }, {});
          const totalMin = Object.values(counts).reduce((a, b) => a + b, 0);
          return (
            <motion.button key={m.id} whileTap={{ scale: 0.97 }} className={`mode-card ${mode === m.id ? 'on' : ''}`}
              onClick={() => { onMode(m.id); setApplied(false); sound.done(); onSay(`${m.name} mode on. New days follow it from now.`); }}>
              <div className="mc-top"><b>{m.name}</b>{mode === m.id && <span className="pill s-building">active</span>}</div>
              <span className="mc-blurb">{m.blurb}</span>
              <span className="mc-bar">{Object.entries(counts).map(([a, v]) => <i key={a} className={`a-${a}`} style={{ width: `${(v / totalMin) * 100}%` }} />)}</span>
            </motion.button>
          );
        })}
      </div>
      <button className="btn glass" disabled={applied} onClick={async () => {
        try { await applyModeToday(todayStr(), mode, nowMinutes()); setApplied(true); sound.whoosh(); onSay(`Done. The rest of today now follows ${modeById(mode).name} mode.`); }
        catch { onSay("I couldn't change today here (storage is blocked in this browser)."); }
      }}>{applied ? 'Applied to the rest of today' : `Apply ${modeById(mode).name} to the rest of today`}</button>
    </>
  );
}

function BudgetSec() {
  const [month, setMonth] = useState(monthKey(todayStr()));
  const [lines, setLines] = useState<BudgetLine[] | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  useEffect(() => {
    setLines(null);
    void (async () => {
      const cur = await getSetting<BudgetLine[] | null>(`budget:${month}`, null);
      if (cur) { setLines(cur); return; }
      const last = await getSetting<BudgetLine[] | null>(`budget:${prevMonth(month)}`, null);
      setLines(carryOver(last));
    })();
  }, [month]);
  const save = (ls: BudgetLine[]) => { setLines(ls); void setSetting(`budget:${month}`, ls); };
  if (!lines) return null;
  const t = totals(lines);
  const set = (id: string, k: 'planned' | 'used', v: string) => save(lines.map((l) => (l.id === id ? { ...l, [k]: Math.max(0, Number(v.replace(/[^\d]/g, '')) || 0) } : l)));
  const label = new Date(`${month}-01T00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const nextMonth = (m: string) => { const [y, mo] = m.split('-').map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`; };
  const left = t.planned - t.used;
  const pctAll = t.planned ? Math.min(1, t.used / t.planned) : 0;
  return (
    <div className="wk2">
      <div className="wk-nav">
        <button className="icon sm" onClick={() => setMonth(prevMonth(month))} aria-label="Previous month">‹</button>
        <button className="wk-label" disabled={month === monthKey(todayStr())} onClick={() => setMonth(monthKey(todayStr()))}>{label}</button>
        <button className="icon sm" onClick={() => setMonth(nextMonth(month))} aria-label="Next month">›</button>
      </div>
      <section className="card2 hero">
        <span className="k">{left >= 0 ? 'Left to use' : 'Over plan by'}</span>
        <b className={`big ${left < 0 ? 'bad' : ''}`}>{kes(Math.abs(left))}</b>
        <span className="k">{kes(t.used)} used of {kes(t.planned)}</span>
        <div className="track"><motion.i className={left < 0 ? 'over' : ''} animate={{ width: `${pctAll * 100}%` }} /></div>
      </section>
      <p className="fine" style={{ margin: '12px 4px' }}>Tap a line to update it. No need to log every spend; a new month copies your plan.</p>
      <div className="list">
        {lines.map((l) => {
          const pct = l.planned ? l.used / l.planned : 0;
          const open = edit === l.id;
          return (
            <div key={l.id} className="bl2">
              <button className="li" onClick={() => { setEdit(open ? null : l.id); sound.pop(); }} aria-expanded={open}>
                <span className="ar2"><span className="ar2-top"><b>{l.name}</b><small className={pct > 1 ? 'bad' : ''}>{l.planned ? `${kes(l.used)} / ${kes(l.planned)}` : 'Set a plan'}</small></span>
                  <span className="ar2-track"><motion.i className={pct > 1 ? 'over' : ''} animate={{ width: `${Math.min(100, pct * 100)}%` }} /></span></span>
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div className="bl2-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                    <div className="row-btns">
                      <label className="fld"><span>Planned (KES)</span><input inputMode="numeric" value={l.planned || ''} placeholder="0" onChange={(e) => set(l.id, 'planned', e.target.value)} /></label>
                      <label className="fld"><span>Used so far</span><input inputMode="numeric" value={l.used || ''} placeholder="0" onChange={(e) => set(l.id, 'used', e.target.value)} /></label>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const SLOTS = ['breakfast', 'lunch', 'dinner'] as const;
function MealsSec() {
  const days = weekDays(todayStr());
  const key = `meals:${days[0]}`;
  const [meals, setMeals] = useState<Meals>({});
  const [day, setDay] = useState(todayStr());
  useEffect(() => { void getSetting<Meals>(key, {}).then(setMeals); }, [key]);
  const upd = (slot: (typeof SLOTS)[number], v: string) => {
    const m = { ...meals, [day]: { ...(meals[day] ?? { breakfast: '', lunch: '', dinner: '' }), [slot]: v } };
    setMeals(m); void setSetting(key, m);
  };
  return (
    <>
      <p className="fine">Plan the week's meals once. Then you know what you're eating, and what to buy.</p>
      <div className="daypick">
        {days.map((d) => (
          <button key={d} className={`dp ${day === d ? 'on' : ''} ${meals[d] && Object.values(meals[d]).some(Boolean) ? 'has' : ''}`} onClick={() => { setDay(d); sound.pop(); }}>
            <span>{prettyDate(d).slice(0, 3)}</span><b>{d.slice(8)}</b>
          </button>
        ))}
      </div>
      <div className="list meals">
        {SLOTS.map((s) => (
          <label key={s} className="meal"><span>{s[0].toUpperCase() + s.slice(1)}</span>
            <input value={meals[day]?.[s] ?? ''} onChange={(e) => upd(s, e.target.value)} placeholder={s === 'breakfast' ? 'e.g. eggs, toast, tea' : s === 'lunch' ? 'e.g. rice & beans' : 'e.g. ugali, sukuma, fish'} />
          </label>
        ))}
      </div>
    </>
  );
}

function DataSec({ onSay }: { onSay: (l: string) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [last, setLast] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  useEffect(() => { void getSetting<string | null>('lastBackupAt', null).then(setLast); }, []);
  const dump = async () => {
    const tables: Record<string, unknown[]> = {};
    for (const t of TABLE_NAMES) tables[t] = await db.table(t).toArray().catch(() => []);
    return JSON.stringify({ app: 'zach-os', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), tables }, null, 1);
  };
  const backup = async () => {
    const txt = await dump();
    const ok = download(`zach-os-backup-${todayStr()}.json`, txt);
    const stamp = new Date().toISOString();
    void setSetting('lastBackupAt', stamp); setLast(stamp);
    setMsg(ok ? 'Backup saved to your downloads.' : (await copy(txt)) ? 'Downloads are blocked here, so the backup was copied to your clipboard.' : 'Couldn’t save or copy here.');
    sound.done(); onSay('Backup done. Your history is safe.');
  };
  const restore = async (f: File) => {
    try {
      const parsed = validateBackup(JSON.parse(await f.text()));
      if (!parsed.ok) { setMsg(parsed.error); return; }
      await db.transaction('rw', TABLE_NAMES.map((t) => db.table(t)), async () => {
        for (const t of TABLE_NAMES) { const rows = parsed.data.tables[t]; if (rows) { await db.table(t).clear(); await db.table(t).bulkPut(rows); } }
      });
      setMsg('Restored. Reloading your data…'); sound.done(); setTimeout(() => location.reload(), 900);
    } catch { setMsg('That file couldn’t be read.'); }
  };
  return (
    <>
      <p className="fine">Everything lives only on this phone. Back up weekly so a cleared browser can't wipe your history.</p>
      <div className="kpis two"><div><span>Last backup</span><b>{last ? new Date(last).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'never'}</b></div>
        <div><span>Stored</span><b>on device</b></div></div>
      <button className="btn primary" onClick={() => void backup()}>Back up now (JSON)</button>
      {!sure ? (
        <button className="btn glass" onClick={() => setSure(true)}>Restore from a backup file</button>
      ) : (
        <div className="err" role="alert">Restoring replaces everything currently on this phone with the backup.
          <div className="row-btns" style={{ marginTop: 8 }}>
            <button className="btn primary" onClick={() => { setSure(false); file.current?.click(); }}>Choose backup file</button>
            <button className="btn glass" onClick={() => setSure(false)}>Cancel</button>
          </div>
        </div>
      )}
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = ''; }} />
      <Reminders />
      <p className="fine">Weekly report export and the fingerprint image are in Your week.</p>
      {msg && <div className="err" role="status">{msg}</div>}
    </>
  );
}

function Reminders() {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [perm, setPerm] = useState(supported ? Notification.permission : 'denied');
  return (
    <div className="bl">
      <div className="bl-top"><b>Home Girl reminders</b><span>{perm === 'granted' ? 'on' : 'off'}</span></div>
      <p className="fine">She'll ping you when a block starts and when breaks end, while the app is open or in the background.
        Reminders with the app fully closed need a small server, planned for a later version.</p>
      {supported && perm !== 'granted' && (
        <button className="btn glass" disabled={perm === 'denied'} onClick={async () => { try { setPerm(await Notification.requestPermission()); } catch { /* ignore */ } }}>
          {perm === 'denied' ? 'Blocked: allow notifications in your browser settings' : 'Turn on reminders'}
        </button>
      )}
      {!supported && <p className="fine">This browser doesn't support reminders. On iPhone, install the app to your Home Screen first.</p>}
    </div>
  );
}
