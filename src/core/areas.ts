export interface Area { id: string; name: string; color: string; }

export const AREAS: Area[] = [
  { id: 'build', name: 'Build & Skills', color: '#C6F432' },
  { id: 'forzion', name: 'ForZion', color: '#F5A97F' },
  { id: 'class', name: 'Classwork', color: '#9D8CF2' },
  { id: 'career', name: 'Career', color: '#7AA7F5' },
  { id: 'learn', name: 'Learn', color: '#E7C66B' },
  { id: 'network', name: 'Network & Learn', color: '#E58BE0' },
  { id: 'health', name: 'Health', color: '#6FD3C7' },
  { id: 'rest', name: 'Rest', color: '#8B8E94' },
];
export const areaById = (id: string): Area => AREAS.find((a) => a.id === id) ?? AREAS[AREAS.length - 1];
