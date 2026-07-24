import type { Board } from '../types';

/**
 * Returns a Set of cell keys ("row,col") that are in conflict.
 * A cell is conflicting if its value appears more than once
 * in its row, column, or 3×3 box.
 */
export function getConflictingCells(board: Board): Set<string> {
  const conflicts = new Set<string>();

  // Track digits in each row, column, and 3×3 box
  const rows: Map<number, Map<number, string[]>> = new Map();
  const cols: Map<number, Map<number, string[]>> = new Map();
  const boxes: Map<number, Map<number, string[]>> = new Map();

  // Helper to get box index (0-8) from row, col
  const getBoxIndex = (row: number, col: number): number => {
    return Math.floor(row / 3) * 3 + Math.floor(col / 3);
  };

  // Helper to initialize nested maps
  const ensureMap = <K, V>(map: Map<K, Map<number, V[]>>, key: K): Map<number, V[]> => {
    if (!map.has(key)) {
      map.set(key, new Map());
    }
    return map.get(key)!;
  };

  // First pass: collect all non-zero cells by their row, column, and box
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      const value = board[row][col].value;
      
      // Skip empty cells
      if (value === 0) continue;

      const cellKey = `${row},${col}`;
      const boxIndex = getBoxIndex(row, col);

      // Add to row tracking
      const rowMap = ensureMap(rows, row);
      if (!rowMap.has(value)) rowMap.set(value, []);
      rowMap.get(value)!.push(cellKey);

      // Add to column tracking
      const colMap = ensureMap(cols, col);
      if (!colMap.has(value)) colMap.set(value, []);
      colMap.get(value)!.push(cellKey);

      // Add to box tracking
      const boxMap = ensureMap(boxes, boxIndex);
      if (!boxMap.has(value)) boxMap.set(value, []);
      boxMap.get(value)!.push(cellKey);
    }
  }

  // Second pass: identify conflicts (where a digit appears more than once)
  const addConflicts = (digitMap: Map<number, string[]>) => {
    for (const cellKeys of digitMap.values()) {
      if (cellKeys.length > 1) {
        cellKeys.forEach(key => conflicts.add(key));
      }
    }
  };

  // Check all rows for conflicts
  for (const rowMap of rows.values()) {
    addConflicts(rowMap);
  }

  // Check all columns for conflicts
  for (const colMap of cols.values()) {
    addConflicts(colMap);
  }

  // Check all boxes for conflicts
  for (const boxMap of boxes.values()) {
    addConflicts(boxMap);
  }

  return conflicts;
}
