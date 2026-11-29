export interface Theme { id: string; name: string; vars: Record<string, string>; swatch: string[]; }

const dark = { '--bg': '#111214', '--card': '#1B1D20', '--card2': '#16181A', '--sheet': '#17191C', '--track': '#1D1F22', '--chip': '#24272B', '--chip2': '#2A2D31',
  '--line': '#2C2F33', '--line2': '#3A3D42', '--text': '#F2F2EF', '--muted': '#9A9B96', '--soft': '#B8B9B4', '--on': '#111214', '--glass': 'rgba(255,255,255,0.08)', '--scheme': 'dark', '--area-ink': '100%' };

export const THEMES: Theme[] = [
  { id: 'midnight', name: 'Midnight', vars: { ...dark, '--base-accent': '#C6F432' }, swatch: ['#111214', '#C6F432', '#F28DB2'] },
  { id: 'blush', name: 'Blush', swatch: ['#FFE3EE', '#E2457F', '#7A2E52'], vars: {
    '--bg': '#FFE9F1', '--card': '#FFF7FA', '--card2': '#FFDCE8', '--sheet': '#FFF3F7', '--track': '#F7C9D9', '--chip': '#FFD3E2', '--chip2': '#F9BCD1',
    '--line': '#F2B6CB', '--line2': '#E79AB6', '--text': '#3B1527', '--muted': '#8C5871', '--soft': '#6E3A55', '--on': '#FFFFFF', '--glass': 'rgba(59,21,39,0.08)', '--base-accent': '#E2457F', '--scheme': 'light', '--area-ink': '50%' } },
  { id: 'daylight', name: 'Daylight', swatch: ['#F6F5F1', '#17181A', '#5B6CF0'], vars: {
    '--bg': '#F6F5F1', '--card': '#FFFFFF', '--card2': '#EEEDE8', '--sheet': '#FFFFFF', '--track': '#E2E0D9', '--chip': '#E8E6E0', '--chip2': '#DCDAD3',
    '--line': '#DCDAD3', '--line2': '#C9C6BD', '--text': '#17181A', '--muted': '#6E706B', '--soft': '#4C4E4A', '--on': '#FFFFFF', '--glass': 'rgba(23,24,26,0.06)', '--base-accent': '#5B6CF0', '--scheme': 'light', '--area-ink': '50%' } },
  { id: 'ocean', name: 'Ocean', swatch: ['#0B1E2D', '#4FD1C5', '#7AA7F5'], vars: {
    ...dark, '--bg': '#0B1E2D', '--card': '#12293B', '--card2': '#0F2435', '--sheet': '#102638', '--track': '#173247', '--chip': '#1A3850', '--chip2': '#1F415C',
    '--line': '#1F3D54', '--line2': '#2B5170', '--text': '#EAF6FF', '--muted': '#8FB0C6', '--soft': '#B5CEDF', '--on': '#0B1E2D', '--base-accent': '#4FD1C5' } },
  { id: 'sunset', name: 'Sunset', swatch: ['#2A1222', '#FF8A5B', '#FFD166'], vars: {
    ...dark, '--bg': '#24101D', '--card': '#341827', '--card2': '#2D1522', '--sheet': '#311626', '--track': '#3E1E30', '--chip': '#45233A', '--chip2': '#522A44',
    '--line': '#4A2840', '--line2': '#5E3452', '--text': '#FFF1E8', '--muted': '#C79A9E', '--soft': '#E6BFBC', '--on': '#24101D', '--base-accent': '#FF8A5B' } },
];
export const themeById = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES[0];
