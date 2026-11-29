import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { type Block, type Objective, end, objectiveId } from '../core/blocks';
import { AREAS, areaById } from '../core/areas';
import { fmtDur, fromHHMM, toHHMM } from '../core/time';
import { AreaIcon } from './icons';
import { sound } from '../core/feel';

const REASONS = ['Went out', 'Something came up', 'Tired', 'Called to DSAIL / Hub', 'Other'];
const DURS = [15, 30, 45, 60, 90, 120];
const GUESS: [RegExp, string][] = [
  [/gym|workout|run|walk|swim|stretch|yoga|push|train/i, 'health'], [/lunch|dinner|breakfast|nap|break|rest|shower/i, 'rest'],
  [/class|lecture|assignment|exam|revision|cat\b|lab/i, 'class'], [/read|course|study|learn|tutorial/i, 'learn'],
  [/forzion|client|business|sales|invoice/i, 'forzion'], [/meetup|call|network|coffee with|event/i, 'network'],
  [/cv|apply|application|interview|job/i, 'career'],
];
const guessArea = (t: string) => GUESS.find(([r]) => r.test(t))?.[1];

interface Props {
  block: Block | null;
  creating?: { date: string; start: number } | null;
  onClose: () => void;
  onDone: (b: Block) => void;
  onMove: (b: Block, start: number) => void;
  onTomorrow: (b: Block) => void;
  onShrink: (b: Block) => void;
  onSkip: (b: Block, reason: string) => void;
  onSave: (b: Block, patch: Partial<Block>) => void; // details: goal, objectives, notes, edits
  onCreate: (p: { title: string; areaId: string; start: number; duration: number }) => void;
  onDelete: (b: Block) => void;
}

