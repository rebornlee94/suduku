import type { Board } from '../types.js';

/**
 * Returns the set of legal digits (1–9) for a given empty cell.
 * A digit is legal if it does not appear in the same row, column, or 3×3 box.
 */
export function getCandidates(board: Board, row: number, col: number): Set<number> {
  const used = new Set<number>();

  // Collect digits used in the same row
  for (let c = 0; c < 9; c++) {
    const v = board[row][c].value;
    if (v !== 0) used.add(v);
  }

  // Collect digits used in the same column
  for (let r = 0; r < 9; r++) {
    const v = board[r][col].value;
    if (v !== 0) used.add(v);
  }

  // Collect digits used in the same 3×3 box
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      const v = board[r][c].value;
      if (v !== 0) used.add(v);
    }
  }

  // Candidates are digits 1–9 not in the used set
  const candidates = new Set<number>();
  for (let d = 1; d <= 9; d++) {
    if (!used.has(d)) candidates.add(d);
  }

  return candidates;
}
