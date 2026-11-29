export type ProjectStatus = 'idea' | 'planned' | 'building' | 'paused' | 'shipped' | 'dropped';
export interface Project { id: string; kind: 'idea' | 'project'; title: string; notes: string; status: ProjectStatus; areaId: string; createdAt: number; updatedAt: number; }
export interface EventItem { id: string; title: string; url?: string; date: string; start: number; end: number; format: 'online' | 'physical'; location?: string; notes?: string; }

export const STATUS_LABEL: Record<ProjectStatus, string> = { idea: 'Idea', planned: 'Planned', building: 'Building', paused: 'Paused', shipped: 'Shipped', dropped: 'Dropped' };
export const NEXT_STATUS: Record<ProjectStatus, ProjectStatus> = { idea: 'planned', planned: 'building', building: 'shipped', paused: 'building', shipped: 'shipped', dropped: 'idea' };
export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Safe links only: http(s). Anything else is dropped. */
export const safeUrl = (u?: string): string | undefined => {
  if (!u) return undefined;
  const t = u.trim();
  const withProto = /^https?:\/\//i.test(t) ? t : /^[\w-]+(\.[\w-]+)+/.test(t) ? `https://${t}` : '';
  try { const x = new URL(withProto); return x.protocol === 'http:' || x.protocol === 'https:' ? x.href : undefined; } catch { return undefined; }
};
