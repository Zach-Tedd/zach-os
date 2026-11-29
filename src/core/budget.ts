export interface BudgetLine { id: string; name: string; planned: number; used: number; }
export const DEFAULT_BUDGET: BudgetLine[] = [
  { id: 'food', name: 'Food', planned: 0, used: 0 },
  { id: 'transport', name: 'Transport', planned: 0, used: 0 },
  { id: 'data', name: 'Data & airtime', planned: 0, used: 0 },
  { id: 'school', name: 'School', planned: 0, used: 0 },
  { id: 'personal', name: 'Personal', planned: 0, used: 0 },
  { id: 'savings', name: 'Savings', planned: 0, used: 0 },
];
export const monthKey = (date: string) => date.slice(0, 7);
export const prevMonth = (m: string) => { const [y, mo] = m.split('-').map(Number); return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`; };
/** A new month starts with last month's planned amounts and nothing used. */
export const carryOver = (last: BudgetLine[] | null): BudgetLine[] => (last ?? DEFAULT_BUDGET).map((l) => ({ ...l, used: 0 }));
export const kes = (n: number) => `KES ${Math.round(n).toLocaleString('en-KE')}`;
export const totals = (ls: BudgetLine[]) => ls.reduce((t, l) => ({ planned: t.planned + l.planned, used: t.used + l.used }), { planned: 0, used: 0 });

export type Meals = Record<string, { breakfast: string; lunch: string; dinner: string }>;
