import { fromHHMM } from './time';

export type Status = 'planned' | 'done' | 'skipped';
export interface Block {
  id: string;
  date: string;
  areaId: string;
  title: string;
  start: number;
  duration: number;
  plannedStart: number;
  plannedDuration: number;
  minDuration: number;
  status: Status;
  skipReason?: string;
  goal?: string;
  objectives?: Objective[];
  notes?: string;
}
export interface Objective { id: string; text: string; done: boolean; }
export type Action = 'done' | 'push' | 'shrink' | 'skip' | 'undo' | 'move' | 'edit' | 'create' | 'delete';
export interface LogEntry {
  id?: number;
  blockId: string;
  date: string;
  at: number;
  action: Action;
  before: Partial<Block>;
  after: Partial<Block>;
  reason?: string;
}

export type Tpl = [string, string, string, number, number]; // start, areaId, title, duration, minDuration
/** Build-mode weekday template, 05:00 to 22:00. */
export const BUILD_TEMPLATE: Tpl[] = [
  ['05:00', 'health', 'Workout', 120, 45],
  ['07:00', 'rest', 'Shower, breakfast, set up', 60, 30],
  ['08:00', 'build', 'Deep work: main build', 150, 45],
  ['10:45', 'forzion', 'ForZion: business tasks', 90, 30],
  ['12:30', 'rest', 'Lunch & rest', 60, 30],
  ['13:30', 'class', 'Classwork & assignments', 90, 30],
  ['15:15', 'career', 'Career: drill + applications', 60, 20],
  ['16:30', 'learn', 'Learn: read & study', 45, 20],
  ['17:30', 'build', 'Build: second session', 90, 30],
  ['19:15', 'rest', 'Dinner & free time', 75, 30],
  ['20:45', 'network', 'Network & Learn: talks, meetups, ideas', 45, 15],
  ['21:30', 'rest', 'Wind down & plan tomorrow', 30, 10],
];

