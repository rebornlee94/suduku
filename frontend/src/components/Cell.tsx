import React from 'react';
import { useGameContext } from '../hooks/useGameContext';

interface CellProps {
  row: number;
  col: number;
  value: number;
  isGiven: boolean;
  isHint: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  isConflicting: boolean;
  /** Whether the direct number-picker popover should be shown for this cell */
  isPopoverOpen: boolean;
  onCellClick: (row: number, col: number) => void;
  onClosePopover: () => void;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Individual Sudoku cell component
 *
 * Clicking an empty/editable cell opens a small number-picker popover so the
 * player can place a digit directly; clicking the same cell again (or
 * picking a digit) closes it. Popover open/close is owned by SudokuBoard so
 * keyboard navigation can close it deterministically.
 *
 * Requirements: 2.1, 2.3, 2.4, 2.5
 */
export const Cell: React.FC<CellProps> = ({
  row,
  col,
  value,
  isGiven,
  isHint,
  isSelected,
  isHighlighted,
  isConflicting,
  isPopoverOpen,
  onCellClick,
  onClosePopover,
}) => {
  const { dispatch } = useGameContext();
  const isEditable = !isGiven && !isHint;
  const showPicker = isPopoverOpen && isEditable;

  const handleClick = () => {
    onCellClick(row, col);
  };

  const handlePick = (digit: number) => (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: 'PLACE_DIGIT', digit });
    onClosePopover();
  };

  const handleErase = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: 'ERASE_CELL' });
    onClosePopover();
  };

  const classNames = [
    'sudoku-cell',
    isGiven ? 'given' : '',
    isHint ? 'hint' : '',
    isSelected ? 'selected' : '',
    isHighlighted ? 'highlighted' : '',
    isConflicting ? 'conflicting' : '',
    isEditable ? 'editable' : '',
  ].filter(Boolean).join(' ');

  const ariaLabel = `Cell at row ${row + 1}, column ${col + 1}${
    value !== 0 ? `, value ${value}` : ', empty'
  }${isGiven ? ', given' : ''}${isHint ? ', hint' : ''}${
    isConflicting ? ', conflicting' : ''
  }`;

  const popoverPositionClass = [
    row >= 6 ? 'picker-above' : '',
    col <= 1 ? 'picker-align-left' : col >= 7 ? 'picker-align-right' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classNames}
      onClick={handleClick}
      role="button"
      aria-label={ariaLabel}
      tabIndex={0}
    >
      {value !== 0 ? value : ''}

      {showPicker && (
        <div
          className={`number-picker ${popoverPositionClass}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="number-picker-grid">
            {DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                className="number-picker-digit"
                onClick={handlePick(digit)}
                aria-label={`Quick-place ${digit} in row ${row + 1}, column ${col + 1}`}
              >
                {digit}
              </button>
            ))}
          </div>
          {value !== 0 && (
            <button
              type="button"
              className="number-picker-erase"
              onClick={handleErase}
              aria-label={`Erase cell at row ${row + 1}, column ${col + 1}`}
            >
              Erase
            </button>
          )}
        </div>
      )}
    </div>
  );
};
