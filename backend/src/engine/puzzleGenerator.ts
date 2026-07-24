import type { Grid, Difficulty, CellState, PuzzleResult } from '../types.js';
import { DIFFICULTY_CONFIG } from '../types.js';
import { solve } from './solver.js';

// Returns a copy of the array with elements shuffled using Fisher-Yates
function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Returns true if placing `digit` at (row, col) on the grid is valid
function isValid(grid: Grid, row: number, col: number, digit: number): boolean {
  // Check row
  for (let c = 0; c < 9; c++) {
    if (grid[row][c] === digit) return false;
  }

  // Check column
  for (let r = 0; r < 9; r++) {
    if (grid[r][col] === digit) return false;
  }

  // Check 3×3 box
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (grid[r][c] === digit) return false;
    }
  }

  return true;
}

// Fills the grid in-place using randomized backtracking.
// Returns true if the grid was successfully completed.
function fillGrid(grid: Grid): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] !== 0) continue;

      const candidates = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (const digit of candidates) {
        if (isValid(grid, row, col, digit)) {
          grid[row][col] = digit;
          if (fillGrid(grid)) return true;
          grid[row][col] = 0;
        }
      }

      // No valid digit found — backtrack
      return false;
    }
  }

  // All cells filled
  return true;
}

/**
 * Generates a fully solved 9×9 Sudoku grid using randomised backtracking.
 * Every row, column, and 3×3 sub-grid contains each digit 1–9 exactly once.
 *
 * Requirement 1.1
 */
export function generateSolvedGrid(): Grid {
  const grid: Grid = Array.from({ length: 9 }, () => Array(9).fill(0));
  const success = fillGrid(grid);
  if (!success) {
    // Should never happen on an empty 9×9 grid, but guard defensively
    throw new Error('Failed to generate a solved Sudoku grid');
  }
  return grid;
}

/** Deep-copies a 9×9 grid. */
function copyGrid(grid: Grid): Grid {
  return grid.map(row => [...row]);
}

/**
 * Checks if a grid configuration has at least one given cell in every row and column.
 */
function hasRowColumnCoverage(givenCells: Set<string>): boolean {
  const rowCoverage = new Set<number>();
  const colCoverage = new Set<number>();

  for (const key of givenCells) {
    const [row, col] = key.split(',').map(Number);
    rowCoverage.add(row);
    colCoverage.add(col);
  }

  return rowCoverage.size === 9 && colCoverage.size === 9;
}

/**
 * Generates a Sudoku puzzle by removing cells from a solved grid while
 * preserving the unique-solution guarantee.
 *
 * Algorithm:
 * 1. Generate a fully solved grid
 * 2. Create a randomized list of all 81 cell positions
 * 3. Iteratively attempt to remove cells, verifying uniqueness via solve(..., 2)
 * 4. Stop when the target clue count is reached or no more cells can be removed
 * 5. For Easy/Medium: ensure at least one given per row and column
 *
 * @param difficulty The difficulty level determining clue count ranges
 * @returns PuzzleResult with success status, puzzle board, and solution
 *
 * Requirements: 1.2, 1.3, 1.4, 1.5
 */
export function generatePuzzle(difficulty: Difficulty): PuzzleResult {
  const solution = generateSolvedGrid();
  const puzzle = copyGrid(solution);
  
  const config = DIFFICULTY_CONFIG[difficulty];
  const targetClues = Math.floor(Math.random() * (config.max - config.min + 1)) + config.min;
  
  // Create a list of all 81 cell positions and shuffle them
  const positions: Array<{ row: number; col: number }> = [];
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      positions.push({ row, col });
    }
  }
  const shuffledPositions = shuffle(positions);
  
  // Track which cells are still given (not removed)
  const givenCells = new Set<string>();
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      givenCells.add(`${row},${col}`);
    }
  }
  
  // Try to remove cells one by one
  for (const { row, col } of shuffledPositions) {
    // Stop if we've reached the target number of clues
    if (givenCells.size <= targetClues) {
      break;
    }
    
    // Temporarily remove the cell
    const originalValue = puzzle[row][col];
    puzzle[row][col] = 0;
    
    // Check if the puzzle still has a unique solution
    const solutions = solve(puzzle, 2);
    
    if (solutions.length === 1) {
      // Removal is valid - keep the cell removed
      givenCells.delete(`${row},${col}`);
    } else {
      // Removal breaks uniqueness - restore the cell
      puzzle[row][col] = originalValue;
    }
  }
  
  // For Easy and Medium: verify row/column coverage
  const needsCoverage = difficulty === 'easy' || difficulty === 'medium';
  if (needsCoverage && !hasRowColumnCoverage(givenCells)) {
    // Failed to achieve required coverage - signal failure
    return { success: false };
  }
  
  // Check if we're within the acceptable clue count range
  if (givenCells.size < config.min || givenCells.size > config.max) {
    return { success: false };
  }
  
  // Convert the puzzle grid to CellState board
  const board: CellState[][] = [];
  for (let row = 0; row < 9; row++) {
    const boardRow: CellState[] = [];
    for (let col = 0; col < 9; col++) {
      const isGiven = puzzle[row][col] !== 0;
      boardRow.push({
        value: puzzle[row][col],
        isGiven,
        isHint: false,
        isEditable: !isGiven,
      });
    }
    board.push(boardRow);
  }
  
  return {
    success: true,
    puzzle: board,
    solution,
  };
}
