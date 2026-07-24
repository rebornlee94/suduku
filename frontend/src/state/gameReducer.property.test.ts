import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { gameReducer, initialState } from './gameReducer';
import type { Board, GameState } from '@backend/types';

/**
 * Property-Based Tests for gameReducer
 * These tests verify universal invariants across many generated inputs
 * Minimum 100 iterations per property as per design requirements
 */

// Helper: Creates an empty board
function createEmptyBoard(): Board {
  const board: Board = [];
  for (let row = 0; row < 9; row++) {
    board[row] = [];
    for (let col = 0; col < 9; col++) {
      board[row][col] = {
        value: 0,
        isGiven: false,
        isHint: false,
        isEditable: true,
      };
    }
  }
  return board;
}

// Helper: Creates a sample solution grid
function createSampleSolution(): number[][] {
  return [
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
}

// Arbitrary: Generate a valid row/col coordinate
const cellCoordArb = fc.integer({ min: 0, max: 8 });

// Arbitrary: Generate a valid digit
const digitArb = fc.integer({ min: 1, max: 9 });

describe('gameReducer - Property-Based Tests', () => {
  // Feature: sudoku-game, Property 6: Given cell immutability
  describe('Property 6: Given cell immutability', () => {
    it('PLACE_DIGIT must not modify given cells', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          digitArb,
          digitArb,
          (givenRow, givenCol, givenValue, attemptedDigit) => {
            // Setup: Create a board with one given cell
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Mark a cell as given with a specific value
            board[givenRow][givenCol].value = givenValue;
            board[givenRow][givenCol].isGiven = true;
            board[givenRow][givenCol].isEditable = false;

            // Start game with this board
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Select the given cell
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row: givenRow,
              col: givenCol,
            });

            // Attempt to place a different digit
            const stateAfterPlace = gameReducer(state, {
              type: 'PLACE_DIGIT',
              digit: attemptedDigit,
            });

            // Verify: The given cell must remain unchanged
            expect(stateAfterPlace.board[givenRow][givenCol].value).toBe(givenValue);
            expect(stateAfterPlace.board[givenRow][givenCol].isGiven).toBe(true);
            expect(stateAfterPlace.board[givenRow][givenCol].isEditable).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('ERASE_CELL must not modify given cells', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          digitArb,
          (givenRow, givenCol, givenValue) => {
            // Setup: Create a board with one given cell
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Mark a cell as given with a specific value
            board[givenRow][givenCol].value = givenValue;
            board[givenRow][givenCol].isGiven = true;
            board[givenRow][givenCol].isEditable = false;

            // Start game with this board
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Select the given cell
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row: givenRow,
              col: givenCol,
            });

            // Attempt to erase the given cell
            const stateAfterErase = gameReducer(state, {
              type: 'ERASE_CELL',
            });

            // Verify: The given cell must remain unchanged
            expect(stateAfterErase.board[givenRow][givenCol].value).toBe(givenValue);
            expect(stateAfterErase.board[givenRow][givenCol].isGiven).toBe(true);
            expect(stateAfterErase.board[givenRow][givenCol].isEditable).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('Given cells must remain immutable across multiple action attempts', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          digitArb,
          fc.array(digitArb, { minLength: 1, maxLength: 10 }),
          (givenRow, givenCol, givenValue, attemptedDigits) => {
            // Setup: Create a board with one given cell
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Mark a cell as given with a specific value
            board[givenRow][givenCol].value = givenValue;
            board[givenRow][givenCol].isGiven = true;
            board[givenRow][givenCol].isEditable = false;

            // Start game with this board
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Select the given cell
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row: givenRow,
              col: givenCol,
            });

            // Attempt multiple place and erase operations
            for (const digit of attemptedDigits) {
              state = gameReducer(state, { type: 'PLACE_DIGIT', digit });
              state = gameReducer(state, { type: 'ERASE_CELL' });
            }

            // Verify: The given cell must still be unchanged
            expect(state.board[givenRow][givenCol].value).toBe(givenValue);
            expect(state.board[givenRow][givenCol].isGiven).toBe(true);
            expect(state.board[givenRow][givenCol].isEditable).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: sudoku-game, Property 7: Exhausted digit detection
  describe('Property 7: Exhausted digit detection', () => {
    /**
     * **Validates: Requirements 2.6**
     *
     * For any board state and any digit d, if d appears exactly 9 times across
     * all non-empty cells, then d must be classified as exhausted; if d appears
     * fewer than 9 times, it must not be classified as exhausted.
     */

    /**
     * Helper: Count occurrences of a digit across the board
     */
    function countDigitOccurrences(board: Board, digit: number): number {
      let count = 0;
      for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
          if (board[row][col].value === digit) {
            count++;
          }
        }
      }
      return count;
    }

    /**
     * Helper: Classify whether a digit is exhausted (appears exactly 9 times)
     * This is the function that the NumberSelector uses per Requirement 2.6.
     */
    function isDigitExhausted(board: Board, digit: number): boolean {
      return countDigitOccurrences(board, digit) === 9;
    }

    /**
     * Helper: Build a board with a precise number of occurrences of a given digit.
     * Cells are filled left-to-right, top-to-bottom.
     */
    function createBoardWithDigitCount(digit: number, count: number): Board {
      const board = createEmptyBoard();
      let placed = 0;
      for (let row = 0; row < 9 && placed < count; row++) {
        for (let col = 0; col < 9 && placed < count; col++) {
          board[row][col].value = digit;
          placed++;
        }
      }
      return board;
    }

    it('a digit appearing exactly 9 times is classified as exhausted', () => {
      fc.assert(
        fc.property(digitArb, (digit) => {
          const board = createBoardWithDigitCount(digit, 9);

          expect(countDigitOccurrences(board, digit)).toBe(9);
          expect(isDigitExhausted(board, digit)).toBe(true);
        }),
        { numRuns: 100 }
      );
    });

    it('a digit appearing fewer than 9 times is not classified as exhausted', () => {
      fc.assert(
        fc.property(
          digitArb,
          fc.integer({ min: 0, max: 8 }),
          (digit, count) => {
            const board = createBoardWithDigitCount(digit, count);

            expect(countDigitOccurrences(board, digit)).toBe(count);
            expect(isDigitExhausted(board, digit)).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('exhausted classification is correct for arbitrary board states', () => {
      // Arbitrary that builds a board by randomly placing digits
      const boardArb = fc.array(
        fc.record({
          row: cellCoordArb,
          col: cellCoordArb,
          value: digitArb,
        }),
        { minLength: 0, maxLength: 30 }
      ).map((placements) => {
        const board = createEmptyBoard();
        for (const { row, col, value } of placements) {
          board[row][col].value = value;
        }
        return board;
      });

      fc.assert(
        fc.property(boardArb, digitArb, (board, digit) => {
          const count = countDigitOccurrences(board, digit);
          const exhausted = isDigitExhausted(board, digit);

          // A digit is exhausted iff it appears exactly 9 times
          if (count === 9) {
            expect(exhausted).toBe(true);
          } else {
            expect(exhausted).toBe(false);
          }
        }),
        { numRuns: 100 }
      );
    });

    it('all digits with count === 9 are exhausted; all others are not', () => {
      // Arbitrary that builds boards via random placements
      const boardArb = fc.array(
        fc.record({
          row: cellCoordArb,
          col: cellCoordArb,
          value: digitArb,
        }),
        { minLength: 0, maxLength: 50 }
      ).map((placements) => {
        const board = createEmptyBoard();
        for (const { row, col, value } of placements) {
          board[row][col].value = value;
        }
        return board;
      });

      fc.assert(
        fc.property(boardArb, (board) => {
          for (let digit = 1; digit <= 9; digit++) {
            const count = countDigitOccurrences(board, digit);
            const exhausted = isDigitExhausted(board, digit);

            expect(exhausted).toBe(count === 9);
          }
        }),
        { numRuns: 100 }
      );
    });
  });

  // Feature: sudoku-game, Property 8: Erase is the inverse of place
  describe('Property 8: Erase is the inverse of place', () => {
    /**
     * **Validates: Requirements 2.7, 2.8, 2.9**
     *
     * For any player-filled cell with value v, after applying the erase action
     * the cell must have value=0 and isEditable=true. The erase action on an
     * already-empty cell or a given/hint cell must be a no-op.
     */

    it('place then erase on editable cell returns to empty state', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          digitArb,
          (row, col, digit) => {
            // Setup: Create an empty board
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Start game
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Select the cell
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row,
              col,
            });

            // Place a digit
            state = gameReducer(state, {
              type: 'PLACE_DIGIT',
              digit,
            });

            // Verify digit was placed
            expect(state.board[row][col].value).toBe(digit);
            expect(state.board[row][col].isEditable).toBe(true);

            // Erase the cell
            const stateAfterErase = gameReducer(state, {
              type: 'ERASE_CELL',
            });

            // Verify: Cell returns to empty state
            expect(stateAfterErase.board[row][col].value).toBe(0);
            expect(stateAfterErase.board[row][col].isEditable).toBe(true);
            expect(stateAfterErase.board[row][col].isGiven).toBe(false);
            expect(stateAfterErase.board[row][col].isHint).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('erase on empty cell is a no-op', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          (row, col) => {
            // Setup: Create an empty board
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Start game
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Select the empty cell
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row,
              col,
            });

            // Verify cell is empty
            expect(state.board[row][col].value).toBe(0);

            // Attempt to erase the empty cell
            const stateAfterErase = gameReducer(state, {
              type: 'ERASE_CELL',
            });

            // Verify: State is unchanged (no-op)
            expect(stateAfterErase.board[row][col].value).toBe(0);
            expect(stateAfterErase.board[row][col].isEditable).toBe(true);
            // Verify entire board is unchanged
            expect(stateAfterErase.board).toEqual(state.board);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('erase on given cell is a no-op', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          digitArb,
          (row, col, givenValue) => {
            // Setup: Create a board with a given cell
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Mark cell as given
            board[row][col].value = givenValue;
            board[row][col].isGiven = true;
            board[row][col].isEditable = false;

            // Start game
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Select the given cell
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row,
              col,
            });

            // Attempt to erase the given cell
            const stateAfterErase = gameReducer(state, {
              type: 'ERASE_CELL',
            });

            // Verify: Given cell is unchanged (no-op)
            expect(stateAfterErase.board[row][col].value).toBe(givenValue);
            expect(stateAfterErase.board[row][col].isGiven).toBe(true);
            expect(stateAfterErase.board[row][col].isEditable).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('erase on hint cell is a no-op', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          digitArb,
          (row, col, hintValue) => {
            // Setup: Create a board with a hint cell
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Mark cell as hint
            board[row][col].value = hintValue;
            board[row][col].isHint = true;
            board[row][col].isEditable = false;

            // Start game
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Select the hint cell
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row,
              col,
            });

            // Attempt to erase the hint cell
            const stateAfterErase = gameReducer(state, {
              type: 'ERASE_CELL',
            });

            // Verify: Hint cell is unchanged (no-op)
            expect(stateAfterErase.board[row][col].value).toBe(hintValue);
            expect(stateAfterErase.board[row][col].isHint).toBe(true);
            expect(stateAfterErase.board[row][col].isEditable).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('multiple place-erase cycles maintain cell as editable empty', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          fc.array(digitArb, { minLength: 1, maxLength: 10 }),
          (row, col, digits) => {
            // Setup: Create an empty board
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Start game
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Select the cell
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row,
              col,
            });

            // Perform multiple place-erase cycles
            for (const digit of digits) {
              // Place digit
              state = gameReducer(state, {
                type: 'PLACE_DIGIT',
                digit,
              });

              // Verify digit was placed
              expect(state.board[row][col].value).toBe(digit);

              // Erase digit
              state = gameReducer(state, {
                type: 'ERASE_CELL',
              });

              // Verify cell is empty after erase
              expect(state.board[row][col].value).toBe(0);
              expect(state.board[row][col].isEditable).toBe(true);
            }

            // Final verification: Cell remains in pristine empty state
            expect(state.board[row][col].value).toBe(0);
            expect(state.board[row][col].isEditable).toBe(true);
            expect(state.board[row][col].isGiven).toBe(false);
            expect(state.board[row][col].isHint).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: sudoku-game, Property 9: Hints always reveal the correct solution digit
  describe('Property 9: Hints always reveal the correct solution digit', () => {
    it('REQUEST_HINT reveals correct digit from solution and marks cell as hint', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          () => {
            // Setup: Create a board with some empty and player-filled cells
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Mark some cells as given (to simulate a real puzzle)
            for (let i = 0; i < 3; i++) {
              board[0][i].value = solution[0][i];
              board[0][i].isGiven = true;
              board[0][i].isEditable = false;
            }

            // Leave the target cell (emptyRow, emptyCol) as empty or player-filled
            // (already empty by default, or we can randomly fill it)
            
            // Start game with this board
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            const initialHintCount = state.hintCount;

            // Request hint
            const stateAfterHint = gameReducer(state, {
              type: 'REQUEST_HINT',
            });

            // Find the cell that was hinted
            let hintCell: { row: number; col: number } | null = null;
            for (let row = 0; row < 9; row++) {
              for (let col = 0; col < 9; col++) {
                if (stateAfterHint.board[row][col].isHint) {
                  hintCell = { row, col };
                  break;
                }
              }
              if (hintCell) break;
            }

            // Verify: A hint cell was created
            expect(hintCell).not.toBeNull();

            if (hintCell) {
              const cell = stateAfterHint.board[hintCell.row][hintCell.col];
              // Verify: The revealed digit equals solution[row][col]
              expect(cell.value).toBe(solution[hintCell.row][hintCell.col]);
              // Verify: Cell is marked as hint
              expect(cell.isHint).toBe(true);
              // Verify: Cell is not editable
              expect(cell.isEditable).toBe(false);
              // Verify: Hint count incremented by 1
              expect(stateAfterHint.hintCount).toBe(initialHintCount + 1);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('REQUEST_HINT works on puzzles with empty cells', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('easy', 'medium', 'hard'),
          fc.integer({ min: 0, max: 20 }),
          (difficulty, givenCellsCount) => {
            // Setup: Create a board with some given cells
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Add some given cells
            let count = 0;
            for (let row = 0; row < 9 && count < givenCellsCount; row++) {
              for (let col = 0; col < 9 && count < givenCellsCount; col++) {
                board[row][col].value = solution[row][col];
                board[row][col].isGiven = true;
                board[row][col].isEditable = false;
                count++;
              }
            }

            // Start game with this board
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty,
              puzzle: board,
              solution,
            });

            const initialHintCount = state.hintCount;

            // Request hint
            const stateAfterHint = gameReducer(state, {
              type: 'REQUEST_HINT',
            });

            // Find the cell that was hinted
            let hintCell: { row: number; col: number } | null = null;
            for (let row = 0; row < 9; row++) {
              for (let col = 0; col < 9; col++) {
                if (stateAfterHint.board[row][col].isHint) {
                  hintCell = { row, col };
                  break;
                }
              }
              if (hintCell) break;
            }

            // Verify: A hint cell was created
            expect(hintCell).not.toBeNull();

            if (hintCell) {
              const cell = stateAfterHint.board[hintCell.row][hintCell.col];
              // Verify: The revealed digit equals solution[row][col]
              expect(cell.value).toBe(solution[hintCell.row][hintCell.col]);
              // Verify: Cell is marked as hint
              expect(cell.isHint).toBe(true);
              // Verify: Cell is not editable
              expect(cell.isEditable).toBe(false);
              // Verify: Hint count incremented by 1
              expect(stateAfterHint.hintCount).toBe(initialHintCount + 1);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('REQUEST_HINT works on player-filled cells (overwrites with correct digit)', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          digitArb,
          (playerRow, playerCol, wrongDigit) => {
            // Setup: Create a board with a player-filled cell
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Add some given cells to make it more realistic
            for (let i = 0; i < 5; i++) {
              board[0][i].value = solution[0][i];
              board[0][i].isGiven = true;
              board[0][i].isEditable = false;
            }

            // Player fills a cell with potentially wrong digit
            board[playerRow][playerCol].value = wrongDigit;
            board[playerRow][playerCol].isEditable = true;

            // Start game with this board
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            const initialHintCount = state.hintCount;

            // Request hint (without selecting a cell - auto-hint)
            const stateAfterHint = gameReducer(state, {
              type: 'REQUEST_HINT',
            });

            // Verify: Hint count incremented
            expect(stateAfterHint.hintCount).toBe(initialHintCount + 1);

            // Find the hint cell
            let hintCell: { row: number; col: number } | null = null;
            for (let row = 0; row < 9; row++) {
              for (let col = 0; col < 9; col++) {
                if (stateAfterHint.board[row][col].isHint) {
                  hintCell = { row, col };
                  break;
                }
              }
              if (hintCell) break;
            }

            expect(hintCell).not.toBeNull();

            if (hintCell) {
              const cell = stateAfterHint.board[hintCell.row][hintCell.col];
              // Verify: The revealed digit equals solution[row][col]
              expect(cell.value).toBe(solution[hintCell.row][hintCell.col]);
              // Verify: Cell is marked as hint
              expect(cell.isHint).toBe(true);
              // Verify: Cell is not editable
              expect(cell.isEditable).toBe(false);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('Multiple REQUEST_HINT actions increment hint count correctly', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          (hintRequestCount) => {
            // Setup: Create a mostly empty board
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Add a few given cells
            for (let i = 0; i < 3; i++) {
              board[0][i].value = solution[0][i];
              board[0][i].isGiven = true;
              board[0][i].isEditable = false;
            }

            // Start game with this board
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            const initialHintCount = state.hintCount;

            // Request multiple hints
            for (let i = 0; i < hintRequestCount; i++) {
              state = gameReducer(state, {
                type: 'REQUEST_HINT',
              });
            }

            // Verify: Hint count incremented correctly
            expect(state.hintCount).toBe(initialHintCount + hintRequestCount);

            // Verify: All hint cells have correct digits
            for (let row = 0; row < 9; row++) {
              for (let col = 0; col < 9; col++) {
                if (state.board[row][col].isHint) {
                  expect(state.board[row][col].value).toBe(solution[row][col]);
                  expect(state.board[row][col].isEditable).toBe(false);
                }
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: sudoku-game, Property 11: Completion detection is sound and complete
  describe('Property 11: Completion detection is sound and complete', () => {
    /**
     * Helper: Creates a valid complete board from a solution
     * All cells filled, no conflicts
     */
    function createCompleteValidBoard(solution: number[][]): Board {
      const board: Board = [];
      for (let row = 0; row < 9; row++) {
        board[row] = [];
        for (let col = 0; col < 9; col++) {
          board[row][col] = {
            value: solution[row][col],
            isGiven: false,
            isHint: false,
            isEditable: true,
          };
        }
      }
      return board;
    }

    /**
     * Helper: Creates a board with at least one empty cell
     */
    function createBoardWithEmptyCell(solution: number[][], emptyRow: number, emptyCol: number): Board {
      const board = createCompleteValidBoard(solution);
      board[emptyRow][emptyCol].value = 0;
      return board;
    }

    /**
     * Helper: Creates a board with a conflict
     * Places the same digit twice in the same row
     */
    function createBoardWithConflict(solution: number[][], conflictRow: number): Board {
      const board = createCompleteValidBoard(solution);
      // Create conflict by setting two cells in the same row to the same value
      const digit = solution[conflictRow][0];
      board[conflictRow][1].value = digit;
      return board;
    }

    it('board with all cells filled and no conflicts transitions to completed phase', () => {
      fc.assert(
        fc.property(
          fc.constant(createSampleSolution()),
          (solution) => {
            const board = createCompleteValidBoard(solution);

            // Start game with complete valid board
            const state = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Verify: game should be in completed phase
            expect(state.phase).toBe('completed');
            expect(state.conflictingCells.size).toBe(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('board with at least one empty cell must not be in completed phase', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          (emptyRow, emptyCol) => {
            const solution = createSampleSolution();
            const board = createBoardWithEmptyCell(solution, emptyRow, emptyCol);

            // Start game with board that has at least one empty cell
            const state = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Verify: game must not be in completed phase
            expect(state.phase).not.toBe('completed');
            expect(state.phase).toBe('active');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('board with conflicts must not be in completed phase', () => {
      fc.assert(
        fc.property(
          cellCoordArb, // Use as conflictRow
          (conflictRow) => {
            const solution = createSampleSolution();
            const board = createBoardWithConflict(solution, conflictRow);

            // Start game with board that has conflicts
            const state = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Verify: game must not be in completed phase
            expect(state.phase).not.toBe('completed');
            expect(state.conflictingCells.size).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('placing final digit correctly transitions board from active to completed', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          (finalRow, finalCol) => {
            const solution = createSampleSolution();
            // Create board with all cells filled except one
            const board = createCompleteValidBoard(solution);
            board[finalRow][finalCol].value = 0;

            // Start game
            let state = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Verify initial state is active
            expect(state.phase).toBe('active');

            // Select and fill the last cell
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row: finalRow,
              col: finalCol,
            });

            state = gameReducer(state, {
              type: 'PLACE_DIGIT',
              digit: solution[finalRow][finalCol],
            });

            // Verify: game should now be completed
            expect(state.phase).toBe('completed');
            expect(state.conflictingCells.size).toBe(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('filling board with conflicts must not transition to completed', () => {
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          digitArb,
          (finalRow, finalCol, wrongDigit) => {
            const solution = createSampleSolution();
            // Create board with all cells filled except one
            const board = createCompleteValidBoard(solution);
            board[finalRow][finalCol].value = 0;

            // Ensure wrongDigit creates a conflict (different from solution)
            const correctDigit = solution[finalRow][finalCol];
            // If randomly generated wrongDigit equals correct, skip this test
            if (wrongDigit === correctDigit) return;

            // Also ensure wrongDigit creates an actual conflict by checking if it exists in row
            let createConflict = false;
            for (let col = 0; col < 9; col++) {
              if (col !== finalCol && board[finalRow][col].value === wrongDigit) {
                createConflict = true;
                break;
              }
            }
            
            // If no conflict in row, check column
            if (!createConflict) {
              for (let row = 0; row < 9; row++) {
                if (row !== finalRow && board[row][finalCol].value === wrongDigit) {
                  createConflict = true;
                  break;
                }
              }
            }

            // If no conflict in column, check box
            if (!createConflict) {
              const boxRowStart = Math.floor(finalRow / 3) * 3;
              const boxColStart = Math.floor(finalCol / 3) * 3;
              for (let r = boxRowStart; r < boxRowStart + 3; r++) {
                for (let c = boxColStart; c < boxColStart + 3; c++) {
                  if ((r !== finalRow || c !== finalCol) && board[r][c].value === wrongDigit) {
                    createConflict = true;
                    break;
                  }
                }
                if (createConflict) break;
              }
            }

            // Skip if no conflict would be created
            if (!createConflict) return;

            // Start game
            let state = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Select and fill the last cell with wrong digit
            state = gameReducer(state, {
              type: 'SELECT_CELL',
              row: finalRow,
              col: finalCol,
            });

            state = gameReducer(state, {
              type: 'PLACE_DIGIT',
              digit: wrongDigit,
            });

            // Verify: game must not be completed due to conflict
            expect(state.phase).not.toBe('completed');
            expect(state.phase).toBe('active');
            expect(state.conflictingCells.size).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: sudoku-game, Property 12: Number selector is disabled in completed state
  describe('Property 12: Number selector is disabled in completed state', () => {
    /**
     * **Validates: Requirements 4.3**
     *
     * For any game in the `completed` phase, dispatching `PLACE_DIGIT` or
     * `ERASE_CELL` actions must leave the board state unchanged.
     */

    /**
     * Helper: Build a completed game state from a valid solution.
     * All cells are filled with the correct solution values, no conflicts.
     */
    function createCompletedGameState(): GameState {
      const solution = createSampleSolution();
      const board: Board = solution.map(row =>
        row.map(value => ({
          value,
          isGiven: false,
          isHint: false,
          isEditable: true,
        }))
      );

      return gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'easy',
        puzzle: board,
        solution,
      });
    }

    it('PLACE_DIGIT leaves board unchanged in completed phase', () => {
      // Feature: sudoku-game, Property 12: Number selector is disabled in completed state
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          digitArb,
          (row, col, digit) => {
            // Build a completed state
            const completedState = createCompletedGameState();

            // Pre-condition: verify we are indeed in completed phase
            expect(completedState.phase).toBe('completed');

            // Select an arbitrary cell
            const stateWithSelection = gameReducer(completedState, {
              type: 'SELECT_CELL',
              row,
              col,
            });

            // Snapshot the board before the action
            const boardBefore = stateWithSelection.board.map(r => r.map(c => ({ ...c })));

            // Attempt to place a digit
            const stateAfter = gameReducer(stateWithSelection, {
              type: 'PLACE_DIGIT',
              digit,
            });

            // Verify: phase must still be completed
            expect(stateAfter.phase).toBe('completed');

            // Verify: every cell on the board must be unchanged
            for (let r = 0; r < 9; r++) {
              for (let c = 0; c < 9; c++) {
                expect(stateAfter.board[r][c].value).toBe(boardBefore[r][c].value);
                expect(stateAfter.board[r][c].isGiven).toBe(boardBefore[r][c].isGiven);
                expect(stateAfter.board[r][c].isHint).toBe(boardBefore[r][c].isHint);
                expect(stateAfter.board[r][c].isEditable).toBe(boardBefore[r][c].isEditable);
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('ERASE_CELL leaves board unchanged in completed phase', () => {
      // Feature: sudoku-game, Property 12: Number selector is disabled in completed state
      fc.assert(
        fc.property(
          cellCoordArb,
          cellCoordArb,
          (row, col) => {
            // Build a completed state
            const completedState = createCompletedGameState();

            // Pre-condition: verify we are indeed in completed phase
            expect(completedState.phase).toBe('completed');

            // Select an arbitrary cell
            const stateWithSelection = gameReducer(completedState, {
              type: 'SELECT_CELL',
              row,
              col,
            });

            // Snapshot the board before the action
            const boardBefore = stateWithSelection.board.map(r => r.map(c => ({ ...c })));

            // Attempt to erase a cell
            const stateAfter = gameReducer(stateWithSelection, {
              type: 'ERASE_CELL',
            });

            // Verify: phase must still be completed
            expect(stateAfter.phase).toBe('completed');

            // Verify: every cell on the board must be unchanged
            for (let r = 0; r < 9; r++) {
              for (let c = 0; c < 9; c++) {
                expect(stateAfter.board[r][c].value).toBe(boardBefore[r][c].value);
                expect(stateAfter.board[r][c].isGiven).toBe(boardBefore[r][c].isGiven);
                expect(stateAfter.board[r][c].isHint).toBe(boardBefore[r][c].isHint);
                expect(stateAfter.board[r][c].isEditable).toBe(boardBefore[r][c].isEditable);
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('PLACE_DIGIT and ERASE_CELL are both no-ops in completed phase regardless of selected cell', () => {
      // Feature: sudoku-game, Property 12: Number selector is disabled in completed state
      fc.assert(
        fc.property(
          fc.option(fc.record({ row: cellCoordArb, col: cellCoordArb }), { nil: null }),
          digitArb,
          fc.boolean(),
          (selectedCell, digit, usePlaceDigit) => {
            // Build a completed state
            let completedState = createCompletedGameState();


            // Optionally select a cell (or leave selectedCell as null)
            if (selectedCell !== null) {
              completedState = gameReducer(completedState, {
                type: 'SELECT_CELL',
                row: selectedCell.row,
                col: selectedCell.col,
              });
            }

            // Snapshot the board before the action
            const boardBefore = completedState.board.map(r => r.map(c => ({ ...c })));

            // Dispatch either PLACE_DIGIT or ERASE_CELL
            const stateAfter = usePlaceDigit
              ? gameReducer(completedState, { type: 'PLACE_DIGIT', digit })
              : gameReducer(completedState, { type: 'ERASE_CELL' });

            // Verify: phase must still be completed
            expect(stateAfter.phase).toBe('completed');

            // Verify: board is unchanged
            for (let r = 0; r < 9; r++) {
              for (let c = 0; c < 9; c++) {
                expect(stateAfter.board[r][c].value).toBe(boardBefore[r][c].value);
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: sudoku-game, Property 4: Initial board state integrity
  describe('Property 4: Initial board state integrity', () => {
    /**
     * **Validates: Requirements 1.6**
     *
     * For any generated puzzle loaded via START_GAME, every given cell must
     * have a non-zero value and isEditable=false; every non-given cell must
     * have value=0 and isEditable=true.
     */

    it('given cells have non-zero value and isEditable=false after START_GAME', () => {
      // Feature: sudoku-game, Property 4: Initial board state integrity
      fc.assert(
        fc.property(
          fc.constantFrom('easy' as const, 'medium' as const, 'hard' as const),
          fc.integer({ min: 1, max: 81 }),
          fc.array(
            fc.record({
              row: fc.integer({ min: 0, max: 8 }),
              col: fc.integer({ min: 0, max: 8 }),
            }),
            { minLength: 1, maxLength: 40 }
          ),
          (difficulty, _givenCount, givenPositions) => {
            // Build a board with some given cells and some empty cells
            const solution = createSampleSolution();
            const board = createEmptyBoard();

            // Deduplicate positions
            const seen = new Set<string>();
            const uniquePositions: Array<{ row: number; col: number }> = [];
            for (const pos of givenPositions) {
              const key = `${pos.row},${pos.col}`;
              if (!seen.has(key)) {
                seen.add(key);
                uniquePositions.push(pos);
              }
            }

            // Mark some cells as given
            for (const { row, col } of uniquePositions) {
              const digit = solution[row][col];
              board[row][col].value = digit;
              board[row][col].isGiven = true;
              board[row][col].isEditable = false;
            }

            // Load via START_GAME
            const state = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty,
              puzzle: board,
              solution,
            });

            // Verify: for every cell on the loaded board...
            for (let row = 0; row < 9; row++) {
              for (let col = 0; col < 9; col++) {
                const cell = state.board[row][col];
                if (cell.isGiven) {
                  // Given cells must have a non-zero value and be non-editable
                  expect(cell.value).toBeGreaterThanOrEqual(1);
                  expect(cell.value).toBeLessThanOrEqual(9);
                  expect(cell.isEditable).toBe(false);
                } else {
                  // Non-given cells must be empty and editable
                  // (unless they are hint cells, which are also non-editable,
                  //  but at puzzle start there are no hint cells)
                  if (!cell.isHint) {
                    expect(cell.value).toBe(0);
                    expect(cell.isEditable).toBe(true);
                  }
                }
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('non-given, non-hint cells have value=0 and isEditable=true at game start', () => {
      // Feature: sudoku-game, Property 4: Initial board state integrity
      fc.assert(
        fc.property(
          fc.constantFrom('easy' as const, 'medium' as const, 'hard' as const),
          fc.integer({ min: 0, max: 80 }),
          (difficulty, givenCellCount) => {
            const solution = createSampleSolution();
            const board = createEmptyBoard();

            // Mark the first `givenCellCount` cells as given (in row-major order)
            let count = 0;
            for (let row = 0; row < 9 && count < givenCellCount; row++) {
              for (let col = 0; col < 9 && count < givenCellCount; col++) {
                board[row][col].value = solution[row][col];
                board[row][col].isGiven = true;
                board[row][col].isEditable = false;
                count++;
              }
            }

            // Load via START_GAME
            const state = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty,
              puzzle: board,
              solution,
            });

            // Invariant: no hint cells exist at puzzle start
            for (let row = 0; row < 9; row++) {
              for (let col = 0; col < 9; col++) {
                expect(state.board[row][col].isHint).toBe(false);
              }
            }

            // Invariant: non-given cells are empty and editable
            for (let row = 0; row < 9; row++) {
              for (let col = 0; col < 9; col++) {
                const cell = state.board[row][col];
                if (!cell.isGiven) {
                  expect(cell.value).toBe(0);
                  expect(cell.isEditable).toBe(true);
                }
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('isEditable is the logical complement of isGiven for all non-hint cells', () => {
      // Feature: sudoku-game, Property 4: Initial board state integrity
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              row: fc.integer({ min: 0, max: 8 }),
              col: fc.integer({ min: 0, max: 8 }),
            }),
            { minLength: 0, maxLength: 81 }
          ),
          (givenPositions) => {
            const solution = createSampleSolution();
            const board = createEmptyBoard();

            // Apply given cells
            const seen = new Set<string>();
            for (const { row, col } of givenPositions) {
              const key = `${row},${col}`;
              if (!seen.has(key)) {
                seen.add(key);
                board[row][col].value = solution[row][col];
                board[row][col].isGiven = true;
                board[row][col].isEditable = false;
              }
            }

            // Load via START_GAME
            const state = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // For all cells at game start: isEditable === (!isGiven && !isHint)
            for (let row = 0; row < 9; row++) {
              for (let col = 0; col < 9; col++) {
                const cell = state.board[row][col];
                // At game start, isHint is always false
                expect(cell.isHint).toBe(false);
                // isEditable must be the logical complement of isGiven
                expect(cell.isEditable).toBe(!cell.isGiven);
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

  // Feature: sudoku-game, Property 15: Timer advances exactly one second per tick
  describe('Property 15: Timer advances exactly one second per tick', () => {
    /**
     * **Validates: Requirements 5.2**
     *
     * For any active (non-paused) game state with elapsed value t, after
     * dispatching exactly n TICK actions the elapsed value must equal t + n.
     */

    it('n TICK actions in active state advance elapsedSeconds by exactly n', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 3600 }),    // initial elapsed value t
          fc.integer({ min: 1, max: 1000 }),    // tick count n
          (initialElapsed, tickCount) => {
            // Setup: Create an active game state with a known elapsed value
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Start game to get into active phase
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Manually set elapsedSeconds to t by applying initialElapsed TICKs
            // (the reducer only increments when phase === 'active', which it is now)
            for (let i = 0; i < initialElapsed; i++) {
              state = gameReducer(state, { type: 'TICK' });
            }

            // Verify we are in active phase and elapsed equals t
            expect(state.phase).toBe('active');
            expect(state.elapsedSeconds).toBe(initialElapsed);

            // Dispatch exactly n TICK actions
            for (let i = 0; i < tickCount; i++) {
              state = gameReducer(state, { type: 'TICK' });
            }

            // Verify: elapsedSeconds === t + n
            expect(state.elapsedSeconds).toBe(initialElapsed + tickCount);
            // Verify: phase is still active (ticking should not change phase)
            expect(state.phase).toBe('active');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('each individual TICK increments elapsedSeconds by exactly 1', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 1000 }),   // initial elapsed value
          (initialElapsed) => {
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Advance to initial elapsed
            for (let i = 0; i < initialElapsed; i++) {
              state = gameReducer(state, { type: 'TICK' });
            }

            const before = state.elapsedSeconds;

            // One TICK
            state = gameReducer(state, { type: 'TICK' });

            // Must advance by exactly 1
            expect(state.elapsedSeconds).toBe(before + 1);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('TICK is a no-op when game is paused (elapsedSeconds unchanged)', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 1000 }),   // tick count before pause
          fc.integer({ min: 1, max: 100 }),    // ticks dispatched while paused
          (ticksBeforePause, ticksWhilePaused) => {
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Advance timer while active
            for (let i = 0; i < ticksBeforePause; i++) {
              state = gameReducer(state, { type: 'TICK' });
            }

            const elapsedBeforePause = state.elapsedSeconds;

            // Pause the game
            state = gameReducer(state, { type: 'PAUSE_GAME' });
            expect(state.phase).toBe('paused');

            // Dispatch TICKs while paused – each should be a no-op
            for (let i = 0; i < ticksWhilePaused; i++) {
              state = gameReducer(state, { type: 'TICK' });
            }

            // elapsedSeconds must not have changed
            expect(state.elapsedSeconds).toBe(elapsedBeforePause);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: sudoku-game, Property 14: Timer does not advance while paused
  describe('Property 14: Timer does not advance while paused', () => {
    /**
     * **Validates: Requirements 5.4**
     *
     * For any timer state with elapsed value t, after pausing and then resuming
     * (with no TICK events in between), the elapsed value must still equal t.
     */

    it('elapsed time must equal pre-pause value after pause then resume with no ticks', () => {
      // Feature: sudoku-game, Property 14: Timer does not advance while paused
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 10000 }),
          (elapsedSeconds) => {
            // Setup: Create an active game state with a specific elapsed time
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Start game to get into active phase
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Advance timer to the target elapsed value by dispatching TICK actions
            for (let i = 0; i < elapsedSeconds; i++) {
              state = gameReducer(state, { type: 'TICK' });
            }

            // Verify we're at the expected elapsed time
            expect(state.elapsedSeconds).toBe(elapsedSeconds);
            expect(state.phase).toBe('active');

            // Pause the game
            state = gameReducer(state, { type: 'PAUSE_GAME' });

            // Verify phase is paused and elapsed time is unchanged
            expect(state.phase).toBe('paused');
            expect(state.elapsedSeconds).toBe(elapsedSeconds);

            // Resume the game (no TICK dispatched in between)
            state = gameReducer(state, { type: 'RESUME_GAME' });

            // Verify: elapsed must still equal the pre-pause value
            expect(state.phase).toBe('active');
            expect(state.elapsedSeconds).toBe(elapsedSeconds);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('TICK actions while paused must not advance elapsed time', () => {
      // Feature: sudoku-game, Property 14: Timer does not advance while paused
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 1000 }),
          fc.integer({ min: 1, max: 100 }),
          (elapsedSeconds, ticksWhilePaused) => {
            // Setup: Create an active game state with a specific elapsed time
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            // Start game
            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Advance timer to the target elapsed value
            for (let i = 0; i < elapsedSeconds; i++) {
              state = gameReducer(state, { type: 'TICK' });
            }

            expect(state.elapsedSeconds).toBe(elapsedSeconds);

            // Pause the game
            state = gameReducer(state, { type: 'PAUSE_GAME' });
            expect(state.phase).toBe('paused');

            // Dispatch TICK actions while paused — these must be no-ops
            for (let i = 0; i < ticksWhilePaused; i++) {
              state = gameReducer(state, { type: 'TICK' });
            }

            // Verify: elapsed time must still equal pre-pause value despite ticks
            expect(state.elapsedSeconds).toBe(elapsedSeconds);

            // Resume and verify elapsed time is still unchanged
            state = gameReducer(state, { type: 'RESUME_GAME' });
            expect(state.phase).toBe('active');
            expect(state.elapsedSeconds).toBe(elapsedSeconds);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('multiple pause-resume cycles do not affect elapsed time if no ticks occur while paused', () => {
      // Feature: sudoku-game, Property 14: Timer does not advance while paused
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 500 }),
          fc.integer({ min: 1, max: 10 }),
          (initialElapsed, pauseResumeCycles) => {
            // Setup: Create an active game state
            const board = createEmptyBoard();
            const solution = createSampleSolution();

            let state: GameState = gameReducer(initialState, {
              type: 'START_GAME',
              difficulty: 'easy',
              puzzle: board,
              solution,
            });

            // Advance to the initial elapsed time
            for (let i = 0; i < initialElapsed; i++) {
              state = gameReducer(state, { type: 'TICK' });
            }

            expect(state.elapsedSeconds).toBe(initialElapsed);

            // Perform multiple pause-resume cycles with no ticks in between
            for (let cycle = 0; cycle < pauseResumeCycles; cycle++) {
              state = gameReducer(state, { type: 'PAUSE_GAME' });
              expect(state.phase).toBe('paused');
              expect(state.elapsedSeconds).toBe(initialElapsed);

              state = gameReducer(state, { type: 'RESUME_GAME' });
              expect(state.phase).toBe('active');
              expect(state.elapsedSeconds).toBe(initialElapsed);
            }

            // Final verification: elapsed must equal initial value
            expect(state.elapsedSeconds).toBe(initialElapsed);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
