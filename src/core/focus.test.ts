import { describe, expect, it } from 'vitest';
import { PRESETS, advance, lostMs, pause, phases, remaining, resume, start, tagPause, totalFocusMs } from './focus';

const T0 = 1_000_000;
const mk = (id = 'p45') => start({ title: 'Build', areaId: 'build', date: '2026-11-30', preset: PRESETS.find((p) => p.id === id)! }, T0);

describe('focus clock', () => {
  it('builds focus/break phases without a trailing break', () => {
    expect(phases(mk())).toEqual(['focus', 'break', 'focus', 'break', 'focus']);
  });
  it('counts down from timestamps, even after a long sleep', () => {
    expect(remaining(mk(), T0 + 10 * 60000)).toBe(35 * 60000);
  });
  it('pausing freezes the clock and records lost time', () => {
    const p = pause(mk(), T0 + 5 * 60000);
    expect(remaining(p, T0 + 50 * 60000)).toBe(40 * 60000);
    const r = tagPause(resume(p, T0 + 8 * 60000), 'Phone / social');
    expect(lostMs(r, T0 + 9 * 60000)).toBe(3 * 60000);
    expect(r.pauses[0].reason).toBe('Phone / social');
  });
  it('advances to a break, then finishes after the last interval', () => {
    let s = mk('p25');
    s = advance(s, T0 + 25 * 60000)!;
    expect(s.phase).toBe(1);
    expect(s.focusMs).toBe(25 * 60000);
    const one = start({ title: 'x', areaId: 'build', date: 'd', preset: PRESETS[2] }, T0);
    const done = advance(one, T0 + 90 * 60000)!;
    expect(done.finished).toBe(true);
    expect(totalFocusMs(done, T0 + 99 * 60000)).toBe(90 * 60000);
  });
});

import { catchUp } from './focus';
describe('catch-up after the phone slept', () => {
  it('chains phases from when each one really ended', () => {
    const s = mk('p25'); // 25 focus, 5 break, ...
    const { session } = catchUp(s, T0 + 32 * 60000); // focus ended at 25, break ended at 30
    expect(session.phase).toBe(2);
    expect(remaining(session, T0 + 32 * 60000)).toBe(23 * 60000);
  });
  it('finishes a session that ended while closed', () => {
    const { session } = catchUp(mk('p25'), T0 + 200 * 60000);
    expect(session.finished).toBe(true);
    expect(session.focusMs).toBe(100 * 60000);
  });
});
