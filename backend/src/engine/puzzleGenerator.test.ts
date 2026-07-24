import { describe, it, expect } from 'vitest';
import { generateSolvedGrid } from './puzzleGenerator.js';

// Helper: checks that an array contains each digit 1–9 exactly once
function isValidGroup(cells: number[]): boolean {
  const sorted = [...cells].sort((a, b) => a - b);
  return sorted.every((v, i) => v === i + 1);
}

describe('generateSolvedGrid', () => {
  it('returns a 9×9 grid', () => {
    const grid = generateSolvedGrid();
    expect(grid).toHaveLength(9);
    for (const row of grid) {
      expect(row).toHaveLength(9);
    }
  });

  it('contains only digits 1–9 (no zeros or out-of-range values)', () => {
    const grid = generateSolvedGrid();
    for (const row of grid) {
      for (const cell of row) {
        expect(cell).toBeGreaterThanOrEqual(1);
        expect(cell).toBeLessThanOrEqual(9);
      }
    }
  });

  it('has each digit 1–9 exactly once in every row', () => {
    const grid = generateSolvedGrid();
    for (let r = 0; r < 9; r++) {
      expect(isValidGroup(grid[r])).toBe(true);
    }
  });

  it('has each digit 1–9 exactly once in every column', () => {
    const grid = generateSolvedGrid();
    for (let c = 0; c < 9; c++) {
      const col = grid.map((row) => row[c]);
      expect(isValidGroup(col)).toBe(true);
    }
  });

  it('has each digit 1–9 exactly once in every 3×3 box', () => {
    const grid = generateSolvedGrid();
    for (let boxRow = 0; boxRow < 9; boxRow += 3) {
      for (let boxCol = 0; boxCol < 9; boxCol += 3) {
        const cells: number[] = [];
        for (let r = boxRow; r < boxRow + 3; r++) {
          for (let c = boxCol; c < boxCol + 3; c++) {
            cells.push(grid[r][c]);
          }
        }
        expect(isValidGroup(cells)).toBe(true);
      }
    }
  });

  it('produces different grids on successive calls (randomization is active)', () => {
    // Run several times; at least two should differ. The probability of all
    // being identical is astronomically small for a correct implementation.
    const grids = Array.from({ length: 5 }, () => generateSolvedGrid());
    const serialized = grids.map((g) => JSON.stringify(g));
    const unique = new Set(serialized);
    expect(unique.size).toBeGreaterThan(1);
  });
});
