// Core types for the Sudoku game engine

export type Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** 9×9 grid of numbers; 0 represents an empty cell */
export type Grid = number[][];

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface CellState {
  /** 0 = empty, 1–9 = filled */
  value: number;
  /** Pre-filled at puzzle start; immutable by the player */
  isGiven: boolean;
  /** Revealed by the hint system; immutable by the player */
  isHint: boolean;
  /** true when the player can edit this cell: !isGiven && !isHint */
  isEditable: boolean;
}

/** [row][col], 0-indexed */
export type Board = CellState[][];

export type GamePhase =
  | 'idle'       // no game started — difficulty picker shown
  | 'active'     // game in progress
  | 'paused'     // timer stopped, board non-interactive
  | 'completed'; // puzzle solved

export interface GameState {
  phase: GamePhase;
  difficulty: Difficulty | null;
  board: Board;
  solution: Grid;
  selectedCell: { row: number; col: number } | null;
  /** Set of "row,col" string keys for cells currently in conflict */
  conflictingCells: Set<string>;
  hintCount: number;
  elapsedSeconds: number;
  generationAttempts: number;
  generationError: boolean;
}

export type GameAction =
  | { type: 'START_GAME'; difficulty: Difficulty; puzzle: Board; solution: Grid }
  | { type: 'SELECT_CELL'; row: number; col: number }
  | { type: 'PLACE_DIGIT'; digit: number }
  | { type: 'ERASE_CELL' }
  | { type: 'REQUEST_HINT' }
  | { type: 'PAUSE_GAME' }
  | { type: 'RESUME_GAME' }
  | { type: 'TICK' }
  | { type: 'GENERATION_ERROR'; attempt: number };

export type HintResult =
  | { found: true; row: number; col: number; digit: number }
  | { found: false; reason: 'no-empty-cells' };

export type PuzzleResult =
  | { success: true; puzzle: Board; solution: Grid }
  | { success: false };

export const DIFFICULTY_CONFIG: Record<Difficulty, { min: number; max: number }> = {
  easy:   { min: 36, max: 45 },
  medium: { min: 27, max: 35 },
  hard:   { min: 17, max: 26 },
};

/** Maximum number of hints a player may request, keyed by difficulty */
export const HINT_LIMITS: Record<Difficulty, number> = {
  easy: 15,
  medium: 10,
  hard: 5,
};
