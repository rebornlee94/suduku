import { describe, it, expect } from 'vitest';
import { solve } from './solver.js';
import type { Grid } from '../types.js';

describe('solver', () => {
  describe('solve', () => {
    it('should solve a simple puzzle', () => {
      // A minimal valid Sudoku puzzle
      const puzzle: Grid = [
        [5, 3, 0, 0, 7, 0, 0, 0, 0],
        [6, 0, 0, 1, 9, 5, 0, 0, 0],
        [0, 9, 8, 0, 0, 0, 0, 6, 0],
        [8, 0, 0, 0, 6, 0, 0, 0, 3],
        [4, 0, 0, 8, 0, 3, 0, 0, 1],
        [7, 0, 0, 0, 2, 0, 0, 0, 6],
        [0, 6, 0, 0, 0, 0, 2, 8, 0],
        [0, 0, 0, 4, 1, 9, 0, 0, 5],
        [0, 0, 0, 0, 8, 0, 0, 7, 9],
      ];

      const solutions = solve(puzzle);

      expect(solutions.length).toBe(1);
      const solution = solutions[0];

      // Verify all cells are filled
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          expect(solution[r][c]).toBeGreaterThan(0);
          expect(solution[r][c]).toBeLessThanOrEqual(9);
        }
      }

      // Verify rows
      for (let r = 0; r < 9; r++) {
        const row = new Set(solution[r]);
        expect(row.size).toBe(9);
        for (let d = 1; d <= 9; d++) {
          expect(row.has(d)).toBe(true);
        }
      }

      // Verify columns
      for (let c = 0; c < 9; c++) {
        const col = new Set<number>();
        for (let r = 0; r < 9; r++) {
          col.add(solution[r][c]);
        }
        expect(col.size).toBe(9);
        for (let d = 1; d <= 9; d++) {
          expect(col.has(d)).toBe(true);
        }
      }

      // Verify 3×3 boxes
      for (let boxRow = 0; boxRow < 3; boxRow++) {
        for (let boxCol = 0; boxCol < 3; boxCol++) {
          const box = new Set<number>();
          for (let r = boxRow * 3; r < boxRow * 3 + 3; r++) {
            for (let c = boxCol * 3; c < boxCol * 3 + 3; c++) {
              box.add(solution[r][c]);
            }
          }
          expect(box.size).toBe(9);
          for (let d = 1; d <= 9; d++) {
            expect(box.has(d)).toBe(true);
          }
        }
      }
    });

    it('should return empty array for unsolvable puzzle', () => {
      // All 9 digits appear in row 0, col 0, and box (0,0) neighbors of cell (0,0).
      // Cell (0,0) is empty, but every digit 1-9 appears in its row/col/box.
      // Row 0: 0,2,3,4,5,6,7,8,9  (has 2-9, missing 1)
      // Col 0: 0,1,x,x,x,x,x,x,x  (has 1)
      // Box (0,0): 0,2,3,1,x,x,x,x,x (has 1,2,3)
      // So cell(0,0) needs 1 (only missing from row), but 1 is in col 0.
      // This means cell(0,0) has 0 candidates => unsolvable.
      const unsolvable: Grid = [
        [0, 2, 3, 4, 5, 6, 7, 8, 9], // row missing 1 at col 0
        [1, 0, 0, 0, 0, 0, 0, 0, 0], // 1 is in col 0, row 1
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
      ];
      // Cell (0,0): row has 2-9 (needs 1), col 0 has 1 already → 0 candidates → unsolvable
      const solutions = solve(unsolvable);
      expect(solutions.length).toBe(0);
    });

    it('should solve an almost-complete puzzle quickly', () => {
      // Leave only one cell empty
      const almostComplete: Grid = [
        [5, 3, 4, 6, 7, 8, 9, 1, 2],
        [6, 7, 2, 1, 9, 5, 3, 4, 8],
        [1, 9, 8, 3, 4, 2, 5, 6, 7],
        [8, 5, 9, 7, 6, 1, 4, 2, 3],
        [4, 2, 6, 8, 5, 3, 7, 9, 1],
        [7, 1, 3, 9, 2, 4, 8, 5, 6],
        [9, 6, 1, 5, 3, 7, 2, 8, 4],
        [2, 8, 7, 4, 1, 9, 6, 3, 5],
        [3, 4, 5, 2, 8, 6, 1, 7, 0], // Last cell is empty
      ];

      const solutions = solve(almostComplete);

      expect(solutions.length).toBe(1);
      const solution = solutions[0];

      // Verify it's complete
      expect(solution[8][8]).toBe(9); // The only missing digit
    });

    it('should respect maxSolutions parameter', () => {
      // A puzzle with multiple solutions (only first row filled, gives many solutions)
      const partial: Grid = [
        [1, 2, 3, 4, 5, 6, 7, 8, 9],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
      ];

      const solutionsUpTo2 = solve(partial, 2);
      expect(solutionsUpTo2.length).toBe(2);

      const solutionsUpTo5 = solve(partial, 5);
      expect(solutionsUpTo5.length).toBe(5);
    });

    it('should return exactly 1 solution for a properly constrained puzzle', () => {
      const puzzle: Grid = [
        [5, 3, 0, 0, 7, 0, 0, 0, 0],
        [6, 0, 0, 1, 9, 5, 0, 0, 0],
        [0, 9, 8, 0, 0, 0, 0, 6, 0],
        [8, 0, 0, 0, 6, 0, 0, 0, 3],
        [4, 0, 0, 8, 0, 3, 0, 0, 1],
        [7, 0, 0, 0, 2, 0, 0, 0, 6],
        [0, 6, 0, 0, 0, 0, 2, 8, 0],
        [0, 0, 0, 4, 1, 9, 0, 0, 5],
        [0, 0, 0, 0, 8, 0, 0, 7, 9],
      ];

      const solutions = solve(puzzle, 2);
      expect(solutions.length).toBe(1);
    });

    it('should preserve given cells in solution', () => {
      const puzzle: Grid = [
        [5, 3, 0, 0, 7, 0, 0, 0, 0],
        [6, 0, 0, 1, 9, 5, 0, 0, 0],
        [0, 9, 8, 0, 0, 0, 0, 6, 0],
        [8, 0, 0, 0, 6, 0, 0, 0, 3],
        [4, 0, 0, 8, 0, 3, 0, 0, 1],
        [7, 0, 0, 0, 2, 0, 0, 0, 6],
        [0, 6, 0, 0, 0, 0, 2, 8, 0],
        [0, 0, 0, 4, 1, 9, 0, 0, 5],
        [0, 0, 0, 0, 8, 0, 0, 7, 9],
      ];

      const solutions = solve(puzzle);
      expect(solutions.length).toBe(1);

      const solution = solutions[0];

      // Verify all given cells are unchanged
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (puzzle[r][c] !== 0) {
            expect(solution[r][c]).toBe(puzzle[r][c]);
          }
        }
      }
    });
  });
});
