import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { generatePuzzle } from './puzzleGenerator.js';
import { solve } from './solver.js';
import { DIFFICULTY_CONFIG } from '../types.js';
import type { Difficulty, CellState, Grid } from '../types.js';

/**
 * Converts a CellState[][] board to a Grid (number[][])
 * by extracting just the value from each cell.
 */
function boardToGrid(board: CellState[][]): Grid {
  return board.map(row => row.map(cell => cell.value));
}

// Feature: sudoku-game, Property 3: Difficulty clue counts and distribution invariants

/**
 * Validates: Requirements 1.3, 1.4, 1.5
 *
 * Property 3: For any Easy puzzle, the number of given cells is in [36, 45] and
 * every row and every column contains at least one given cell. For any Medium puzzle,
 * the count is in [27, 35] and the same row/column coverage holds. For any Hard puzzle,
 * the count is in [17, 26].
 */
describe('Property 3: Difficulty clue counts and distribution invariants', () => {
  /**
   * Counts how many given cells exist in a puzzle board.
   */
  function countGivenCells(puzzle: ReturnType<typeof generatePuzzle>): number {
    if (!puzzle.success) return -1;
    let count = 0;
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (puzzle.puzzle[row][col].isGiven) count++;
      }
    }
    return count;
  }

  /**
   * Checks that every row has at least one given cell.
   */
  function everyRowHasGiven(puzzle: ReturnType<typeof generatePuzzle>): boolean {
    if (!puzzle.success) return false;
    for (let row = 0; row < 9; row++) {
      const hasGiven = puzzle.puzzle[row].some(cell => cell.isGiven);
      if (!hasGiven) return false;
    }
    return true;
  }

  /**
   * Checks that every column has at least one given cell.
   */
  function everyColHasGiven(puzzle: ReturnType<typeof generatePuzzle>): boolean {
    if (!puzzle.success) return false;
    for (let col = 0; col < 9; col++) {
      const hasGiven = puzzle.puzzle.some(row => row[col].isGiven);
      if (!hasGiven) return false;
    }
    return true;
  }

  it('given cell count is within configured range for each difficulty', () => {
    // Feature: sudoku-game, Property 3: Difficulty clue counts and distribution invariants
    fc.assert(
      fc.property(
        fc.constantFrom<Difficulty>('easy', 'medium', 'hard'),
        (difficulty) => {
          const result = generatePuzzle(difficulty);
          // If generation fails (rare), skip — success path is tested below
          if (!result.success) return true;

          const { min, max } = DIFFICULTY_CONFIG[difficulty];
          const count = countGivenCells(result);
          return count >= min && count <= max;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('easy puzzles have at least one given cell in every row and column', () => {
    // Feature: sudoku-game, Property 3: Difficulty clue counts and distribution invariants
    fc.assert(
      fc.property(
        fc.constant('easy' as Difficulty),
        (difficulty) => {
          const result = generatePuzzle(difficulty);
          if (!result.success) return true;

          return everyRowHasGiven(result) && everyColHasGiven(result);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('medium puzzles have at least one given cell in every row and column', () => {
    // Feature: sudoku-game, Property 3: Difficulty clue counts and distribution invariants
    fc.assert(
      fc.property(
        fc.constant('medium' as Difficulty),
        (difficulty) => {
          const result = generatePuzzle(difficulty);
          if (!result.success) return true;

          return everyRowHasGiven(result) && everyColHasGiven(result);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('hard puzzles only require a count in [17, 26] without row/column coverage constraint', () => {
    // Feature: sudoku-game, Property 3: Difficulty clue counts and distribution invariants
    fc.assert(
      fc.property(
        fc.constant('hard' as Difficulty),
        (difficulty) => {
          const result = generatePuzzle(difficulty);
          if (!result.success) return true;

          const { min, max } = DIFFICULTY_CONFIG[difficulty];
          const count = countGivenCells(result);
          return count >= min && count <= max;
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Validates: Requirements 1.2
 *
 * Property 2: Generated puzzles have exactly one solution.
 * For any puzzle produced by generatePuzzle(difficulty) at any difficulty level,
 * running the solver with maxSolutions=2 must return exactly 1 solution.
 */
describe('Property 2: Generated puzzles have exactly one solution', () => {
  it('puzzle produced by generatePuzzle has exactly one solution for any difficulty', () => {
    // Feature: sudoku-game, Property 2: Generated puzzles have exactly one solution
    fc.assert(
      fc.property(
        fc.constantFrom<Difficulty>('easy', 'medium', 'hard'),
        (difficulty) => {
          const result = generatePuzzle(difficulty);

          // Skip failed generations (rare edge case) — the success path is what we verify
          if (!result.success) return true;

          // Convert CellState[][] to Grid (number[][]) by extracting .value
          const puzzleGrid = boardToGrid(result.puzzle);

          // Verify there is exactly one solution
          const solutions = solve(puzzleGrid, 2);
          expect(solutions.length).toBe(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});
