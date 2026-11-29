import type { Block } from './blocks';
import { BUILD_TEMPLATE, makeDay, markDone, pushBy, skip } from './blocks';
import { AREAS } from './areas';
import { addDays } from './time';
import { type Session, lostMs, start, PRESETS } from './focus';

/** Monday-to-Sunday week containing `date`. */
export function weekDays(date: string): string[] {
  const [y, m, d] = date.split('-').map(Number);
  const dow = (new Date(y, m - 1, d).getDay() + 6) % 7; // Mon = 0
  const mon = addDays(date, -dow);
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}

export interface AreaStat { id: string; name: string; color: string; done: number; planned: number; }
export interface WeekStats {
  days: string[];
  doneMin: number;
  plannedMin: number;
  focusMin: number;
  lostMin: number;
  blocksDone: number;
  blocksTotal: number;
  moved: number;
  areas: AreaStat[];
  reasons: { reason: string; count: number }[];
  perDay: { date: string; done: number }[];
  bestDay?: { date: string; done: number };
  weakest?: AreaStat;
  strongest?: AreaStat;
}

export function weekStats(days: string[], blocks: Block[], sessions: Session[]): WeekStats {
  const inWeek = blocks.filter((b) => days.includes(b.date));
  const work = inWeek.filter((b) => b.areaId !== 'rest');
  const areas: AreaStat[] = AREAS.filter((a) => a.id !== 'rest').map((a) => {
    const bs = work.filter((b) => b.areaId === a.id);
    return { id: a.id, name: a.name, color: a.color, planned: bs.reduce((s, b) => s + b.plannedDuration, 0),
      done: bs.filter((b) => b.status === 'done').reduce((s, b) => s + b.duration, 0) };
  });
  const ss = sessions.filter((s) => days.includes(s.date));
  const counts = new Map<string, number>();
  inWeek.filter((b) => b.status === 'skipped' && b.skipReason && b.skipReason !== 'Moved to tomorrow')
    .forEach((b) => counts.set(b.skipReason!, (counts.get(b.skipReason!) ?? 0) + 1));
  ss.forEach((s) => s.pauses.forEach((p) => { if (p.reason && p.reason !== 'On break') counts.set(p.reason, (counts.get(p.reason) ?? 0) + 1); }));
  const perDay = days.map((d) => ({ date: d, done: work.filter((b) => b.date === d && b.status === 'done').reduce((s, b) => s + b.duration, 0) }));
  const ranked = areas.filter((a) => a.planned >= 60);
  return {
    days,
    doneMin: areas.reduce((s, a) => s + a.done, 0),
    plannedMin: areas.reduce((s, a) => s + a.planned, 0),
    focusMin: Math.round(ss.reduce((s, x) => s + x.focusMs, 0) / 60000),
    lostMin: Math.round(ss.reduce((s, x) => s + lostMs(x, x.startedAt), 0) / 60000),
    blocksDone: work.filter((b) => b.status === 'done').length,
    blocksTotal: work.length,
    moved: inWeek.filter((b) => b.start !== b.plannedStart).length,
    areas,
    reasons: [...counts.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
    perDay,
    bestDay: perDay.reduce<{ date: string; done: number } | undefined>((m, d) => (d.done > (m?.done ?? 0) ? d : m), undefined),
    weakest: [...ranked].sort((a, b) => a.done / a.planned - b.done / b.planned)[0],
    strongest: [...areas].sort((a, b) => b.done - a.done)[0],
  };
}

/** Level per area: every 5 hours of done work is a level. */
export const levelOf = (minutes: number) => ({ level: 1 + Math.floor(minutes / 300), into: (minutes % 300) / 300 });

/** A believable demo week, kept in memory only (never saved). */
export function demoWeek(days: string[]): { blocks: Block[]; sessions: Session[] } {
  const reasons = ['Phone / social', 'Something came up', 'Tired', 'Went out'];
  let r = 7;
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  const blocks: Block[] = [];
  const sessions: Session[] = [];
  days.forEach((d, di) => {
    makeDay(d, BUILD_TEMPLATE).forEach((b, bi) => {
      const x = rnd();
      let nb = b;
      if (x < 0.12) nb = pushBy(b, 90);
      if (x < 0.22 && b.areaId !== 'health') nb = skip(nb, reasons[Math.floor(rnd() * reasons.length)]);
      else if (x < (di === 1 ? 0.97 : 0.8)) nb = markDone(nb);
      if (b.areaId === 'career' && rnd() < 0.5) nb = skip(b, 'Phone / social');
      blocks.push(nb);
      if (bi === 2 && nb.status === 'done') {
        const s = start({ title: b.title, areaId: b.areaId, blockId: b.id, date: d, preset: PRESETS[1] }, 1_000_000 + di);
        sessions.push({ ...s, finished: true, runningSince: null, focusMs: (90 + Math.floor(rnd() * 45)) * 60000,
          pauses: rnd() < 0.6 ? [{ start: 0, end: (8 + Math.floor(rnd() * 20)) * 60000, reason: 'Phone / social' }] : [] });
      }
    });
  });
  return { blocks, sessions };
}

/** Weekly report as Markdown (for notes, LinkedIn drafts or HQ reviews). */
export function weekMarkdown(s: WeekStats, fmt: (m: number) => string, dayName: (d: string) => string): string {
  const lines = [
    `# Week ${s.days[0]} → ${s.days[6]}`,
    '',
    `- Work done: **${fmt(s.doneMin)}** of ${fmt(s.plannedMin)} planned`,
    `- Blocks done: ${s.blocksDone}/${s.blocksTotal} · moved: ${s.moved}`,
    `- Locked-in focus: ${fmt(s.focusMin)} · lost to distractions: ${fmt(s.lostMin)}`,
    s.bestDay ? `- Sharpest day: ${dayName(s.bestDay.date)} (${fmt(s.bestDay.done)})` : '',
    '',
    '## By area',
    '| Area | Done | Planned |',
    '|---|---|---|',
    ...s.areas.map((a) => `| ${a.name} | ${fmt(a.done)} | ${fmt(a.planned)} |`),
    '',
    s.reasons.length ? '## Why blocks were missed' : '',
    ...s.reasons.map((r) => `- ${r.reason}: ${r.count}×`),
    '',
    s.weakest ? `**Next week:** give ${s.weakest.name} a better slot (${Math.round((s.weakest.done / s.weakest.planned) * 100)}% of plan).` : '',
  ];
  return lines.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}
