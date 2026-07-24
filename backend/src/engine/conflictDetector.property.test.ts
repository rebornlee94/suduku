import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { getConflictingCells } from './conflictDetector.js';
import type { Board, CellState } from '../types.js';

// Feature: sudoku-game, Property 5: Conflict detection correctness

/**
 * Validates: Requirements 2.3, 2.4
 *
 * Property 5: For any board state, getConflictingCells must return a set that
 * contains a cell if and only if its digit appears more than once in its row,
 * column, or 3×3 box. Specifically:
 *   - A valid (non-conflicting) placement must not add any cell to the conflict set.
 *   - A duplicate placement must add all cells sharing the row/column/box with the duplicate.
 */

// ---------------------------------------------------------------------------
// Board construction helpers
// ---------------------------------------------------------------------------

function makeCell(value: number): CellState {
  return { value, isGiven: false, isHint: false, isEditable: true };
}

function createEmptyBoard(): Board {
  return Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => makeCell(0))
  );
}

/** Deep-clone a board so mutations don't bleed between test iterations. */
function cloneBoard(board: Board): Board {
  return board.map(row => row.map(cell => ({ ...cell })));
}

function setCell(board: Board, row: number, col: number, value: number): void {
  board[row][col] = { ...board[row][col], value };
}

/**
 * Constructs a board from a flat 81-element digit array (0 = empty).
 * Values are placed left-to-right, top-to-bottom.
 */
function boardFromFlat(digits: number[]): Board {
  const board = createEmptyBoard();
  for (let i = 0; i < 81; i++) {
    board[Math.floor(i / 9)][i % 9] = makeCell(digits[i]);
  }
  return board;
}

/** Returns box index (0-8) for a given row/col. */
function boxIndex(row: number, col: number): number {
  return Math.floor(row / 3) * 3 + Math.floor(col / 3);
}

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

/**
 * Generates a valid (conflict-free) partial board by placing each digit at
 * most once per row, column, and box. Strategy: iterate through 9 digits and
 * choose a random subset of cells — one per row, one per column — ensuring
 * no box is duplicated for the same digit.
 *
 * For simplicity we produce "sparse" boards: randomly place N digits (1–9)
 * in random valid positions, skipping any position that would create a conflict.
 */
const validPartialBoardArb: fc.Arbitrary<Board> = fc.integer({ min: 1, max: 9 }).chain(numDigits =>
  fc.tuple(
    ...Array.from({ length: numDigits }, (_, i) =>
      fc.record({
        digit: fc.constant(i + 1),
        // Pick a random row and column for this digit
        row: fc.integer({ min: 0, max: 8 }),
        col: fc.integer({ min: 0, max: 8 }),
      })
    )
  ).map(placements => {
    const board = createEmptyBoard();
    // Track which rows, cols, boxes already have each digit
    const rowHas = new Map<number, Set<number>>();
    const colHas = new Map<number, Set<number>>();
    const boxHas = new Map<number, Set<number>>();

    for (let r = 0; r < 9; r++) rowHas.set(r, new Set());
    for (let c = 0; c < 9; c++) colHas.set(c, new Set());
    for (let b = 0; b < 9; b++) boxHas.set(b, new Set());

    for (const { digit, row, col } of placements) {
      const box = boxIndex(row, col);
      // Only place if no constraint is violated
      if (
        !rowHas.get(row)!.has(digit) &&
        !colHas.get(col)!.has(digit) &&
        !boxHas.get(box)!.has(digit) &&
        board[row][col].value === 0
      ) {
        setCell(board, row, col, digit);
        rowHas.get(row)!.add(digit);
        colHas.get(col)!.add(digit);
        boxHas.get(box)!.add(digit);
      }
      // If the placement would conflict, we simply skip it (board stays valid)
    }

    return board;
  })
);

/**
 * Generates a row conflict: picks a random row, a digit, and two distinct columns,
 * then places the same digit in both cells (other cells stay 0).
 */
