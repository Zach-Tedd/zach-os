import { AnimatePresence, motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../data/db';
import { type EventItem, type Project, type ProjectStatus, NEXT_STATUS, STATUS_LABEL } from '../core/items';
import { areaById } from '../core/areas';
import { THEMES } from '../core/theme';
import { prettyDate, toHHMM, todayStr } from '../core/time';
import { AreaIcon } from './icons';
import { sound } from '../core/feel';
import type { AddKind } from './QuickAdd';

export type MoreSec = 'projects' | 'events' | 'theme';
const FILTERS: (ProjectStatus | 'all')[] = ['all', 'idea', 'planned', 'building', 'paused', 'shipped'];

interface Props { theme: string; onTheme: (id: string) => void; onAdd: (k: AddKind) => void; startSection?: MoreSec; only?: MoreSec; }

export function More({ theme, onTheme, onAdd, startSection = 'projects', only }: Props) {
  const [sec, setSec] = useState<MoreSec>(only ?? startSection);
  const [filter, setFilter] = useState<ProjectStatus | 'all'>('all');
  const [confirm, setConfirm] = useState<string | null>(null);
  const projects = useLiveQuery(() => db.projects.orderBy('updatedAt').reverse().toArray().catch(() => [] as Project[]), []) ?? [];
  const events = useLiveQuery(() => db.events.orderBy('date').toArray().catch(() => [] as EventItem[]), []) ?? [];
  const today = todayStr();
  const shown = projects.filter((p) => filter === 'all' || p.status === filter);
  const upcoming = events.filter((e) => e.date >= today);
  const past = events.filter((e) => e.date < today).reverse();

  const bump = async (p: Project) => { await db.projects.update(p.id, { status: NEXT_STATUS[p.status], kind: 'project', updatedAt: Date.now() }); sound.pop(); };
  const setStatus = async (p: Project, s: ProjectStatus) => { await db.projects.update(p.id, { status: s, updatedAt: Date.now() }); sound.pop(); };
  const del = async (table: 'projects' | 'events', id: string) => {
    if (confirm !== id) { setConfirm(id); setTimeout(() => setConfirm((c) => (c === id ? null : c)), 3000); return; }
    await db[table].delete(id); setConfirm(null); sound.soft();
  };

  return (
    <div className="more">
      {!only && <div className="seg wide" role="tablist" aria-label="Section">
        {(['projects', 'events', 'theme'] as MoreSec[]).map((s) => (
          <button key={s} role="tab" aria-selected={sec === s} className={sec === s ? 'on' : ''} onClick={() => { setSec(s); sound.pop(); }}>
            {s === 'projects' ? 'Projects & ideas' : s === 'events' ? 'Events' : 'Theme'}
          </button>
        ))}
      </div>}

      <AnimatePresence mode="wait">
        {sec === 'projects' && (
          <motion.div key="p" className="more-sec" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
            <div className="row-btns">
              <button className="btn primary" onClick={() => onAdd('idea')}>+ Idea</button>
              <button className="btn glass" onClick={() => onAdd('project')}>+ Project</button>
            </div>
            <div className="chips small">
              {FILTERS.map((f) => (
                <button key={f} className={`chip ${filter === f ? 'sel' : ''}`} onClick={() => setFilter(f)}>
                  {f === 'all' ? `All · ${projects.length}` : `${STATUS_LABEL[f]} · ${projects.filter((p) => p.status === f).length}`}
                </button>
              ))}
            </div>
            {shown.length === 0 && <div className="empty">Nothing here yet. Got an idea in the shower? Hold the + button and say it.</div>}
            <motion.ul className="plist" layout>
              <AnimatePresence>
                {shown.map((p) => {
                  const a = areaById(p.areaId);
                  return (
                    <motion.li key={p.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                      className={`pcard ${p.kind}`} style={{ ['--area' as string]: a.color }}>
                      <div className="pc-top">
                        <span className="pc-ic"><AreaIcon id={p.areaId} size={16} color={a.color} /></span>
                        <span className="pc-title">{p.title}</span>
                        <span className={`pill s-${p.status}`}>{STATUS_LABEL[p.status]}</span>
                      </div>
                      {p.notes && <p className="pc-notes">{p.notes}</p>}
                      <div className="pc-meta">{a.name} · {p.kind === 'idea' ? 'captured' : 'updated'} {new Date(p.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>
                      <div className="pc-actions">
                        {p.status === 'idea' && <button className="chip" onClick={() => void bump(p)}>Promote to project</button>}
                        {p.status !== 'idea' && p.status !== 'shipped' && <button className="chip" onClick={() => void bump(p)}>→ {STATUS_LABEL[NEXT_STATUS[p.status]]}</button>}
                        {p.status === 'building' && <button className="chip" onClick={() => void setStatus(p, 'paused')}>Pause</button>}
                        <button className={`chip ${confirm === p.id ? 'danger' : ''}`} onClick={() => void del('projects', p.id)}>{confirm === p.id ? 'Tap again to delete' : 'Delete'}</button>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </motion.ul>
          </motion.div>
        )}

        {sec === 'events' && (
          <motion.div key="e" className="more-sec" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
            <button className="btn primary" onClick={() => onAdd('event')}>+ Add a meetup or talk</button>
            <p className="fine">Events show on your Today timeline at their time. Add free talks and meetups as you find them.</p>
            {upcoming.length === 0 && <div className="empty">No upcoming events. Add the next talk or meetup you want to attend.</div>}
            {[{ label: 'Upcoming', list: upcoming }, { label: 'Past', list: past }].filter((g) => g.list.length).map((g) => (
              <div key={g.label}>
                <h3 className="h3">{g.label}</h3>
                <ul className="plist">
                  {g.list.map((e) => (
                    <li key={e.id} className={`ecard ${g.label === 'Past' ? 'past' : ''}`}>
                      <div className="ec-date"><b>{e.date.slice(8)}</b><span>{prettyDate(e.date).split(' ')[0].slice(0, 3)}</span></div>
                      <div className="ec-main">
                        <div className="pc-title">{e.title}</div>
                        <div className="pc-meta">{toHHMM(e.start)}–{toHHMM(e.end)} · {e.format === 'online' ? 'Online' : e.location ?? 'In person'}</div>
                        {e.notes && <p className="pc-notes">{e.notes}</p>}
                        <div className="pc-actions">
                          {e.url && <a className="chip" href={e.url} target="_blank" rel="noopener noreferrer">Open link</a>}
                          <button className={`chip ${confirm === e.id ? 'danger' : ''}`} onClick={() => void del('events', e.id)}>{confirm === e.id ? 'Tap again to delete' : 'Delete'}</button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </motion.div>
        )}

        {sec === 'theme' && (
          <motion.div key="t" className="more-sec" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
            <p className="fine">Pick a look for the whole app. Area colours stay the same so you always know what you're on.</p>
            <div className="themes">
              {THEMES.map((t) => (
                <motion.button key={t.id} whileTap={{ scale: 0.96 }} className={`theme ${theme === t.id ? 'on' : ''}`} onClick={() => { onTheme(t.id); sound.done(); }}
                  style={{ background: t.vars['--bg'], color: t.vars['--text'], borderColor: theme === t.id ? t.vars['--base-accent'] : t.vars['--line'] }}>
                  <span className="th-sw">{t.swatch.map((c) => <i key={c} style={{ background: c }} />)}</span>
                  <span className="th-card" style={{ background: t.vars['--card'] }}><i style={{ background: t.vars['--base-accent'] }} /><i style={{ background: t.vars['--line'] }} /></span>
                  <b>{t.name}</b>{theme === t.id && <small>in use</small>}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
