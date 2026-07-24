import React, { useEffect, useCallback, useState } from 'react';
import { useGameContext } from '../hooks/useGameContext';
import { Cell } from './Cell';

const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.0;
const ZOOM_STEP = 0.1;

/**
 * Renders the 9×9 Sudoku grid
 *
 * Requirements: 2.1, 2.2, 2.3, 2.4
 */
export const SudokuBoard: React.FC = () => {
  const { state, dispatch } = useGameContext();
  const { board, selectedCell, conflictingCells, phase } = state;
  const [zoom, setZoom] = useState(1);

  // The cell (if any) whose direct number-picker popover is currently open.
  // Owned here — rather than inside Cell — so keyboard navigation and
  // clicking a different cell can close it deterministically.
  const [popoverCell, setPopoverCell] = useState<{ row: number; col: number } | null>(null);

  const zoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)));
  const zoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2)));
  const zoomReset = () => setZoom(1);

  const closePopover = useCallback(() => setPopoverCell(null), []);

  const handleCellClick = useCallback((row: number, col: number) => {
    dispatch({ type: 'SELECT_CELL', row, col });

    const cell = board[row][col];
    if (phase !== 'active' || !cell.isEditable) {
      setPopoverCell(null);
      return;
    }

    // Clicking the cell whose popover is already open closes it again.
    setPopoverCell((prev) =>
      prev && prev.row === row && prev.col === col ? null : { row, col }
    );
  }, [dispatch, board, phase]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (phase !== 'active' || !selectedCell) return;

    const { row, col } = selectedCell;

    if (e.key === 'ArrowUp') {
      setPopoverCell(null);
      dispatch({ type: 'SELECT_CELL', row: Math.max(0, row - 1), col });
    } else if (e.key === 'ArrowDown') {
      setPopoverCell(null);
      dispatch({ type: 'SELECT_CELL', row: Math.min(8, row + 1), col });
    } else if (e.key === 'ArrowLeft') {
      setPopoverCell(null);
      dispatch({ type: 'SELECT_CELL', row, col: Math.max(0, col - 1) });
    } else if (e.key === 'ArrowRight') {
      setPopoverCell(null);
      dispatch({ type: 'SELECT_CELL', row, col: Math.min(8, col + 1) });
    } else if (/^[1-9]$/.test(e.key)) {
      dispatch({ type: 'PLACE_DIGIT', digit: parseInt(e.key, 10) });
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      dispatch({ type: 'ERASE_CELL' });
    }
  }, [phase, selectedCell, dispatch]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  const isHighlighted = (r: number, c: number) => {
    if (!selectedCell) return false;
    // Same row, same column, or same 3x3 box
    const sameRow = r === selectedCell.row;
    const sameCol = c === selectedCell.col;
    const sameBox = 
      Math.floor(r / 3) === Math.floor(selectedCell.row / 3) &&
      Math.floor(c / 3) === Math.floor(selectedCell.col / 3);
    
    return sameRow || sameCol || sameBox;
  };

  return (
    <div className="sudoku-board-wrapper">
      <div className="zoom-controls">
        <button
          type="button"
          onClick={zoomOut}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
        >
          −
        </button>
        <button
          type="button"
          className="zoom-reset"
          onClick={zoomReset}
          aria-label="Reset zoom"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={zoomIn}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
        >
          +
        </button>
      </div>
      <div
        className={`sudoku-board ${phase}`}
        style={{ '--zoom': zoom } as React.CSSProperties}
      >
        {board.map((row, rIndex) => (
          <div key={rIndex} className="sudoku-row">
            {row.map((cell, cIndex) => (
              <Cell
                key={`${rIndex}-${cIndex}`}
                row={rIndex}
                col={cIndex}
                value={cell.value}
                isGiven={cell.isGiven}
                isHint={cell.isHint}
                isSelected={selectedCell?.row === rIndex && selectedCell?.col === cIndex}
                isHighlighted={isHighlighted(rIndex, cIndex)}
                isConflicting={conflictingCells.has(`${rIndex},${cIndex}`)}
                isPopoverOpen={popoverCell?.row === rIndex && popoverCell?.col === cIndex}
                onCellClick={handleCellClick}
                onClosePopover={closePopover}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