const rowConflictArb = fc.record({
  row: fc.integer({ min: 0, max: 8 }),
  digit: fc.integer({ min: 1, max: 9 }),
  col1: fc.integer({ min: 0, max: 7 }),
  col2Offset: fc.integer({ min: 1, max: 8 }),
}).map(({ row, digit, col1, col2Offset }) => {
  const col2 = (col1 + col2Offset) % 9;
  const board = createEmptyBoard();
  setCell(board, row, col1, digit);
  setCell(board, row, col2, digit);
  return { board, row, digit, col1, col2 };
});

/**
 * Generates a column conflict: picks a random col, a digit, and two distinct rows,
 * then places the same digit in both cells.
 */
const colConflictArb = fc.record({
  col: fc.integer({ min: 0, max: 8 }),
  digit: fc.integer({ min: 1, max: 9 }),
  row1: fc.integer({ min: 0, max: 7 }),
  row2Offset: fc.integer({ min: 1, max: 8 }),
}).map(({ col, digit, row1, row2Offset }) => {
  const row2 = (row1 + row2Offset) % 9;
  const board = createEmptyBoard();
  setCell(board, row1, col, digit);
  setCell(board, row2, col, digit);
  return { board, col, digit, row1, row2 };
});

/**
 * Generates a box conflict: picks a box (0-8), a digit, and two distinct cells
 * within that box, then places the same digit in both.
 */
