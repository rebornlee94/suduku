import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { selectHintCell } from './hintEngine.js';
import { getCandidates } from './candidateCalculator.js';
import { generatePuzzle } from './puzzleGenerator.js';
import type { Board, Grid, CellState } from '../types.js';

// Feature: sudoku-game, Property 10: Auto-hint selects the cell with fewest candidates

/**
 * Validates: Requirements 3.2
 *
 * Property 10: For any board state with at least one empty cell and no cell currently selected,
 * the cell chosen by the auto-hint algorithm must have a candidate count less than or equal to
 * the candidate count of every other empty cell. When multiple cells share the minimum candidate
 * count, the cell earliest in reading order (row-major, 0-indexed) must be selected.
 */

/**
 * Deep-copies a Board so mutations in tests don't affect subsequent runs.
 */
function cloneBoard(board: Board): Board {
  return board.map(row =>
    row.map(cell => ({ ...cell }))
  );
}

/**
 * Generates a set of boards with varying player-fill states by producing one
 * puzzle per call and optionally filling some editable cells with correct digits.
 * Returns fc.Arbitrary<{ board: Board; solution: Grid }>.
 */
function makeBoardArbitrary(): fc.Arbitrary<{ board: Board; solution: Grid }> {
  // Generate a puzzle, retrying until success (generatePuzzle rarely fails)
  let puzzleResult = generatePuzzle('easy');
  let attempts = 0;
  while (!puzzleResult.success && attempts < 10) {
    puzzleResult = generatePuzzle('easy');
    attempts++;
  }
  if (!puzzleResult.success) {
    throw new Error('Failed to generate a puzzle after 10 attempts');
  }

  const { puzzle: basePuzzle, solution } = puzzleResult;

  // Collect all editable cell positions
  const editableCells: Array<{ row: number; col: number }> = [];
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (basePuzzle[row][col].isEditable) {
        editableCells.push({ row, col });
      }
    }
  }

  // Use fast-check to choose a subset of cells to fill with correct values.
  // fc.subarray gives us an arbitrary subset of the editable cells.
  return fc.subarray(editableCells, { maxLength: editableCells.length }).map(cellsToFill => {
    const board = cloneBoard(basePuzzle);
    for (const { row, col } of cellsToFill) {
      board[row][col].value = solution[row][col];
    }
    return { board, solution };
  });
}

describe('Property 10: Auto-hint selects the cell with fewest candidates', () => {
  it('selected cell has minimum candidate count among all editable cells', () => {
    // Feature: sudoku-game, Property 10: Auto-hint selects the cell with fewest candidates
    fc.assert(
      fc.property(makeBoardArbitrary(), ({ board, solution }) => {
        const result = selectHintCell(board, solution);

        // If no editable cells remain the hint system correctly returns not-found
        if (!result.found) {
          const hasEditableCell = board.some(row => row.some(cell => cell.isEditable));
          expect(hasEditableCell).toBe(false);
          return true;
        }

        const selectedCandidateCount = getCandidates(board, result.row, result.col).size;

        // The selected cell's candidate count must be ≤ every other editable cell
        for (let row = 0; row < 9; row++) {
          for (let col = 0; col < 9; col++) {
            if (board[row][col].isEditable) {
              const count = getCandidates(board, row, col).size;
              expect(selectedCandidateCount).toBeLessThanOrEqual(count);
            }
          }
        }

        return true;
      }),
      { numRuns: 100 }
    );
  });

  it('when multiple cells share the minimum candidate count, selects the earliest in reading order', () => {
    // Feature: sudoku-game, Property 10: Auto-hint selects the cell with fewest candidates
    fc.assert(
      fc.property(makeBoardArbitrary(), ({ board, solution }) => {
        const result = selectHintCell(board, solution);

        if (!result.found) return true;

        const selectedCandidateCount = getCandidates(board, result.row, result.col).size;

        // Collect all editable cells that share the minimum candidate count, in reading order
        const tiedCells: Array<{ row: number; col: number }> = [];
        for (let row = 0; row < 9; row++) {
          for (let col = 0; col < 9; col++) {
            if (
              board[row][col].isEditable &&
              getCandidates(board, row, col).size === selectedCandidateCount
            ) {
              tiedCells.push({ row, col });
            }
          }
        }

        // The selected cell must be the very first in reading order among ties
        expect(tiedCells.length).toBeGreaterThan(0);
        expect(result.row).toBe(tiedCells[0].row);
        expect(result.col).toBe(tiedCells[0].col);

        return true;
      }),
      { numRuns: 100 }
    );
  });

  it('selected cell returns the correct solution digit', () => {
    // Feature: sudoku-game, Property 10: Auto-hint selects the cell with fewest candidates
    fc.assert(
      fc.property(makeBoardArbitrary(), ({ board, solution }) => {
        const result = selectHintCell(board, solution);

        if (!result.found) return true;

        expect(result.digit).toBe(solution[result.row][result.col]);

        return true;
      }),
      { numRuns: 100 }
    );
  });
});
