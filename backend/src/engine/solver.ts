import type { Grid } from '../types.js';

/**
 * Returns the set of legal digits (1–9) for the cell at (row, col)
 * by checking the cell's row, column, and 3×3 box.
 */
function getCandidatesForCell(grid: Grid, row: number, col: number): Set<number> {
  const used = new Set<number>();

  // Scan row
  for (let c = 0; c < 9; c++) {
    if (grid[row][c] !== 0) used.add(grid[row][c]);
  }

  // Scan column
  for (let r = 0; r < 9; r++) {
    if (grid[r][col] !== 0) used.add(grid[r][col]);
  }

  // Scan 3×3 box
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (grid[r][c] !== 0) used.add(grid[r][c]);
    }
  }

  const candidates = new Set<number>();
  for (let d = 1; d <= 9; d++) {
    if (!used.has(d)) candidates.add(d);
  }
  return candidates;
}

/**
 * Picks the empty cell with the fewest legal candidates (MRV heuristic).
 * Returns null if no empty cells remain.
 * Ties are broken by reading order (row-major, top-to-bottom, left-to-right).
 */
function pickMRVCell(grid: Grid): { row: number; col: number; candidates: Set<number> } | null {
  let best: { row: number; col: number; candidates: Set<number> } | null = null;

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] !== 0) continue;

      const candidates = getCandidatesForCell(grid, row, col);

      // If a cell has 0 candidates the puzzle is unsolvable from here
      if (candidates.size === 0) return { row, col, candidates };

      if (best === null || candidates.size < best.candidates.size) {
        best = { row, col, candidates };
      }
    }
  }

  return best;
}

/** Deep-copies a 9×9 grid. */
function copyGrid(grid: Grid): Grid {
  return grid.map(row => [...row]);
}

/**
 * Solves a Sudoku grid using backtracking with the MRV (Minimum Remaining
 * Values) heuristic — always picks the empty cell with the fewest legal
 * candidates first.
 *
 * @param grid       A 9×9 grid where 0 represents an empty cell.
 * @param maxSolutions  Stop as soon as this many solutions have been found.
 *                      Defaults to 1. Pass 2 to cheaply check uniqueness.
 * @returns          An array of solved grids (length 0 if unsolvable,
 *                   length ≤ maxSolutions otherwise).
 */
export function solve(grid: Grid, maxSolutions = 1): Grid[] {
  const solutions: Grid[] = [];

  function backtrack(current: Grid): void {
    // Early-exit once we have enough solutions
    if (solutions.length >= maxSolutions) return;

    const cell = pickMRVCell(current);

    // No empty cells left — the grid is fully filled
    if (cell === null) {
      solutions.push(copyGrid(current));
      return;
    }

    // Dead end — no candidates for this cell
    if (cell.candidates.size === 0) return;

    for (const digit of cell.candidates) {
      if (solutions.length >= maxSolutions) return;

      current[cell.row][cell.col] = digit;
      backtrack(current);
      current[cell.row][cell.col] = 0; // undo
    }
  }

  backtrack(copyGrid(grid));
  return solutions;
}
