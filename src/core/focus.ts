/** Focus session clock. Time comes from saved timestamps, so it stays right after the phone sleeps. */
export type PhaseKind = 'focus' | 'break';
export interface Preset { id: string; label: string; focus: number; brk: number; intervals: number; }
export const PRESETS: Preset[] = [
  { id: 'p25', label: '25 / 5 × 4', focus: 25, brk: 5, intervals: 4 },
  { id: 'p45', label: '45 / 10 × 3', focus: 45, brk: 10, intervals: 3 },
  { id: 'p90', label: '90 deep', focus: 90, brk: 0, intervals: 1 },
];

export interface Pause { start: number; end?: number; reason?: string; }
export interface Session {
  id: string;
  date: string;
  blockId?: string;
  title: string;
  areaId: string;
  focus: number;
  brk: number;
  intervals: number;
  phase: number; // index into phases()
  phaseElapsed: number; // ms counted before runningSince
  runningSince: number | null; // null = paused
  pauses: Pause[];
  startedAt: number;
  focusMs: number; // completed focus time in finished phases
  finished?: boolean;
}

export const phases = (s: Pick<Session, 'intervals' | 'brk'>): PhaseKind[] => {
  const out: PhaseKind[] = [];
  for (let i = 0; i < s.intervals; i++) { out.push('focus'); if (i < s.intervals - 1 && s.brk > 0) out.push('break'); }
  return out;
};
export const phaseKind = (s: Session): PhaseKind => phases(s)[s.phase] ?? 'focus';
export const phaseMs = (s: Session): number => (phaseKind(s) === 'focus' ? s.focus : s.brk) * 60000;
export const elapsed = (s: Session, now: number): number => s.phaseElapsed + (s.runningSince ? now - s.runningSince : 0);
export const remaining = (s: Session, now: number): number => Math.max(0, phaseMs(s) - elapsed(s, now));
export const focusIndex = (s: Session): number => phases(s).slice(0, s.phase + 1).filter((p) => p === 'focus').length;

export function start(p: { title: string; areaId: string; blockId?: string; date: string; preset: Preset }, now: number): Session {
  return { id: `${now.toString(36)}`, date: p.date, blockId: p.blockId, title: p.title, areaId: p.areaId, focus: p.preset.focus, brk: p.preset.brk,
    intervals: p.preset.intervals, phase: 0, phaseElapsed: 0, runningSince: now, pauses: [], startedAt: now, focusMs: 0 };
}
export const pause = (s: Session, now: number): Session =>
  s.runningSince ? { ...s, phaseElapsed: elapsed(s, now), runningSince: null, pauses: [...s.pauses, { start: now }] } : s;
export const resume = (s: Session, now: number): Session => {
  if (s.runningSince) return s;
  const pauses = s.pauses.map((p, i) => (i === s.pauses.length - 1 && !p.end ? { ...p, end: now } : p));
  return { ...s, runningSince: now, pauses };
};
export const tagPause = (s: Session, reason: string): Session => {
  const i = s.pauses.length - 1;
  if (i < 0) return s;
  return { ...s, pauses: s.pauses.map((p, j) => (j === i ? { ...p, reason } : p)) };
};
/** Move to the next phase when the current one is over. Returns null when nothing changed. */
export function advance(s: Session, now: number): Session | null {
  if (!s.runningSince || remaining(s, now) > 0) return null;
  const doneFocus = phaseKind(s) === 'focus' ? s.focusMs + phaseMs(s) : s.focusMs;
  if (s.phase >= phases(s).length - 1) return { ...s, phaseElapsed: phaseMs(s), runningSince: null, focusMs: doneFocus, finished: true };
  // carry any overflow (e.g. the phone slept past the end) into the next phase
  const overflow = elapsed(s, now) - phaseMs(s);
  return { ...s, phase: s.phase + 1, phaseElapsed: 0, runningSince: now - overflow, focusMs: doneFocus };
}
/** Apply every phase change that is due (several if the app was closed for a while). */
export function catchUp(s: Session, now: number): { session: Session; changed: boolean } {
  let cur = s;
  let changed = false;
  for (let i = 0; i < 20; i++) {
    const n = advance(cur, now);
    if (!n) break;
    cur = n;
    changed = true;
    if (n.finished) break;
  }
  return { session: cur, changed };
}
export const BREAK_REASON = 'On break';
export const totalFocusMs = (s: Session, now: number): number => s.focusMs + (phaseKind(s) === 'focus' && !s.finished ? elapsed(s, now) : 0);
export const lostMs = (s: Session, now: number): number =>
  s.pauses.filter((p) => p.reason !== BREAK_REASON).reduce((t, p) => t + ((p.end ?? now) - p.start), 0);
export const mmss = (ms: number): string => {
  const sec = Math.ceil(ms / 1000);
  const m = Math.floor(sec / 60);
  return `${String(m).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
};
