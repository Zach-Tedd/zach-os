import { describe, expect, it } from 'vitest';
import { MODES, end, makeDay } from './blocks';
import { carryOver, prevMonth, totals, DEFAULT_BUDGET } from './budget';
import { validateBackup } from './backup';

describe('modes', () => {
  it('every mode fits 05:00–22:00 with no overlaps', () => {
    for (const m of MODES) {
      const d = makeDay('2026-12-01', m.tpl);
      expect(d[0].start).toBe(300);
      expect(end(d[d.length - 1])).toBeLessThanOrEqual(22 * 60);
      for (let i = 1; i < d.length; i++) expect(d[i].start).toBeGreaterThanOrEqual(end(d[i - 1]));
    }
  });
});
describe('budget', () => {
  it('carries planned amounts into a new month and resets used', () => {
    const last = DEFAULT_BUDGET.map((l) => ({ ...l, planned: 1000, used: 700 }));
    const n = carryOver(last);
    expect(totals(n)).toEqual({ planned: 6000, used: 0 });
  });
  it('knows the previous month across a year', () => { expect(prevMonth('2027-01')).toBe('2026-12'); });
});
describe('backup check', () => {
  it('rejects files that are not ours or are damaged', () => {
    expect(validateBackup({ app: 'other' }).ok).toBe(false);
    expect(validateBackup({ app: 'zach-os', version: 1, tables: { blocks: 'x' } }).ok).toBe(false);
    expect(validateBackup({ app: 'zach-os', version: 1, tables: { evil: [] } }).ok).toBe(false);
    expect(validateBackup({ app: 'zach-os', version: 1, tables: { blocks: [{ id: 'a' }] } }).ok).toBe(true);
  });
});
