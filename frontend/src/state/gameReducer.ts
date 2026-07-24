import type { GameState, GameAction, Board } from '@backend/types';
import { HINT_LIMITS } from '@backend/types';
import { getConflictingCells } from '@backend/engine/conflictDetector';
import { selectHintCell } from '@backend/engine/hintEngine';

/**
 * Initial game state - idle phase, empty board
 */
export const initialState: GameState = {
  phase: 'idle',
  difficulty: null,
  board: createEmptyBoard(),
  solution: createEmptyGrid(),
  selectedCell: null,
  conflictingCells: new Set(),
  hintCount: 0,
  elapsedSeconds: 0,
  generationAttempts: 0,
  generationError: false,
};

/**
 * Creates an empty 9×9 board with all cells editable and empty
 */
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

/**
 * Creates an empty 9×9 grid (all zeros)
 */
function createEmptyGrid(): number[][] {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

/**
 * Deep clones a board
 */
function cloneBoard(board: Board): Board {
  return board.map(row => row.map(cell => ({ ...cell })));
}

/**
 * Checks if the board is complete (all cells filled and no conflicts)
 */
function isComplete(board: Board, conflicts: Set<string>): boolean {
  // Check if all cells are filled (no value === 0)
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col].value === 0) {
        return false;
      }
    }
  }
  
  // Check if there are no conflicts
  return conflicts.size === 0;
}

/**
 * Pure game state reducer
 * Delegates all computation to engine layer functions
 * Enforces no-op rules for invalid actions
 * 
 * Requirements: 1.7, 2.2, 2.3, 2.5, 2.7, 2.8, 2.9, 3.1, 3.2, 3.3, 3.4, 3.6, 4.1, 4.3, 5.1, 5.2, 5.4, 5.5
 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_GAME': {
      // Start a new game with the provided puzzle and solution
      // Reset all state and transition to active phase
      const conflicts = getConflictingCells(action.puzzle);
      
      // Check if the puzzle is already completed
      const completed = isComplete(action.puzzle, conflicts);
      
      return {
        phase: completed ? 'completed' : 'active',
        difficulty: action.difficulty,
        board: action.puzzle,
        solution: action.solution,
        selectedCell: null,
        conflictingCells: conflicts,
        hintCount: 0,
        elapsedSeconds: 0,
        generationAttempts: 0,
        generationError: false,
      };
    }

    case 'SELECT_CELL': {
      // Select a cell on the board
      return {
        ...state,
        selectedCell: { row: action.row, col: action.col },
      };
    }

    case 'PLACE_DIGIT': {
      // No-op rules:
      // - Only active phase
      // - Must have a selected cell
      // - Selected cell must be editable (not given or hint)
      if (state.phase !== 'active') {
        return state;
      }

      if (state.selectedCell === null) {
        return state;
      }

      const { row, col } = state.selectedCell;
      const cell = state.board[row][col];

      if (!cell.isEditable) {
        return state;
      }

      // Update the board with the new digit
      const newBoard = cloneBoard(state.board);
      newBoard[row][col].value = action.digit;

      // Recompute conflicts
      const conflicts = getConflictingCells(newBoard);

      // Check for completion
      const completed = isComplete(newBoard, conflicts);

      return {
        ...state,
        board: newBoard,
        conflictingCells: conflicts,
        phase: completed ? 'completed' : 'active',
      };
    }

    case 'ERASE_CELL': {
      // No-op rules:
      // - Only active phase
      // - Must have a selected cell
      // - Selected cell must be editable (not given or hint)
      // - Selected cell must not already be empty
      if (state.phase !== 'active') {
        return state;
      }

      if (state.selectedCell === null) {
        return state;
      }

      const { row, col } = state.selectedCell;
      const cell = state.board[row][col];

      if (!cell.isEditable) {
        return state;
      }

      if (cell.value === 0) {
        return state;
      }

      // Erase the cell (set value to 0)
      const newBoard = cloneBoard(state.board);
      newBoard[row][col].value = 0;

      // Recompute conflicts
      const conflicts = getConflictingCells(newBoard);

      return {
        ...state,
        board: newBoard,
        conflictingCells: conflicts,
      };
    }

    case 'REQUEST_HINT': {
      // No-op if the player has already used all hints allowed for this
      // difficulty (easy: 15, medium: 10, hard: 5)
      const hintLimit = state.difficulty ? HINT_LIMITS[state.difficulty] : 0;
      if (state.hintCount >= hintLimit) {
        return state;
      }

      // Call hint engine to select the best cell
      const hintResult = selectHintCell(state.board, state.solution);

      // No-op if no empty cells remain
      if (!hintResult.found) {
        return state;
      }

      // Apply the hint to the board
      const newBoard = cloneBoard(state.board);
      const { row, col, digit } = hintResult;
      
      newBoard[row][col].value = digit;
      newBoard[row][col].isHint = true;
      newBoard[row][col].isEditable = false;

      // Recompute conflicts
      const conflicts = getConflictingCells(newBoard);

      // Check for completion
      const completed = isComplete(newBoard, conflicts);

      return {
        ...state,
        board: newBoard,
        conflictingCells: conflicts,
        hintCount: state.hintCount + 1,
        phase: completed ? 'completed' : state.phase,
      };
    }

    case 'PAUSE_GAME': {
      // Pause the game if it's currently active
      if (state.phase !== 'active') {
        return state;
      }

      return {
        ...state,
        phase: 'paused',
      };
    }

    case 'RESUME_GAME': {
      // Resume the game if it's currently paused
      if (state.phase !== 'paused') {
        return state;
      }

      return {
        ...state,
        phase: 'active',
      };
    }

    case 'TICK': {
      // Increment elapsed time only when phase is active
      if (state.phase !== 'active') {
        return state;
      }

      return {
        ...state,
        elapsedSeconds: state.elapsedSeconds + 1,
      };
    }

    case 'GENERATION_ERROR': {
      // Track generation attempts and set error flag if max attempts reached
      const attempts = action.attempt;
      
      return {
        ...state,
        generationAttempts: attempts,
        generationError: attempts >= 3,
        phase: attempts >= 3 ? 'idle' : state.phase,
      };
    }

    default:
      return state;
  }
}
