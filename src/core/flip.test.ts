import { describe, expect, it } from 'vitest';
import { isFaceDown } from './flip';

describe('isFaceDown', () => {
  it('flat face up is not down', () => expect(isFaceDown(2, 1, false)).toBe(false));
  it('flat face down is down, both signs', () => {
    expect(isFaceDown(178, 3, false)).toBe(true);
    expect(isFaceDown(-176, -2, false)).toBe(true);
  });
  it('holding it up to read is not down', () => expect(isFaceDown(70, 0, false)).toBe(false));
  it('does not flicker near the edge', () => {
    expect(isFaceDown(140, 0, false)).toBe(false); // not yet down
    expect(isFaceDown(140, 0, true)).toBe(true); // stays down until lifted further
    expect(isFaceDown(110, 0, true)).toBe(false); // picked up
  });
  it('on its side is not down', () => expect(isFaceDown(170, 80, false)).toBe(false));
});
