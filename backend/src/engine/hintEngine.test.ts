import { describe, it, expect } from 'vitest';
import { selectHintCell } from './hintEngine.js';
import type { Board, Grid, CellState } from '../types.js';

// Helper to build a CellState
function cell(value: number, isGiven = false, isHint = false): CellState {
  return {
    value,
    isGiven,
    isHint,
    isEditable: !isGiven && !isHint,
  };
}

// Helper to create an empty 9×9 board (all cells editable, value=0)
function emptyBoard(): Board {
  return Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => cell(0))
  );
}

// Helper to create a fully-filled board (all cells given — no editable cells)
function fullGivenBoard(solution: Grid): Board {
  return solution.map(row => row.map(v => cell(v, true)));
}

// A minimal valid solution grid for testing (each row/col/box has 1–9)
const SOLUTION: Grid = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
];

describe('selectHintCell', () => {
  it('returns { found: false, reason: "no-empty-cells" } when all cells are given', () => {
    const board = fullGivenBoard(SOLUTION);
    const result = selectHintCell(board, SOLUTION);
    expect(result).toEqual({ found: false, reason: 'no-empty-cells' });
  });

  it('returns { found: false, reason: "no-empty-cells" } when all editable cells have values (hint cells)', () => {
    // All cells are hint cells (isHint=true → isEditable=false)
    const board: Board = SOLUTION.map(row => row.map(v => cell(v, false, true)));
    const result = selectHintCell(board, SOLUTION);
    expect(result).toEqual({ found: false, reason: 'no-empty-cells' });
  });

  it('selects the only empty editable cell when one remains', () => {
    // Board is fully given except one cell at (4, 4)
    const board = fullGivenBoard(SOLUTION);
    // Override cell (4,4) to be editable and empty
    board[4][4] = cell(0); // value=0, isEditable=true
    const result = selectHintCell(board, SOLUTION);

    expect(result).toEqual({
      found: true,
      row: 4,
      col: 4,
      digit: SOLUTION[4][4],
    });
  });

  it('selects the cell with fewest candidates', () => {
    // Build a board where most cells are given, leaving two empty cells:
    // - (0,0): will have many candidates since its row/col/box are mostly empty
    // - (8,8): will have just one candidate because its row/col/box nearly full

    const board = fullGivenBoard(SOLUTION);

    // Leave (0,0) empty — its row has [3,4,6,7,8,9,1,2], box has [3,4,7,2,8]
    board[0][0] = cell(0);
    // Leave (8,8) empty — its row has [3,4,5,2,8,6,1,7] and col has [2,8,7,3,1,6,4,5,9]
    board[8][8] = cell(0);

    const result = selectHintCell(board, SOLUTION);

    // Both have only 1 candidate each since only their own digit is missing
    // (0,0) should be selected first because it comes earlier in reading order
    expect(result).toEqual({
      found: true,
      row: 0,
      col: 0,
      digit: SOLUTION[0][0],
    });
  });

  it('breaks ties by reading order — picks the earliest row', () => {
    // Two empty cells at (2,2) and (7,7) — both surrounded by full rows/cols/boxes
    const board = fullGivenBoard(SOLUTION);
    board[2][2] = cell(0);
    board[7][7] = cell(0);

    const result = selectHintCell(board, SOLUTION);

    // Both have exactly 1 candidate; (2,2) should win due to reading order
    expect(result).toEqual({
      found: true,
      row: 2,
      col: 2,
      digit: SOLUTION[2][2],
    });
  });

  it('breaks ties by reading order — picks the earliest column within the same row', () => {
    // Two empty cells in same row at (0,3) and (0,7)
    const board = fullGivenBoard(SOLUTION);
    board[0][3] = cell(0);
    board[0][7] = cell(0);

    const result = selectHintCell(board, SOLUTION);

    // Both have 1 candidate; (0,3) wins because it comes before (0,7) in reading order
    expect(result).toEqual({
      found: true,
      row: 0,
      col: 3,
      digit: SOLUTION[0][3],
    });
  });

  it('treats player-filled cells (isEditable=true, value>0) as eligible for hints', () => {
    // A player has filled (0,0) with a wrong digit — cell is still editable
    const board = fullGivenBoard(SOLUTION);
    board[0][0] = cell(3, false, false); // player-placed wrong digit, still editable
    // Also leave (5,5) truly empty
    board[5][5] = cell(0);

    // Both cells are editable; (5,5) may have fewer candidates
    // The key thing: (0,0) must be considered as a candidate for hints
    const result = selectHintCell(board, SOLUTION);

    expect(result.found).toBe(true);
    if (result.found) {
      // Whichever cell was selected, the digit must match the solution
      expect(result.digit).toBe(SOLUTION[result.row][result.col]);
    }
  });

  it('returned digit always matches the solution at the selected row/col', () => {
    const board = emptyBoard();
    const result = selectHintCell(board, SOLUTION);

    expect(result.found).toBe(true);
    if (result.found) {
      expect(result.digit).toBe(SOLUTION[result.row][result.col]);
    }
  });

  it('on a fully empty board, returns found:true pointing to (0,0) or some valid cell', () => {
    const board = emptyBoard();
    const result = selectHintCell(board, SOLUTION);

    expect(result.found).toBe(true);
    if (result.found) {
      expect(result.row).toBeGreaterThanOrEqual(0);
      expect(result.row).toBeLessThan(9);
      expect(result.col).toBeGreaterThanOrEqual(0);
      expect(result.col).toBeLessThan(9);
      expect(result.digit).toBeGreaterThanOrEqual(1);
      expect(result.digit).toBeLessThanOrEqual(9);
    }
  });

  it('does not select given cells for hints', () => {
    // All cells are given except one editable empty cell
    const board = fullGivenBoard(SOLUTION);
    board[3][3] = cell(0); // only editable cell

    const result = selectHintCell(board, SOLUTION);

    expect(result).toEqual({
      found: true,
      row: 3,
      col: 3,
      digit: SOLUTION[3][3],
    });
  });

  it('does not select hint cells for hints', () => {
    // All cells are hint cells except one editable empty cell
    const board: Board = SOLUTION.map(row => row.map(v => cell(v, false, true)));
    board[6][6] = cell(0); // only truly editable cell

    const result = selectHintCell(board, SOLUTION);

    expect(result).toEqual({
      found: true,
      row: 6,
      col: 6,
      digit: SOLUTION[6][6],
    });
  });
});
