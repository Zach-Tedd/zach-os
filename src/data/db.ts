import Dexie, { type Table } from 'dexie';
import type { Block, LogEntry } from '../core/blocks';
import type { Session } from '../core/focus';
import type { EventItem, Project } from '../core/items';
import { makeDay, modeById } from '../core/blocks';

class ZachDB extends Dexie {
  blocks!: Table<Block, string>;
  log!: Table<LogEntry, number>;
  settings!: Table<{ key: string; value: unknown }, string>;
  sessions!: Table<Session, string>;
  projects!: Table<Project, string>;
  events!: Table<EventItem, string>;
  constructor() {
    super('zach-os');
    this.version(1).stores({
      blocks: 'id, date, [date+start], areaId, status',
      log: '++id, blockId, date, at, action',
      settings: 'key',
    });
    this.version(2).stores({ sessions: 'id, date, blockId, areaId' });
    this.version(3).stores({ projects: 'id, kind, status, updatedAt', events: 'id, date' });
  }
}
export const db = new ZachDB();

/** Create today's plan from the template the first time a date is opened. */
export async function ensureDay(date: string): Promise<void> {
  const n = await db.blocks.where('date').equals(date).count();
  if (n === 0) {
    const mode = await getSetting('mode', 'build');
    await db.blocks.bulkAdd(makeDay(date, modeById(String(mode)).tpl));
  }
}

/** Switch today's not-yet-started blocks to a mode's template; finished work is kept. */
export async function applyModeToday(date: string, modeId: string, fromMinute: number): Promise<void> {
  const keep = await db.blocks.where('date').equals(date).filter((b) => b.status !== 'planned' || b.start < fromMinute).toArray();
  const drop = await db.blocks.where('date').equals(date).filter((b) => b.status === 'planned' && b.start >= fromMinute).primaryKeys();
  await db.blocks.bulkDelete(drop);
  const fresh = makeDay(date, modeById(modeId).tpl).filter((b) => b.start >= fromMinute && !keep.some((k) => k.start === b.start));
  await db.blocks.bulkAdd(fresh);
}

export async function applyChange(before: Block, after: Block, action: LogEntry['action'], reason?: string): Promise<number> {
  await db.blocks.put(after);
  return db.log.add({ blockId: after.id, date: after.date, at: Date.now(), action, before, after, reason });
}

export async function undo(logId: number): Promise<void> {
  const entry = await db.log.get(logId);
  if (!entry) return;
  const cur = await db.blocks.get(entry.blockId);
  if (!cur) return;
  const restored = { ...cur, ...entry.before } as Block;
  await db.blocks.put(restored);
  if (entry.reason === 'Moved to tomorrow') await db.blocks.delete(`${cur.id}-t`);
  await db.log.add({ blockId: cur.id, date: cur.date, at: Date.now(), action: 'undo', before: cur, after: restored });
}

/** Reject if storage doesn't answer (some embedded browsers freeze IndexedDB). */
export function withTimeout<T>(p: Promise<T>, ms = 2500): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('storage timeout')), ms))]);
}

const LS = 'zach-os:';
export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  try {
    const r = await withTimeout(db.settings.get(key));
    if (r) return r.value as T;
  } catch { /* fall through to the local copy */ }
  try { const v = localStorage.getItem(LS + key); return v == null ? fallback : (JSON.parse(v) as T); } catch { return fallback; }
}
export const setSetting = (key: string, value: unknown) => {
  try { localStorage.setItem(LS + key, JSON.stringify(value)); } catch { /* ignore */ }
  return db.settings.put({ key, value }).catch(() => undefined);
};
