/** Times are minutes since midnight; dates are YYYY-MM-DD strings (local time). */
export const toHHMM = (m: number): string => {
  const h = Math.floor(((m % 1440) + 1440) % 1440 / 60);
  const mm = ((m % 60) + 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};
export const fromHHMM = (s: string): number => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};
export const todayStr = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (date: string, n: number): string => {
  const [y, mo, d] = date.split('-').map(Number);
  return todayStr(new Date(y, mo - 1, d + n));
};
export const nowMinutes = (d = new Date()): number => d.getHours() * 60 + d.getMinutes();
export const fmtDur = (m: number): string => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h && r ? `${h}h ${r}m` : h ? `${h}h` : `${r}m`;
};
export const prettyDate = (date: string): string => {
  const [y, mo, d] = date.split('-').map(Number);
  return new Date(y, mo - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
};
