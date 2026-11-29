import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { AREAS } from '../core/areas';
import { type EventItem, type Project, newId, safeUrl } from '../core/items';
import { fromHHMM, todayStr } from '../core/time';
import { useVoice } from '../core/voice';
import { db } from '../data/db';
import { buzz, sound } from '../core/feel';

export type AddKind = 'idea' | 'project' | 'event';
interface Props { open: AddKind | null; listen?: boolean; onClose: () => void; onSaved: (kind: AddKind, title: string) => void; }

export function QuickAdd({ open, listen, onClose, onSaved }: Props) {
  const [kind, setKind] = useState<AddKind>('idea');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [area, setArea] = useState('build');
  const [date, setDate] = useState(todayStr());
  const [startT, setStartT] = useState('18:00');
  const [endT, setEndT] = useState('20:00');
  const [format, setFormat] = useState<'online' | 'physical'>('online');
  const [url, setUrl] = useState('');
  const [where, setWhere] = useState('');
  const [err, setErr] = useState('');
  const voice = useVoice((t) => { if (!title) setTitle(t); else setNotes((n) => (n ? `${n} ${t}` : t)); buzz(10); });

  useEffect(() => { if (open) { setKind(open); setErr(''); if (open === 'event') setArea('network'); if (listen && voice.supported) voice.start(); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const reset = () => { setTitle(''); setNotes(''); setUrl(''); setWhere(''); };

  const save = async () => {
    const t = title.trim();
    if (!t) { setErr('Give it a name first.'); return; }
    if (kind === 'event' && fromHHMM(endT) <= fromHHMM(startT)) { setErr('The end time should be after the start.'); return; }
    if (kind === 'event' && url.trim() && !safeUrl(url)) { setErr('That link doesn’t look like a web address.'); return; }
    const now = Date.now();
    try {
      if (kind === 'event') {
        const e: EventItem = { id: newId(), title: t, url: safeUrl(url), date, start: fromHHMM(startT), end: fromHHMM(endT), format, location: where.trim() || undefined, notes: notes.trim() || undefined };
        await db.events.put(e);
      } else {
        const p: Project = { id: newId(), kind, title: t, notes: notes.trim(), status: kind === 'idea' ? 'idea' : 'planned', areaId: area, createdAt: now, updatedAt: now };
        await db.projects.put(p);
      }
    } catch { setErr('Couldn’t save here (storage is blocked in this browser).'); return; }
    sound.done();
    onSaved(kind, t);
    reset();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.form className="sheet" onSubmit={(e) => { e.preventDefault(); void save(); }}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 36 }}>
            <div className="grip" />
            <div className="seg wide" role="tablist" aria-label="What to add">
              {(['idea', 'project', 'event'] as AddKind[]).map((k) => (
                <button type="button" key={k} role="tab" aria-selected={kind === k} className={kind === k ? 'on' : ''} onClick={() => { setKind(k); sound.pop(); }}>
                  {k === 'idea' ? 'Idea' : k === 'project' ? 'Project' : 'Event'}
                </button>
              ))}
            </div>
            <div className="voice-row">
              <label className="fld grow"><span>{kind === 'event' ? 'Event name' : kind === 'idea' ? 'Your idea' : 'Project name'}</span>
                <input id="qa-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'event' ? 'e.g. Nairobi AI meetup' : 'Say it or type it'} autoComplete="off" />
              </label>
              <motion.button type="button" className={`mic ${voice.listening ? 'on' : ''}`} onClick={() => (voice.listening ? voice.stop() : voice.start())}
                aria-label={voice.listening ? 'Stop listening' : 'Speak'} disabled={!voice.supported} whileTap={{ scale: 0.9 }}>
                {voice.listening && <motion.span className="mic-ring" animate={{ scale: [1, 1.6], opacity: [0.6, 0] }} transition={{ duration: 1.1, repeat: Infinity }} />}
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              </motion.button>
            </div>
            {!voice.supported && <small className="fine">Voice isn’t available in this browser; typing works everywhere.</small>}
            {voice.listening && <small className="fine">Listening… speak now</small>}
            {kind !== 'event' ? (
              <>
                <label className="fld"><span>Notes</span><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why it matters, first step…" /></label>
                <div className="sh-label">Area</div>
                <div className="chips small">
                  {AREAS.filter((a) => a.id !== 'rest').map((a) => (
                    <button type="button" key={a.id} className={`chip ${area === a.id ? 'sel' : ''}`} style={{ ['--area' as string]: a.color }} onClick={() => setArea(a.id)}>{a.name.split(' ')[0]}</button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="row3">
                  <label className="fld"><span>Date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
                  <label className="fld"><span>Starts</span><input type="time" value={startT} onChange={(e) => setStartT(e.target.value)} /></label>
                  <label className="fld"><span>Ends</span><input type="time" value={endT} onChange={(e) => setEndT(e.target.value)} /></label>
                </div>
                <div className="seg wide">
                  <button type="button" className={format === 'online' ? 'on' : ''} onClick={() => setFormat('online')}>Online</button>
                  <button type="button" className={format === 'physical' ? 'on' : ''} onClick={() => setFormat('physical')}>In person</button>
                </div>
                {format === 'physical'
                  ? <label className="fld"><span>Where</span><input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="e.g. Mt Kenya Innovation Hub, Nyeri" /></label>
                  : <label className="fld"><span>Link</span><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" inputMode="url" /></label>}
                <label className="fld"><span>Notes</span><textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Speakers, who to meet, questions to ask" /></label>
              </>
            )}
            {err && <div className="err" role="alert">{err}</div>}
            <button type="submit" className="btn primary big">Save {kind}</button>
          </motion.form>
        </>
      )}
    </AnimatePresence>
  );
}
