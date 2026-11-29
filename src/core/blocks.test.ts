import { describe, expect, it } from 'vitest';
import { makeDay, markDone, pushTo, pushBy, shrink, skip, currentBlock, dayStats, snap } from './blocks';

const day = () => makeDay('2026-11-30');

describe('blocks', () => {
  it('makes a full day from 05:00 to 22:00', () => {
    const d = day();
    expect(d[0].start).toBe(300);
    expect(d[d.length - 1].start + d[d.length - 1].duration).toBe(22 * 60);
  });
  it('push keeps the original plan for the report', () => {
    const b = day()[5];
    const p = pushTo(b, 19 * 60);
    expect(p.start).toBe(1140);
    expect(p.plannedStart).toBe(b.plannedStart);
  });
  it('push clamps to the day', () => {
    expect(pushBy(day()[11], 600).start).toBe(1425);
  });
  it('shrink uses the minimum version', () => {
    const b = day()[2];
    expect(shrink(b).duration).toBe(b.minDuration);
  });
  it('skip records the reason', () => {
    expect(skip(day()[3], 'Went out')).toMatchObject({ status: 'skipped', skipReason: 'Went out' });
  });
  it('finds the current block', () => {
    expect(currentBlock(day(), 8 * 60 + 30)?.title).toMatch(/Deep work/);
  });
  it('day stats ignore rest blocks', () => {
    const d = day().map((b, i) => (i === 2 ? markDone(b) : b));
    const s = dayStats(d);
    expect(s.done).toBe(150);
    expect(s.planned).toBeGreaterThan(s.done);
  });
  it('snaps to 15 minutes', () => {
    expect(snap(487)).toBe(480);
  });
});

import { overlapsWith } from './blocks';
describe('overlaps', () => {
  it('spots a pushed block landing on another', () => {
    const d = makeDay('2026-11-30');
    const moved = pushTo(d[5], 19 * 60 + 30); // classwork 19:30–21:00
    expect(overlapsWith(moved, d)?.title).toMatch(/Network/); // real work is flagged before dinner
    expect(overlapsWith(pushTo(d[5], 19 * 60), d.filter((x) => x.areaId === 'rest'))?.title).toMatch(/Dinner/);
  });
});

import { newBlock, objectivesDone } from './blocks';
describe('user activities', () => {
  it('creates an activity with a sensible minimum version', () => {
    const b = newBlock('2026-11-30', { title: 'Gym', areaId: 'health', start: 360, duration: 60 });
    expect(b.minDuration).toBe(20);
    expect(b.plannedStart).toBe(360);
  });
  it('counts finished objectives', () => {
    const b = { ...newBlock('d', { title: 'x', areaId: 'build', start: 0, duration: 30 }), objectives: [{ id: '1', text: 'a', done: true }, { id: '2', text: 'b', done: false }] };
    expect(objectivesDone(b)).toBe(1);
  });
});
