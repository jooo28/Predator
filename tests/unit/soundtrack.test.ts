import { describe, expect, it } from 'vitest';
import { overlap } from '@/core/soundtrack';

describe('soundtrack loop', () => {
  it('overlaps by four seconds, less for short tracks, never for an unknown length', () => {
    expect(overlap(400)).toBe(4);
    expect(overlap(8)).toBe(2);
    expect(overlap(NaN)).toBe(0);
    expect(overlap(Infinity)).toBe(0);
  });
});
