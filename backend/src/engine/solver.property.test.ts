import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { generateSolvedGrid } from './puzzleGenerator.js';

// Feature: sudoku-game, Property 1: Generated solution grids are valid Sudoku grids

/**
 * Validates: Requirements 1.1
 *
 * Property 1: For any grid produced by generateSolvedGrid(), every row,
 * every column, and every 3×3 sub-grid must contain each digit 1–9 exactly once.
 */
describe('Property 1: Generated solution grids are valid Sudoku grids', () => {
  const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  function containsAllDigitsOnce(cells: number[]): boolean {
    if (cells.length !== 9) return false;
    const sorted = [...cells].sort((a, b) => a - b);
    return sorted.every((val, idx) => val === DIGITS[idx]);
  }

  it('every row contains digits 1–9 exactly once', () => {
    // Feature: sudoku-game, Property 1: Generated solution grids are valid Sudoku grids
    fc.assert(
      fc.property(
        fc.constant(null).map(() => generateSolvedGrid()),
        (grid) => {
          for (let row = 0; row < 9; row++) {
            if (!containsAllDigitsOnce(grid[row])) return false;
          }
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('every column contains digits 1–9 exactly once', () => {
    // Feature: sudoku-game, Property 1: Generated solution grids are valid Sudoku grids
    fc.assert(
      fc.property(
        fc.constant(null).map(() => generateSolvedGrid()),
        (grid) => {
          for (let col = 0; col < 9; col++) {
            const column = grid.map(row => row[col]);
            if (!containsAllDigitsOnce(column)) return false;
          }
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('every 3×3 sub-grid contains digits 1–9 exactly once', () => {
    // Feature: sudoku-game, Property 1: Generated solution grids are valid Sudoku grids
    fc.assert(
      fc.property(
        fc.constant(null).map(() => generateSolvedGrid()),
        (grid) => {
          for (let boxRow = 0; boxRow < 3; boxRow++) {
            for (let boxCol = 0; boxCol < 3; boxCol++) {
              const cells: number[] = [];
              for (let r = 0; r < 3; r++) {
                for (let c = 0; c < 3; c++) {
                  cells.push(grid[boxRow * 3 + r][boxCol * 3 + c]);
                }
              }
              if (!containsAllDigitsOnce(cells)) return false;
            }
          }
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