let counter = 0;
const uid = (): string => `${Date.now().toString(36)}-${(counter++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function makeDay(date: string, tpl: Tpl[] = BUILD_TEMPLATE): Block[] {
  return tpl.map(([s, areaId, title, duration, minDuration]) => {
    const start = fromHHMM(s);
    return { id: uid(), date, areaId, title, start, duration, plannedStart: start, plannedDuration: duration, minDuration, status: 'planned' };
  });
}

/** A new activity the user adds by hand. */
export function newBlock(date: string, p: { title: string; areaId: string; start: number; duration: number }): Block {
  return { id: uid(), date, areaId: p.areaId, title: p.title, start: p.start, duration: p.duration, plannedStart: p.start,
    plannedDuration: p.duration, minDuration: Math.max(10, Math.round(p.duration / 3 / 5) * 5), status: 'planned' };
}
export const objectiveId = () => uid();
export const objectivesDone = (b: Block) => (b.objectives ?? []).filter((o) => o.done).length;

export const sortBlocks = (bs: Block[]): Block[] => [...bs].sort((a, b) => a.start - b.start);
export const end = (b: Block): number => b.start + b.duration;

/** Pure transitions: each returns the changed block. */
export const markDone = (b: Block): Block => ({ ...b, status: 'done' });
export const pushTo = (b: Block, start: number): Block => ({ ...b, start: Math.max(0, Math.min(start, 1440 - 15)), status: 'planned' });
export const pushBy = (b: Block, minutes: number): Block => pushTo(b, b.start + minutes);
export const shrink = (b: Block): Block => ({ ...b, duration: b.minDuration });
export const skip = (b: Block, reason: string): Block => ({ ...b, status: 'skipped', skipReason: reason });
export const snap = (m: number, step = 15): number => Math.round(m / step) * step;

/** The block that a moved block now collides with (real work first, then rest blocks). */
export function overlapsWith(b: Block, all: Block[]): Block | undefined {
  const hits = all.filter((o) => o.id !== b.id && o.status === 'planned' && o.start < end(b) && b.start < end(o));
  return hits.find((o) => o.areaId !== 'rest') ?? hits[0];
}

export const currentBlock = (bs: Block[], now: number): Block | undefined =>
  bs.find((b) => b.status === 'planned' && b.start <= now && now < end(b));
export const nextBlock = (bs: Block[], now: number): Block | undefined =>
  sortBlocks(bs).find((b) => b.status === 'planned' && b.start > now);

export function dayStats(bs: Block[]) {
  const counted = bs.filter((b) => b.areaId !== 'rest');
  const planned = counted.reduce((s, b) => s + b.plannedDuration, 0);
  const done = counted.filter((b) => b.status === 'done').reduce((s, b) => s + b.duration, 0);
  return { planned, done, pct: planned ? Math.min(1, done / planned) : 0, count: bs.length, doneCount: bs.filter((b) => b.status === 'done').length };
}

export interface Mode { id: string; name: string; blurb: string; tpl: Tpl[]; }
export const MODES: Mode[] = [
  { id: 'build', name: 'Build', blurb: 'Skills and projects lead, with business, career and class in balance.', tpl: BUILD_TEMPLATE },
  { id: 'exam', name: 'Exam', blurb: 'Revision blocks with protected rest. Everything else at its minimum.', tpl: [
    ['05:00', 'health', 'Workout (short)', 60, 30], ['06:15', 'rest', 'Shower & breakfast', 45, 30],
    ['07:00', 'class', 'Revision 1: hardest unit', 120, 45], ['09:15', 'rest', 'Break & walk', 30, 15],
    ['09:45', 'class', 'Revision 2: past papers', 120, 45], ['12:00', 'rest', 'Lunch & rest', 60, 30],
    ['13:00', 'class', 'Revision 3: notes & flashcards', 120, 45], ['15:15', 'career', 'Interview drill (20 min)', 20, 10],
    ['15:45', 'rest', 'Free time', 60, 30], ['17:00', 'class', 'Revision 4: weak spots', 90, 30],
    ['19:00', 'rest', 'Dinner & family', 75, 30], ['20:30', 'learn', 'Light review', 45, 15], ['21:30', 'rest', 'Wind down & plan tomorrow', 30, 10],
  ] },
  { id: 'business', name: 'Business sprint', blurb: 'ForZion first: client work, sales and delivery.', tpl: [
    ['05:00', 'health', 'Workout', 90, 45], ['06:45', 'rest', 'Shower, breakfast, set up', 60, 30],
    ['08:00', 'forzion', 'ForZion: deep client work', 150, 60], ['10:45', 'forzion', 'ForZion: calls & follow-ups', 75, 30],
    ['12:15', 'rest', 'Lunch & rest', 60, 30], ['13:15', 'forzion', 'ForZion: proposals & delivery', 120, 45],
    ['15:30', 'class', 'Classwork (minimum)', 60, 30], ['16:45', 'build', 'Build: light session', 60, 20],
    ['18:00', 'network', 'Network & Learn: meetups, outreach', 60, 20], ['19:15', 'rest', 'Dinner & free time', 75, 30],
    ['20:45', 'learn', 'Learn: business reading', 45, 15], ['21:30', 'rest', 'Wind down & plan tomorrow', 30, 10],
  ] },
  { id: 'jobhunt', name: 'Job hunt', blurb: 'Applications, interview drills and portfolio polish.', tpl: [
    ['05:00', 'health', 'Workout', 90, 45], ['06:45', 'rest', 'Shower, breakfast, set up', 60, 30],
    ['08:00', 'career', 'Career: applications (3–5)', 120, 45], ['10:15', 'career', 'Career: mock interview & drills', 60, 20],
    ['11:30', 'build', 'Portfolio: improve one repo', 90, 30], ['13:00', 'rest', 'Lunch & rest', 60, 30],
    ['14:00', 'class', 'Classwork & assignments', 90, 30], ['15:45', 'forzion', 'ForZion: essentials', 60, 20],
    ['17:00', 'learn', 'Learn: interview topics', 60, 20], ['18:15', 'network', 'Network & Learn: reach out to 2 people', 45, 15],
    ['19:15', 'rest', 'Dinner & free time', 75, 30], ['21:30', 'rest', 'Wind down & plan tomorrow', 30, 10],
  ] },
];
export const modeById = (id: string) => MODES.find((m) => m.id === id) ?? MODES[0];
