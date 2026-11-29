/** Simple stroke icons per area (original, inline SVG). */
export const ICON_PATHS: Record<string, string> = {
  build: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  forzion: 'M13 2L4 14h7l-1 8 9-12h-7z',
  class: 'M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5',
  career: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  learn: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z',
  network: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M12 20c0-3 3-5 6-5s4 2 4 5',
  health: 'M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12',
  rest: 'M4 10h13v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3',
};
export function AreaIcon({ id, size = 18, color = 'currentColor' }: { id: string; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICON_PATHS[id] ?? ICON_PATHS.rest} />
    </svg>
  );
}
