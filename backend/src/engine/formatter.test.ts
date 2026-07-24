import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { formatTime } from './formatter';

describe('formatTime', () => {
  // --- Unit tests ---

  it('formats zero seconds as "00:00"', () => {
    expect(formatTime(0)).toBe('00:00');
  });

  it('formats seconds below a minute with leading zeros', () => {
    expect(formatTime(5)).toBe('00:05');
    expect(formatTime(9)).toBe('00:09');
    expect(formatTime(59)).toBe('00:59');
  });

  it('formats exactly one minute', () => {
    expect(formatTime(60)).toBe('01:00');
  });

  it('formats mixed minutes and seconds', () => {
    expect(formatTime(65)).toBe('01:05');
    expect(formatTime(303)).toBe('05:03');
    expect(formatTime(3661)).toBe('61:01');
  });

  it('formats large values correctly', () => {
    // 100 hours = 360000 seconds → "6000:00"
    expect(formatTime(360000)).toBe('6000:00');
  });

  it('truncates fractional seconds via floor', () => {
    expect(formatTime(65.9)).toBe('01:05');
    expect(formatTime(59.999)).toBe('00:59');
  });

  // --- Property-based test ---
  // Feature: sudoku-game, Property 13: Timer format is always valid MM:SS

  it('always returns a string matching /^\\d{2,}:\\d{2}$/ with correct values (Property 13)', () => {
    /**
     * Validates: Requirements 5.3
     *
     * For any non-negative integer t, formatTime(t) must:
     * - Match /^\d{2}:\d{2}$/ (or more digits for large minutes)
     * - Have seconds part in [00, 59]
     * - Have minutes part equal to Math.floor(t / 60)
     */
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 359999 }), (t) => {
        const result = formatTime(t);
        // Must contain exactly one colon
        const parts = result.split(':');
        expect(parts).toHaveLength(2);

        const [minPart, secPart] = parts;

        // Both parts must be numeric strings
        expect(/^\d+$/.test(minPart)).toBe(true);
        expect(/^\d+$/.test(secPart)).toBe(true);

        // Seconds part must be exactly 2 digits and in [0, 59]
        expect(secPart).toHaveLength(2);
        const secs = parseInt(secPart, 10);
        expect(secs).toBeGreaterThanOrEqual(0);
        expect(secs).toBeLessThanOrEqual(59);

        // Minutes part must be at least 2 digits
        expect(minPart.length).toBeGreaterThanOrEqual(2);
        const mins = parseInt(minPart, 10);
        expect(mins).toBe(Math.floor(t / 60));
      }),
      { numRuns: 100 }
    );
  });
});
