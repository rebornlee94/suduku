import { describe, it, expect } from 'vitest';
import { getConflictingCells } from './conflictDetector';
import type { Board, CellState } from '../types';

// Helper to create an empty board
function createEmptyBoard(): Board {
  return Array(9).fill(null).map(() =>
    Array(9).fill(null).map(() => ({
      value: 0,
      isGiven: false,
      isHint: false,
      isEditable: true,
    }))
  );
}

// Helper to set a cell value
function setCell(board: Board, row: number, col: number, value: number): void {
  board[row][col].value = value;
}

describe('conflictDetector', () => {
  describe('getConflictingCells', () => {
    it('returns empty set for an empty board', () => {
      const board = createEmptyBoard();
      const conflicts = getConflictingCells(board);
      expect(conflicts.size).toBe(0);
    });

    it('returns empty set for a board with no conflicts', () => {
      const board = createEmptyBoard();
      // Place unique digits in the first row
      for (let col = 0; col < 9; col++) {
        setCell(board, 0, col, col + 1);
      }
      const conflicts = getConflictingCells(board);
      expect(conflicts.size).toBe(0);
    });

    it('detects row conflicts', () => {
      const board = createEmptyBoard();
      setCell(board, 0, 0, 5);
      setCell(board, 0, 5, 5); // duplicate 5 in row 0
      
      const conflicts = getConflictingCells(board);
      expect(conflicts.has('0,0')).toBe(true);
      expect(conflicts.has('0,5')).toBe(true);
      expect(conflicts.size).toBe(2);
    });

    it('detects column conflicts', () => {
      const board = createEmptyBoard();
      setCell(board, 2, 3, 7);
      setCell(board, 6, 3, 7); // duplicate 7 in column 3
      
      const conflicts = getConflictingCells(board);
      expect(conflicts.has('2,3')).toBe(true);
      expect(conflicts.has('6,3')).toBe(true);
      expect(conflicts.size).toBe(2);
    });

    it('detects box conflicts', () => {
      const board = createEmptyBoard();
      setCell(board, 0, 0, 3); // top-left box
      setCell(board, 2, 1, 3); // same box, duplicate 3
      
      const conflicts = getConflictingCells(board);
      expect(conflicts.has('0,0')).toBe(true);
      expect(conflicts.has('2,1')).toBe(true);
      expect(conflicts.size).toBe(2);
    });

    it('detects multiple conflicts in the same cell', () => {
      const board = createEmptyBoard();
      // Place 5 at (0,0)
      setCell(board, 0, 0, 5);
      // Duplicate in same row
      setCell(board, 0, 4, 5);
      // Duplicate in same column
      setCell(board, 5, 0, 5);
      // Duplicate in same box
      setCell(board, 1, 1, 5);
      
      const conflicts = getConflictingCells(board);
      // All four cells should be marked as conflicting
      expect(conflicts.has('0,0')).toBe(true);
      expect(conflicts.has('0,4')).toBe(true);
      expect(conflicts.has('5,0')).toBe(true);
      expect(conflicts.has('1,1')).toBe(true);
      expect(conflicts.size).toBe(4);
    });

    it('detects three-way conflicts in a row', () => {
      const board = createEmptyBoard();
      setCell(board, 4, 1, 9);
      setCell(board, 4, 5, 9);
      setCell(board, 4, 8, 9);
      
      const conflicts = getConflictingCells(board);
      expect(conflicts.has('4,1')).toBe(true);
      expect(conflicts.has('4,5')).toBe(true);
      expect(conflicts.has('4,8')).toBe(true);
      expect(conflicts.size).toBe(3);
    });

    it('handles conflicts across different boxes', () => {
      const board = createEmptyBoard();
      // Middle box (rows 3-5, cols 3-5)
      setCell(board, 3, 3, 4);
      setCell(board, 4, 5, 4);
      
      const conflicts = getConflictingCells(board);
      expect(conflicts.has('3,3')).toBe(true);
      expect(conflicts.has('4,5')).toBe(true);
      expect(conflicts.size).toBe(2);
    });

    it('ignores empty cells when detecting conflicts', () => {
      const board = createEmptyBoard();
      setCell(board, 0, 0, 5);
      setCell(board, 0, 1, 0); // empty
      setCell(board, 0, 2, 0); // empty
      setCell(board, 0, 3, 5); // duplicate
      
      const conflicts = getConflictingCells(board);
      expect(conflicts.has('0,0')).toBe(true);
      expect(conflicts.has('0,3')).toBe(true);
      expect(conflicts.has('0,1')).toBe(false);
      expect(conflicts.has('0,2')).toBe(false);
      expect(conflicts.size).toBe(2);
    });

    it('detects conflicts in bottom-right box', () => {
      const board = createEmptyBoard();
      setCell(board, 6, 6, 8); // bottom-right box
      setCell(board, 8, 8, 8); // same box
      
      const conflicts = getConflictingCells(board);
      expect(conflicts.has('6,6')).toBe(true);
      expect(conflicts.has('8,8')).toBe(true);
      expect(conflicts.size).toBe(2);
    });

    it('handles complex multi-conflict scenario', () => {
      const board = createEmptyBoard();
      
      // Row conflict
      setCell(board, 0, 0, 1);
      setCell(board, 0, 8, 1);
      
      // Column conflict
      setCell(board, 3, 4, 2);
      setCell(board, 7, 4, 2);
      
      // Box conflict
      setCell(board, 4, 4, 3);
      setCell(board, 5, 5, 3);
      
      const conflicts = getConflictingCells(board);
      expect(conflicts.size).toBe(6);
      expect(conflicts.has('0,0')).toBe(true);
      expect(conflicts.has('0,8')).toBe(true);
      expect(conflicts.has('3,4')).toBe(true);
      expect(conflicts.has('7,4')).toBe(true);
      expect(conflicts.has('4,4')).toBe(true);
      expect(conflicts.has('5,5')).toBe(true);
    });
  });
});
