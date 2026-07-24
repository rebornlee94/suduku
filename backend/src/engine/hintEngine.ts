import type { Board, Grid, HintResult } from '../types.js';
import { getCandidates } from './candidateCalculator.js';

/**
 * Selects the best empty cell for a hint:
 * - Chooses the empty or player-filled cell with the fewest candidates
 * - Breaks ties by reading order (row-major: top→bottom, left→right)
 * - Returns the row, col, and the correct digit from the solution grid
 * 
 * Requirements: 3.1, 3.2, 3.6
 */
export function selectHintCell(board: Board, solution: Grid): HintResult {
  let bestCell: { row: number; col: number; candidateCount: number } | null = null;

  // Iterate through all cells in reading order (row-major)
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      const cell = board[row][col];
      
      // Cell is eligible for hint if it's empty or player-filled (not given, not hint)
      // Empty cells have value=0, player-filled cells have value>0 but are editable
      const isEligible = cell.isEditable;
      
      if (!isEligible) {
        continue;
      }

      // Calculate candidates for this cell
      const candidates = getCandidates(board, row, col);
      const candidateCount = candidates.size;

      // Select this cell if it's the first eligible cell or has fewer candidates
      if (bestCell === null || candidateCount < bestCell.candidateCount) {
        bestCell = { row, col, candidateCount };
      }
      // Reading order tie-breaking is implicit: we iterate top→bottom, left→right
      // and only replace bestCell when candidateCount is strictly less
    }
  }

  // If no eligible cells found, return not found
  if (bestCell === null) {
    return { found: false, reason: 'no-empty-cells' };
  }

  // Return the hint with the correct digit from the solution
  return {
    found: true,
    row: bestCell.row,
    col: bestCell.col,
    digit: solution[bestCell.row][bestCell.col],
  };
}
