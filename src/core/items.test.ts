import { describe, expect, it } from 'vitest';
import { NEXT_STATUS, safeUrl } from './items';
describe('items', () => {
  it('only keeps web links', () => {
    expect(safeUrl('meetup.com/nairobi-ai')).toBe('https://meetup.com/nairobi-ai');
    expect(safeUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeUrl('')).toBeUndefined();
  });
  it('ideas move forward through statuses', () => {
    expect(NEXT_STATUS.idea).toBe('planned');
    expect(NEXT_STATUS.building).toBe('shipped');
  });
});