const boxConflictArb = fc.record({
  boxIdx: fc.integer({ min: 0, max: 8 }),
  digit: fc.integer({ min: 1, max: 9 }),
  cellOffset1: fc.integer({ min: 0, max: 8 }),
  cellOffset2: fc.integer({ min: 0, max: 8 }),
}).filter(({ cellOffset1, cellOffset2 }) => cellOffset1 !== cellOffset2)
  .map(({ boxIdx, digit, cellOffset1, cellOffset2 }) => {
    const boxStartRow = Math.floor(boxIdx / 3) * 3;
    const boxStartCol = (boxIdx % 3) * 3;

    const r1 = boxStartRow + Math.floor(cellOffset1 / 3);
    const c1 = boxStartCol + (cellOffset1 % 3);
    const r2 = boxStartRow + Math.floor(cellOffset2 / 3);
    const c2 = boxStartCol + (cellOffset2 % 3);

    const board = createEmptyBoard();
    setCell(board, r1, c1, digit);
    setCell(board, r2, c2, digit);
    return { board, boxIdx, digit, r1, c1, r2, c2 };
  });

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe('Property 5: Conflict detection correctness', () => {
  /**
   * Part A — Valid placement: a board with no duplicate digits in any
   * row, column, or box produces an empty conflict set.
   */
  describe('valid placements produce no conflicts', () => {
    it('a valid partial board has an empty conflict set', () => {
      // Feature: sudoku-game, Property 5: Conflict detection correctness
      fc.assert(
        fc.property(validPartialBoardArb, board => {
          const conflicts = getConflictingCells(board);
          expect(conflicts.size).toBe(0);
        }),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Part B — Duplicate placement: introducing a duplicate in a row flags
   * both (all) cells in that row sharing the duplicate value.
   */
  describe('row duplicate flags all sharing cells', () => {
    it('both cells with the same digit in the same row are flagged', () => {
      // Feature: sudoku-game, Property 5: Conflict detection correctness
      fc.assert(
        fc.property(rowConflictArb, ({ board, row, col1, col2 }) => {
          const conflicts = getConflictingCells(board);
          expect(conflicts.has(`${row},${col1}`)).toBe(true);
          expect(conflicts.has(`${row},${col2}`)).toBe(true);
        }),
        { numRuns: 100 }
      );
    });

    it('no other cell is spuriously flagged when only a row duplicate exists', () => {
      // Feature: sudoku-game, Property 5: Conflict detection correctness
      fc.assert(
        fc.property(rowConflictArb, ({ board, row, digit, col1, col2 }) => {
          const conflicts = getConflictingCells(board);
          // Only cells sharing the row (or col/box if also overlapping) with the duplicate
          // should be flagged. On our minimal board those are exactly the two placed cells.
          for (const key of conflicts) {
            const [r, c] = key.split(',').map(Number);
            // Every flagged cell must have the duplicate digit
            expect(board[r][c].value).toBe(digit);
            // It must be in the conflicting row
            expect(r).toBe(row);
            expect([col1, col2]).toContain(c);
          }
          expect(conflicts.size).toBe(2);
        }),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Part C — Column duplicate flags both cells.
   */
  describe('column duplicate flags all sharing cells', () => {
    it('both cells with the same digit in the same column are flagged', () => {
      // Feature: sudoku-game, Property 5: Conflict detection correctness
      fc.assert(
        fc.property(colConflictArb, ({ board, col, row1, row2 }) => {
          const conflicts = getConflictingCells(board);
          expect(conflicts.has(`${row1},${col}`)).toBe(true);
          expect(conflicts.has(`${row2},${col}`)).toBe(true);
        }),
        { numRuns: 100 }
      );
    });

    it('no other cell is spuriously flagged when only a column duplicate exists', () => {
      // Feature: sudoku-game, Property 5: Conflict detection correctness
      fc.assert(
        fc.property(colConflictArb, ({ board, col, digit, row1, row2 }) => {
          const conflicts = getConflictingCells(board);
          for (const key of conflicts) {
            const [r, c] = key.split(',').map(Number);
            expect(board[r][c].value).toBe(digit);
            expect(c).toBe(col);
            expect([row1, row2]).toContain(r);
          }
          expect(conflicts.size).toBe(2);
        }),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Part D — Box duplicate flags both cells.
   */
  describe('box duplicate flags all sharing cells', () => {
    it('both cells with the same digit in the same 3×3 box are flagged', () => {
      // Feature: sudoku-game, Property 5: Conflict detection correctness
      fc.assert(
        fc.property(boxConflictArb, ({ board, r1, c1, r2, c2 }) => {
          const conflicts = getConflictingCells(board);
          expect(conflicts.has(`${r1},${c1}`)).toBe(true);
          expect(conflicts.has(`${r2},${c2}`)).toBe(true);
        }),
        { numRuns: 100 }
      );
    });

    it('no other cell is spuriously flagged when only a box duplicate exists', () => {
      // Feature: sudoku-game, Property 5: Conflict detection correctness
      fc.assert(
        fc.property(boxConflictArb, ({ board, digit, r1, c1, r2, c2 }) => {
          const conflicts = getConflictingCells(board);
          for (const key of conflicts) {
            const [r, c] = key.split(',').map(Number);
            expect(board[r][c].value).toBe(digit);
            const isFirstCell = r === r1 && c === c1;
            const isSecondCell = r === r2 && c === c2;
            expect(isFirstCell || isSecondCell).toBe(true);
          }
          expect(conflicts.size).toBe(2);
        }),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Part E — Symmetry: the conflict set is symmetric.
   * If cell A is flagged because of cell B, then cell B must also be flagged.
   * This verifies "all cells sharing the row/col/box with the duplicate" are included.
   *
   * We verify this on arbitrary boards by checking: for every flagged cell,
   * at least one other flagged cell shares its row, column, or box with the same digit.
   */
  describe('conflict set symmetry', () => {
    /** Arbitrary that produces boards with any mix of digits (may have conflicts). */
    const anyBoardArb = fc.array(fc.integer({ min: 0, max: 9 }), { minLength: 81, maxLength: 81 })
      .map(boardFromFlat);

    it('every flagged cell has at least one other flagged cell sharing row/col/box with same digit', () => {
      // Feature: sudoku-game, Property 5: Conflict detection correctness
      fc.assert(
        fc.property(anyBoardArb, board => {
          const conflicts = getConflictingCells(board);
          for (const key of conflicts) {
            const [row, col] = key.split(',').map(Number);
            const digit = board[row][col].value;

            // Find at least one other flagged cell that shares row, col, or box AND same digit
            let hasPeer = false;
            for (const otherKey of conflicts) {
              if (otherKey === key) continue;
              const [oRow, oCol] = otherKey.split(',').map(Number);
              const otherDigit = board[oRow][oCol].value;
              if (
                otherDigit === digit &&
                (oRow === row || oCol === col || boxIndex(oRow, oCol) === boxIndex(row, col))
              ) {
                hasPeer = true;
                break;
              }
            }
            expect(hasPeer).toBe(true);
          }
        }),
        { numRuns: 100 }
      );
    });
  });
});
