import { describe, it, expect } from 'vitest';
import { getCandidates } from './candidateCalculator.js';
import type { Board, CellState } from '../types.js';

/**
 * Helper to create a Board from a Grid-like array of numbers.
 * 0 = empty, 1–9 = given cell
 */
function createBoard(grid: number[][]): Board {
  return grid.map(row =>
    row.map(value => ({
      value,
      isGiven: value !== 0,
      isHint: false,
      isEditable: value === 0,
    }))
  );
}

describe('getCandidates', () => {
  it('returns all digits 1-9 for an empty board cell', () => {
    const board = createBoard([
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ]);

    const candidates = getCandidates(board, 0, 0);
    expect(candidates).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]));
  });

  it('excludes digits present in the same row', () => {
    const board = createBoard([
      [1, 2, 3, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ]);

    const candidates = getCandidates(board, 0, 3);
    expect(candidates).toEqual(new Set([4, 5, 6, 7, 8, 9]));
  });

  it('excludes digits present in the same column', () => {
    const board = createBoard([
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 2, 0, 0, 0, 0, 0],
      [0, 0, 0, 3, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ]);

    const candidates = getCandidates(board, 0, 3);
    expect(candidates).toEqual(new Set([4, 5, 6, 7, 8, 9]));
  });

  it('excludes digits present in the same 3×3 box', () => {
    const board = createBoard([
      [1, 2, 3, 0, 0, 0, 0, 0, 0],
      [4, 5, 6, 0, 0, 0, 0, 0, 0],
      [7, 8, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ]);

    const candidates = getCandidates(board, 2, 2);
    expect(candidates).toEqual(new Set([9]));
  });

  it('excludes digits from row, column, and box simultaneously', () => {
    // Column 0 contains: 1 (r0), 4 (r3), 7 (r6)
    // Row 4 contains: 4, 5, 6 (cols 3-5), 2 (col 0)
    // Box [3-5, 0-2] contains: 4, 7 (rows 3,5 col 0), 5, 8 (rows 3,5 col 1), 6, 9 (rows 3,5 col 2)
    const board = createBoard([
      [1, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [4, 5, 6, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 2, 3, 7, 8, 9, 0],
      [7, 8, 9, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ]);

    // Cell (4, 0):
    // Row 4 has: 2, 3, 7, 8, 9
    // Column 0 has: 1, 4, 7
    // Box [3-5, 0-2] has: 4, 5, 6, 7, 8, 9
    // Combined used: {1, 2, 3, 4, 5, 6, 7, 8, 9} → no candidates
    const candidates = getCandidates(board, 4, 0);
    expect(candidates).toEqual(new Set([]));
  });

  it('returns no candidates when row, column, and box are fully constrained', () => {
    const board = createBoard([
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
      [4, 5, 6, 7, 8, 9, 1, 2, 3],
      [7, 8, 9, 1, 2, 3, 4, 5, 6],
      [2, 3, 4, 5, 6, 7, 8, 9, 1],
      [5, 6, 7, 8, 9, 1, 2, 3, 4],
      [8, 9, 1, 2, 3, 4, 5, 6, 7],
      [3, 4, 5, 6, 7, 8, 9, 1, 2],
      [6, 7, 8, 9, 1, 2, 3, 4, 5],
      [9, 1, 2, 3, 4, 5, 6, 7, 0],
    ]);

    // Last cell (8, 8) should have only one candidate: 8
    const candidates = getCandidates(board, 8, 8);
    expect(candidates).toEqual(new Set([8]));
  });

  it('handles cells in the middle 3×3 box correctly', () => {
    const board = createBoard([
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 1, 2, 3, 0, 0, 0],
      [0, 0, 0, 4, 5, 6, 0, 0, 0],
      [0, 0, 0, 7, 8, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ]);

    // Cell (5, 5) in the middle box [3-5, 3-5]
    const candidates = getCandidates(board, 5, 5);
    expect(candidates).toEqual(new Set([9]));
  });

  it('handles cells in the bottom-right 3×3 box correctly', () => {
    const board = createBoard([
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 2, 3],
      [0, 0, 0, 0, 0, 0, 4, 5, 6],
      [0, 0, 0, 0, 0, 0, 7, 8, 0],
    ]);

    // Cell (8, 8) in the bottom-right box [6-8, 6-8]
    const candidates = getCandidates(board, 8, 8);
    expect(candidates).toEqual(new Set([9]));
  });

  it('handles player-filled and hint cells correctly', () => {
    const board: Board = [
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ].map((row, r) =>
      row.map((value, c) => ({
        value,
        isGiven: false,
        isHint: false,
        isEditable: true,
      }))
    );

    // Add a player-filled cell
    board[0][0] = { value: 5, isGiven: false, isHint: false, isEditable: false };
    // Add a hint cell
    board[0][1] = { value: 7, isGiven: false, isHint: true, isEditable: false };

    // Check candidates for cell in the same row
    const candidates = getCandidates(board, 0, 2);
    expect(candidates).toEqual(new Set([1, 2, 3, 4, 6, 8, 9]));
  });
});