export function ActivitySheet(p: Props) {
  const open = !!p.block || !!p.creating;
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="scrim" onClick={p.onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div className="sheet" role="dialog" aria-label={p.block?.title ?? 'New activity'}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 36 }}>
            <div className="grip" />
            {p.block ? <Detail {...p} block={p.block} /> : <EditForm title="Add an activity" start={p.creating!.start} onCancel={p.onClose}
              onSubmit={(v) => p.onCreate(v)} />}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Detail(p: Props & { block: Block }) {
  const b = p.block;
  const a = areaById(b.areaId);
  const [mode, setMode] = useState<'view' | 'move' | 'skip' | 'edit'>('view');
  const [goal, setGoal] = useState(b.goal ?? '');
  const [notes, setNotes] = useState(b.notes ?? '');
  const [objs, setObjs] = useState<Objective[]>(b.objectives ?? []);
  const [draft, setDraft] = useState('');
  const [moveT, setMoveT] = useState(toHHMM(b.start + 60));
  const [sure, setSure] = useState(false);
  useEffect(() => { setGoal(b.goal ?? ''); setNotes(b.notes ?? ''); setObjs(b.objectives ?? []); setMode('view'); setSure(false); }, [b.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveObjs = (o: Objective[]) => { setObjs(o); p.onSave(b, { objectives: o }); };
  const addObj = () => { const t = draft.trim(); if (!t) return; saveObjs([...objs, { id: objectiveId(), text: t, done: false }]); setDraft(''); sound.pop(); };

  if (mode === 'edit') {
    return <EditForm title="Edit activity" initial={b} start={b.start} onCancel={() => setMode('view')}
      onSubmit={(v) => { p.onSave(b, { title: v.title, areaId: v.areaId, start: v.start, duration: v.duration }); setMode('view'); }} />;
  }

  return (
    <div className="act" style={{ ['--area' as string]: a.color }}>
      <div className="act-head">
        <span className="act-ic"><AreaIcon id={b.areaId} size={22} color={a.color} /></span>
        <div>
          <div className="act-title">{b.title}</div>
          <div className="act-meta">{toHHMM(b.start)}–{toHHMM(end(b))} · {fmtDur(b.duration)} · {a.name}</div>
        </div>
      </div>

      {mode === 'view' && (
        <>
          <div className="act-main">
            <button className="btn primary" onClick={() => p.onDone(b)} disabled={b.status === 'done'}>{b.status === 'done' ? 'Done ✓' : 'Mark done'}</button>
            <button className="btn glass" onClick={() => setMode('move')}>Move</button>
          </div>

          <label className="fld"><span>Goal <em>optional</em></span>
            <input value={goal} placeholder={b.areaId === 'health' ? 'e.g. Upper body, 45 min' : 'What does done look like?'}
              onChange={(e) => setGoal(e.target.value)} onBlur={() => goal !== (b.goal ?? '') && p.onSave(b, { goal: goal.trim() || undefined })} />
          </label>

          <div className="fld"><span>Objectives <em>optional</em>{objs.length > 0 && ` · ${objs.filter((o) => o.done).length}/${objs.length}`}</span>
            <ul className="objs">
              <AnimatePresence initial={false}>
                {objs.map((o) => (
                  <motion.li key={o.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                    <button className={`obj ${o.done ? 'on' : ''}`} onClick={() => { saveObjs(objs.map((x) => (x.id === o.id ? { ...x, done: !x.done } : x))); sound.pop(); }}
                      aria-pressed={o.done}>
                      <span className="box">{o.done ? '✓' : ''}</span><span className="txt">{o.text}</span>
                    </button>
                    <button className="x" aria-label={`Remove ${o.text}`} onClick={() => saveObjs(objs.filter((x) => x.id !== o.id))}>×</button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <form className="obj-add" onSubmit={(e) => { e.preventDefault(); addObj(); }}>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={b.areaId === 'health' ? 'Add one, e.g. 3 × 15 push-ups' : 'Add an objective'} aria-label="New objective" />
              <button type="submit" className="btn glass" disabled={!draft.trim()}>Add</button>
            </form>
          </div>

          <label className="fld"><span>Notes <em>optional</em></span>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (b.notes ?? '') && p.onSave(b, { notes: notes.trim() || undefined })} />
          </label>

          <div className="act-more">
            <button className="linkbtn" onClick={() => setMode('edit')}>Edit</button>
            <button className="linkbtn" onClick={() => p.onShrink(b)} disabled={b.duration === b.minDuration}>Shorten to {fmtDur(b.minDuration)}</button>
            <button className="linkbtn" onClick={() => setMode('skip')}>Skip</button>
            <button className={`linkbtn ${sure ? 'danger' : ''}`} onClick={() => (sure ? p.onDelete(b) : setSure(true))}>{sure ? 'Tap again to delete' : 'Delete'}</button>
          </div>
        </>
      )}

      {mode === 'move' && (
        <div className="act-sub">
          <div className="chips">
            <button className="chip" onClick={() => p.onMove(b, b.start + 30)}>+30 min</button>
            <button className="chip" onClick={() => p.onMove(b, b.start + 60)}>+1 hour</button>
            <button className="chip" onClick={() => p.onTomorrow(b)}>Tomorrow</button>
          </div>
          <div className="row-btns">
            <label className="fld"><span>Or pick a time</span><input type="time" step={900} value={moveT} onChange={(e) => setMoveT(e.target.value)} /></label>
            <button className="btn primary" onClick={() => p.onMove(b, fromHHMM(moveT))}>Move to {moveT}</button>
          </div>
          <button className="linkbtn" onClick={() => setMode('view')}>← Back</button>
        </div>
      )}

      {mode === 'skip' && (
        <div className="act-sub">
          <p className="fine">Why are you skipping it? This helps your weekly report.</p>
          <div className="chips">{REASONS.map((r) => <button key={r} className="chip" onClick={() => p.onSkip(b, r)}>{r}</button>)}</div>
          <button className="linkbtn" onClick={() => setMode('view')}>← Back</button>
        </div>
      )}
    </div>
  );
}

function EditForm({ title, initial, start, onSubmit, onCancel }: { title: string; initial?: Block; start: number;
  onSubmit: (v: { title: string; areaId: string; start: number; duration: number }) => void; onCancel: () => void }) {
  const [name, setName] = useState(initial?.title ?? '');
  const [area, setArea] = useState(initial?.areaId ?? 'build');
  const [picked, setPicked] = useState(!!initial);
  const [t, setT] = useState(toHHMM(initial?.start ?? start));
  const [dur, setDur] = useState(initial?.duration ?? 60);
  const [err, setErr] = useState('');
  return (
    <form className="act" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) { setErr('Give it a name.'); return; } onSubmit({ title: name.trim(), areaId: area, start: fromHHMM(t), duration: dur }); }}>
      <div className="act-title">{title}</div>
      <label className="fld"><span>What</span><input autoFocus value={name} onChange={(e) => { setName(e.target.value); const g = !picked && guessArea(e.target.value); if (g) setArea(g); }} placeholder="e.g. Gym, Read 20 pages, Client call" /></label>
      <div className="fld"><span>Area</span>
        <div className="chips small">{AREAS.map((a) => (
          <button type="button" key={a.id} className={`chip ${area === a.id ? 'sel' : ''}`} style={{ ['--area' as string]: a.color }} onClick={() => { setArea(a.id); setPicked(true); }}>
            <AreaIcon id={a.id} size={13} color={a.color} /> {a.name.split(' ')[0]}</button>))}
        </div>
      </div>
      <div className="row-btns">
        <label className="fld"><span>Starts</span><input type="time" step={300} value={t} onChange={(e) => setT(e.target.value)} /></label>
        <div className="fld"><span>Length</span>
          <select value={dur} onChange={(e) => setDur(Number(e.target.value))}>{[...new Set([...DURS, dur])].sort((a, b) => a - b).map((d) => <option key={d} value={d}>{fmtDur(d)}</option>)}</select>
        </div>
      </div>
      {err && <div className="err" role="alert">{err}</div>}
      <div className="row-btns">
        <button type="button" className="btn glass" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary">{initial ? 'Save' : 'Add'}</button>
      </div>
    </form>
  );
}
