/** Backup format and a strict check before anything is restored. */
export const BACKUP_VERSION = 1;
export interface Backup { app: 'zach-os'; version: number; exportedAt: string; tables: Record<string, unknown[]>; }
const TABLES = ['blocks', 'log', 'settings', 'sessions', 'projects', 'events'] as const;
export type TableName = (typeof TABLES)[number];

export function validateBackup(x: unknown): { ok: true; data: Backup } | { ok: false; error: string } {
  if (!x || typeof x !== 'object') return { ok: false, error: 'Not a backup file.' };
  const b = x as Partial<Backup>;
  if (b.app !== 'zach-os') return { ok: false, error: 'This file isn’t a Zach OS backup.' };
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) return { ok: false, error: 'This backup is from a newer version.' };
  if (!b.tables || typeof b.tables !== 'object') return { ok: false, error: 'The backup has no data.' };
  for (const [k, v] of Object.entries(b.tables)) {
    if (!(TABLES as readonly string[]).includes(k)) return { ok: false, error: `Unknown section "${k}".` };
    if (!Array.isArray(v)) return { ok: false, error: `Section "${k}" is damaged.` };
    if (v.some((r) => !r || typeof r !== 'object')) return { ok: false, error: `Section "${k}" has bad records.` };
  }
  return { ok: true, data: b as Backup };
}
export const TABLE_NAMES = TABLES;
