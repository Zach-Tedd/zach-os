import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Week } from './Week';
import { More } from './More';
import { Plan } from './Plan';
import { modeById } from '../core/blocks';
import { THEMES, themeById } from '../core/theme';
import { sound } from '../core/feel';
import type { AddKind } from './QuickAdd';

type Page = null | 'week' | 'projects' | 'events' | 'look' | 'mode' | 'budget' | 'meals' | 'data';

interface Props {
  theme: string; onTheme: (id: string) => void; soundOn: boolean; onSound: () => void;
  mode: string; onMode: (id: string) => void; onSay: (l: string) => void; onAdd: (k: AddKind) => void;
}

const TITLES: Record<Exclude<Page, null>, string> = {
  week: 'Your week', projects: 'Projects & ideas', events: 'Events', look: 'Look & sound',
  mode: 'Day template', budget: 'Budget', meals: 'Meals', data: 'Backup & reminders',
};

export function Me(p: Props) {
  const [page, setPage] = useState<Page>(null);
  const go = (pg: Page) => { setPage(pg); sound.pop(); window.scrollTo({ top: 0 }); };

  return (
    <AnimatePresence mode="wait">
      {page === null ? (
        <motion.div key="menu" className="me" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}>
          <header className="t-head"><h1>Me</h1></header>
          <Group items={[
            { id: 'week', label: 'Your week', sub: 'Report, streaks and your Wrapped' },
            { id: 'projects', label: 'Projects & ideas', sub: 'Everything you want to build' },
            { id: 'events', label: 'Events', sub: 'Meetups and things coming up' },
          ]} onGo={go} />
          <Group title="Settings" items={[
            { id: 'mode', label: 'Day template', sub: modeById(p.mode).name },
            { id: 'look', label: 'Look & sound', sub: `${themeById(p.theme).name} · sound ${p.soundOn ? 'on' : 'off'}` },
            { id: 'budget', label: 'Budget', sub: 'Monthly plan in KES' },
            { id: 'meals', label: 'Meals', sub: 'Plan the week' },
            { id: 'data', label: 'Backup & reminders', sub: 'Export, restore, notifications' },
          ]} onGo={go} />
          <p className="fine center">Everything stays on this phone.</p>
        </motion.div>
      ) : (
        <motion.div key={page} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}>
          <header className="t-head sub">
            <button className="back" onClick={() => go(null)} aria-label="Back to Me">‹ Me</button>
            <h1>{TITLES[page]}</h1>
          </header>
          {page === 'week' && <Week />}
          {(page === 'projects' || page === 'events') && <More only={page} theme={p.theme} onTheme={p.onTheme} onAdd={p.onAdd} />}
          {page === 'look' && (
            <div className="list">
              <div className="swatches">
                {THEMES.map((t) => (
                  <button key={t.id} className={`swatch ${p.theme === t.id ? 'on' : ''}`} onClick={() => p.onTheme(t.id)} aria-pressed={p.theme === t.id}>
                    <i style={{ background: t.vars['--bg'] }}><b style={{ background: t.vars['--base-accent'] }} /></i><span>{t.name}</span>
                  </button>
                ))}
              </div>
              <button className="li" onClick={p.onSound}><span>Sounds</span><span className={`toggle ${p.soundOn ? 'on' : ''}`}><i /></span></button>
            </div>
          )}
          {page === 'mode' && <Plan only="mode" mode={p.mode} onMode={p.onMode} onSay={p.onSay} />}
          {page === 'budget' && <Plan only="budget" mode={p.mode} onMode={p.onMode} onSay={p.onSay} />}
          {page === 'meals' && <Plan only="meals" mode={p.mode} onMode={p.onMode} onSay={p.onSay} />}
          {page === 'data' && <Plan only="data" mode={p.mode} onMode={p.onMode} onSay={p.onSay} />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Group({ title, items, onGo }: { title?: string; items: { id: Page; label: string; sub: string }[]; onGo: (p: Page) => void }) {
  return (
    <section className="grp">
      {title && <h2>{title}</h2>}
      <div className="list">
        {items.map((i) => (
          <button key={i.id} className="li" onClick={() => onGo(i.id)}>
            <span><b>{i.label}</b><small>{i.sub}</small></span><span className="chev">›</span>
          </button>
        ))}
      </div>
    </section>
  );
}
