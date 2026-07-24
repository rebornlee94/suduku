import { describe, it, expect } from 'vitest';
import { gameReducer, initialState } from './gameReducer';
import type { Board } from '@backend/types';

/**
 * Helper: Creates a sample board for testing
 */
function createSampleBoard(): Board {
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

/**
 * Helper: Creates a sample solution grid
 */
function createSampleSolution(): number[][] {
  // A valid solved Sudoku grid for testing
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

/**
 * Helper: Creates a puzzle board with some given cells
 */
function createPuzzleBoard(): Board {
  const board = createSampleBoard();
  const solution = createSampleSolution();
  
  // Set some cells as given (e.g., first row)
  for (let col = 0; col < 5; col++) {
    board[0][col].value = solution[0][col];
    board[0][col].isGiven = true;
    board[0][col].isEditable = false;
  }
  
  return board;
}

describe('gameReducer', () => {
  describe('initialState', () => {
    it('should have idle phase and empty board', () => {
      expect(initialState.phase).toBe('idle');
      expect(initialState.difficulty).toBeNull();
      expect(initialState.hintCount).toBe(0);
      expect(initialState.elapsedSeconds).toBe(0);
      expect(initialState.selectedCell).toBeNull();
      expect(initialState.conflictingCells.size).toBe(0);
    });
  });

  describe('START_GAME', () => {
    it('should initialize game state with puzzle and solution', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      const newState = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      expect(newState.phase).toBe('active');
      expect(newState.difficulty).toBe('medium');
      expect(newState.board).toBe(puzzle);
      expect(newState.solution).toBe(solution);
      expect(newState.hintCount).toBe(0);
      expect(newState.elapsedSeconds).toBe(0);
      expect(newState.selectedCell).toBeNull();
    });

    it('should reset state when starting a new game during active game', () => {
      const puzzle1 = createPuzzleBoard();
      const puzzle2 = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'easy',
        puzzle: puzzle1,
        solution,
      });

      // Modify state
      state = gameReducer(state, { type: 'TICK' });
      state = gameReducer(state, { type: 'SELECT_CELL', row: 0, col: 0 });
      
      // Start new game
      const newState = gameReducer(state, {
        type: 'START_GAME',
        difficulty: 'hard',
        puzzle: puzzle2,
        solution,
      });

      expect(newState.difficulty).toBe('hard');
      expect(newState.elapsedSeconds).toBe(0);
      expect(newState.hintCount).toBe(0);
      expect(newState.selectedCell).toBeNull();
    });
  });

  describe('SELECT_CELL', () => {
    it('should select a cell', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'SELECT_CELL', row: 3, col: 5 });

      expect(state.selectedCell).toEqual({ row: 3, col: 5 });
    });

    it('should allow selecting a different cell', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 2 });
      state = gameReducer(state, { type: 'SELECT_CELL', row: 4, col: 7 });

      expect(state.selectedCell).toEqual({ row: 4, col: 7 });
    });
  });

  describe('PLACE_DIGIT', () => {
    it('should place a digit in the selected editable cell', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 0 });
      state = gameReducer(state, { type: 'PLACE_DIGIT', digit: 5 });

      expect(state.board[1][0].value).toBe(5);
      expect(state.phase).toBe('active');
    });

    it('should be no-op when phase is not active', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 0 });
      state = gameReducer(state, { type: 'PAUSE_GAME' });
      
      const pausedState = gameReducer(state, { type: 'PLACE_DIGIT', digit: 5 });

      expect(pausedState).toBe(state);
      expect(pausedState.board[1][0].value).toBe(0);
    });

    it('should be no-op when no cell is selected', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      const newState = gameReducer(state, { type: 'PLACE_DIGIT', digit: 5 });

      expect(newState).toBe(state);
    });

    it('should be no-op when selected cell is given', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      // Select a given cell (first row has given cells)
      state = gameReducer(state, { type: 'SELECT_CELL', row: 0, col: 0 });
      
      const originalValue = state.board[0][0].value;
      const newState = gameReducer(state, { type: 'PLACE_DIGIT', digit: 9 });

      expect(newState).toBe(state);
      expect(newState.board[0][0].value).toBe(originalValue);
      expect(newState.board[0][0].isGiven).toBe(true);
    });

    it('should be no-op when selected cell is hint', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      // Request a hint
      state = gameReducer(state, { type: 'REQUEST_HINT' });
      
      // Find the hint cell
      let hintCell: { row: number; col: number } | null = null;
      for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
          if (state.board[row][col].isHint) {
            hintCell = { row, col };
            break;
          }
        }
        if (hintCell) break;
      }

      expect(hintCell).not.toBeNull();
      
      // Try to place a digit on the hint cell
      state = gameReducer(state, { type: 'SELECT_CELL', row: hintCell!.row, col: hintCell!.col });
      const hintValue = state.board[hintCell!.row][hintCell!.col].value;
      const newState = gameReducer(state, { type: 'PLACE_DIGIT', digit: 1 });

      expect(newState).toBe(state);
      expect(newState.board[hintCell!.row][hintCell!.col].value).toBe(hintValue);
      expect(newState.board[hintCell!.row][hintCell!.col].isHint).toBe(true);
    });

    it('should detect conflicts after placement', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      // Place the same digit twice in the same row
      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 0 });
      state = gameReducer(state, { type: 'PLACE_DIGIT', digit: 5 });
      
      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 1 });
      state = gameReducer(state, { type: 'PLACE_DIGIT', digit: 5 });

      expect(state.conflictingCells.size).toBeGreaterThan(0);
      expect(state.conflictingCells.has('1,0')).toBe(true);
      expect(state.conflictingCells.has('1,1')).toBe(true);
    });

    it('should transition to completed when puzzle is solved', () => {
      const puzzle = createSampleBoard();
      const solution = createSampleSolution();
      
      // Fill all but one cell with correct values
      for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
          if (row === 8 && col === 8) continue; // Leave last cell empty
          puzzle[row][col].value = solution[row][col];
        }
      }

      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'easy',
        puzzle,
        solution,
      });

      // Place the final correct digit
      state = gameReducer(state, { type: 'SELECT_CELL', row: 8, col: 8 });
      state = gameReducer(state, { type: 'PLACE_DIGIT', digit: solution[8][8] });

      expect(state.phase).toBe('completed');
      expect(state.conflictingCells.size).toBe(0);
    });
  });

  describe('ERASE_CELL', () => {
    it('should erase a player-filled cell', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      // Place a digit
      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 0 });
      state = gameReducer(state, { type: 'PLACE_DIGIT', digit: 5 });
      expect(state.board[1][0].value).toBe(5);

      // Erase it
      state = gameReducer(state, { type: 'ERASE_CELL' });
      expect(state.board[1][0].value).toBe(0);
      expect(state.board[1][0].isEditable).toBe(true);
    });

    it('should be no-op when phase is not active', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 0 });
      state = gameReducer(state, { type: 'PLACE_DIGIT', digit: 5 });
      state = gameReducer(state, { type: 'PAUSE_GAME' });
      
      const pausedState = gameReducer(state, { type: 'ERASE_CELL' });

      expect(pausedState).toBe(state);
      expect(pausedState.board[1][0].value).toBe(5);
    });

    it('should be no-op when no cell is selected', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      const newState = gameReducer(state, { type: 'ERASE_CELL' });

      expect(newState).toBe(state);
    });

    it('should be no-op when selected cell is given', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      // Select a given cell
      state = gameReducer(state, { type: 'SELECT_CELL', row: 0, col: 0 });
      
      const originalValue = state.board[0][0].value;
      const newState = gameReducer(state, { type: 'ERASE_CELL' });

      expect(newState).toBe(state);
      expect(newState.board[0][0].value).toBe(originalValue);
      expect(newState.board[0][0].isGiven).toBe(true);
    });

    it('should be no-op when selected cell is already empty', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 0 });
      expect(state.board[1][0].value).toBe(0);
      
      const newState = gameReducer(state, { type: 'ERASE_CELL' });

      expect(newState).toBe(state);
    });

    it('should recompute conflicts after erasing', () => {
      const puzzle = createSampleBoard(); // Use a completely empty board
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      // Create a conflict by placing the same digit twice in the same row
      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 0 });
      state = gameReducer(state, { type: 'PLACE_DIGIT', digit: 5 });
      state = gameReducer(state, { type: 'SELECT_CELL', row: 1, col: 1 });
      state = gameReducer(state, { type: 'PLACE_DIGIT', digit: 5 });

      expect(state.conflictingCells.size).toBe(2);
      expect(state.conflictingCells.has('1,0')).toBe(true);
      expect(state.conflictingCells.has('1,1')).toBe(true);

      // Erase one of the conflicting cells
      state = gameReducer(state, { type: 'ERASE_CELL' });

      expect(state.conflictingCells.size).toBe(0);
    });
  });

  describe('REQUEST_HINT', () => {
    it('should reveal a hint cell and increment hint count', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      const initialHintCount = state.hintCount;
      state = gameReducer(state, { type: 'REQUEST_HINT' });

      expect(state.hintCount).toBe(initialHintCount + 1);
      
      // Find the hint cell
      let foundHint = false;
      for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
          if (state.board[row][col].isHint) {
            foundHint = true;
            expect(state.board[row][col].value).toBe(solution[row][col]);
            expect(state.board[row][col].isEditable).toBe(false);
          }
        }
      }
      expect(foundHint).toBe(true);
    });

    it('should be no-op when no empty cells remain', () => {
      const puzzle = createSampleBoard();
      const solution = createSampleSolution();
      
      // Fill all cells
      for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
          puzzle[row][col].value = solution[row][col];
          puzzle[row][col].isEditable = false;
        }
      }

      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'easy',
        puzzle,
        solution,
      });

      const initialHintCount = state.hintCount;
      const newState = gameReducer(state, { type: 'REQUEST_HINT' });

      expect(newState.hintCount).toBe(initialHintCount);
      expect(newState).toBe(state);
    });
  });

  describe('PAUSE_GAME and RESUME_GAME', () => {
    it('should pause an active game', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      expect(state.phase).toBe('active');
      
      state = gameReducer(state, { type: 'PAUSE_GAME' });
      
      expect(state.phase).toBe('paused');
    });

    it('should resume a paused game', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'PAUSE_GAME' });
      expect(state.phase).toBe('paused');
      
      state = gameReducer(state, { type: 'RESUME_GAME' });
      
      expect(state.phase).toBe('active');
    });

    it('should be no-op when pausing a non-active game', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'PAUSE_GAME' });
      const pausedState = gameReducer(state, { type: 'PAUSE_GAME' });

      expect(pausedState).toBe(state);
    });

    it('should be no-op when resuming a non-paused game', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      const activeState = gameReducer(state, { type: 'RESUME_GAME' });

      expect(activeState).toBe(state);
    });
  });

  describe('TICK', () => {
    it('should increment elapsed time when phase is active', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      expect(state.elapsedSeconds).toBe(0);
      
      state = gameReducer(state, { type: 'TICK' });
      expect(state.elapsedSeconds).toBe(1);
      
      state = gameReducer(state, { type: 'TICK' });
      expect(state.elapsedSeconds).toBe(2);
    });

    it('should not increment elapsed time when paused', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'TICK' });
      expect(state.elapsedSeconds).toBe(1);
      
      state = gameReducer(state, { type: 'PAUSE_GAME' });
      const pausedState = gameReducer(state, { type: 'TICK' });

      expect(pausedState).toBe(state);
      expect(pausedState.elapsedSeconds).toBe(1);
    });

    it('should not increment elapsed time when completed', () => {
      const puzzle = createSampleBoard();
      const solution = createSampleSolution();
      
      // Fill all cells with correct values
      for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
          puzzle[row][col].value = solution[row][col];
        }
      }

      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'easy',
        puzzle,
        solution,
      });

      // Game should be completed immediately
      expect(state.phase).toBe('completed');
      expect(state.elapsedSeconds).toBe(0);
      
      const completedState = gameReducer(state, { type: 'TICK' });

      expect(completedState).toBe(state);
      expect(completedState.elapsedSeconds).toBe(0);
    });
  });

  describe('GENERATION_ERROR', () => {
    it('should track generation attempts', () => {
      let state = gameReducer(initialState, { type: 'GENERATION_ERROR', attempt: 1 });

      expect(state.generationAttempts).toBe(1);
      expect(state.generationError).toBe(false);
      expect(state.phase).toBe('idle');
    });

    it('should set error flag after 3 attempts', () => {
      let state = gameReducer(initialState, { type: 'GENERATION_ERROR', attempt: 3 });

      expect(state.generationAttempts).toBe(3);
      expect(state.generationError).toBe(true);
      expect(state.phase).toBe('idle');
    });

    it('should return to idle phase after max attempts', () => {
      const puzzle = createPuzzleBoard();
      const solution = createSampleSolution();
      
      let state = gameReducer(initialState, {
        type: 'START_GAME',
        difficulty: 'medium',
        puzzle,
        solution,
      });

      state = gameReducer(state, { type: 'GENERATION_ERROR', attempt: 3 });

      expect(state.phase).toBe('idle');
      expect(state.generationError).toBe(true);
    });
  });
});
