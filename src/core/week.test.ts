import { describe, expect, it } from 'vitest';
import { demoWeek, levelOf, weekDays, weekStats } from './week';
import { makeDay, markDone, skip } from './blocks';

describe('week', () => {
  it('runs Monday to Sunday', () => {
    const d = weekDays('2026-11-29'); // a Sunday
    expect(d[0]).toBe('2026-11-23');
    expect(d[6]).toBe('2026-11-29');
  });
  it('totals done vs planned by area and counts reasons', () => {
    const days = weekDays('2026-11-30');
    const b = makeDay(days[0]);
    const blocks = b.map((x, i) => (i === 2 ? markDone(x) : i === 6 ? skip(x, 'Tired') : x));
    const s = weekStats(days, blocks, []);
    expect(s.areas.find((a) => a.id === 'build')!.done).toBe(150);
    expect(s.reasons[0]).toEqual({ reason: 'Tired', count: 1 });
    expect(s.bestDay?.date).toBe(days[0]);
  });
  it('levels every 5 hours', () => {
    expect(levelOf(0).level).toBe(1);
    expect(levelOf(610)).toMatchObject({ level: 3 });
  });
  it('demo week is deterministic and complete', () => {
    const days = weekDays('2026-11-30');
    const a = demoWeek(days);
    expect(a.blocks.length).toBe(84);
    expect(weekStats(days, a.blocks, a.sessions).doneMin).toBe(weekStats(days, demoWeek(days).blocks, demoWeek(days).sessions).doneMin);
  });
});
