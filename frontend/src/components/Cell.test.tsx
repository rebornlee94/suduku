import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Cell } from './Cell';
import { GameContext } from '../state/GameContext';
import type { GameState } from '@backend/types';

/**
 * Unit tests for <Cell />
 *
 * Requirements: 2.1, 2.3, 2.4, 2.5
 */

function renderCell(
  props: Partial<React.ComponentProps<typeof Cell>>,
  dispatch = vi.fn()
) {
  const state = {} as GameState; // Cell only reads props; dispatch is what matters here
  const onCellClick = props.onCellClick ?? vi.fn();
  const onClosePopover = props.onClosePopover ?? vi.fn();
  const defaultProps: React.ComponentProps<typeof Cell> = {
    row: 0,
    col: 0,
    value: 0,
    isGiven: false,
    isHint: false,
    isSelected: false,
    isHighlighted: false,
    isConflicting: false,
    isPopoverOpen: false,
    onCellClick,
    onClosePopover,
    ...props,
  };

  render(
    <GameContext.Provider value={{ state, dispatch }}>
      <Cell {...defaultProps} />
    </GameContext.Provider>
  );

  return { dispatch, onCellClick, onClosePopover };
}

describe('<Cell />', () => {
  it('renders blank for an empty cell', () => {
    renderCell({ value: 0 });
    expect(screen.getByRole('button')).toHaveTextContent('');
  });

  it('renders the digit for a filled cell', () => {
    renderCell({ value: 7 });
    expect(screen.getByRole('button')).toHaveTextContent('7');
  });

  it('applies the "given" class and not "editable" for a given cell', () => {
    renderCell({ value: 5, isGiven: true });
    const cell = screen.getByRole('button');
    expect(cell.className).toContain('given');
    expect(cell.className).not.toContain('editable');
  });

  it('applies the "hint" class and not "editable" for a hint cell', () => {
    renderCell({ value: 3, isHint: true });
    const cell = screen.getByRole('button');
    expect(cell.className).toContain('hint');
    expect(cell.className).not.toContain('editable');
  });

  it('applies the "editable" class for a normal player cell', () => {
    renderCell({ value: 0, isGiven: false, isHint: false });
    const cell = screen.getByRole('button');
    expect(cell.className).toContain('editable');
  });

  it('applies the "selected" class when selected', () => {
    renderCell({ isSelected: true });
    expect(screen.getByRole('button').className).toContain('selected');
  });

  it('applies the "highlighted" class when highlighted', () => {
    renderCell({ isHighlighted: true });
    expect(screen.getByRole('button').className).toContain('highlighted');
  });

  it('applies the "conflicting" class when conflicting', () => {
    renderCell({ isConflicting: true, value: 4 });
    expect(screen.getByRole('button').className).toContain('conflicting');
  });

  it('combines multiple state classes at once', () => {
    renderCell({ value: 4, isSelected: true, isHighlighted: true, isConflicting: true });
    const cell = screen.getByRole('button');
    expect(cell.className).toContain('selected');
    expect(cell.className).toContain('highlighted');
    expect(cell.className).toContain('conflicting');
  });

  it('includes position and state information in the aria-label', () => {
    renderCell({ row: 2, col: 4, value: 6, isGiven: true });
    const cell = screen.getByRole('button');
    expect(cell.getAttribute('aria-label')).toContain('row 3');
    expect(cell.getAttribute('aria-label')).toContain('column 5');
    expect(cell.getAttribute('aria-label')).toContain('value 6');
    expect(cell.getAttribute('aria-label')).toContain('given');
  });

  it('marks an empty cell aria-label as empty', () => {
    renderCell({ value: 0 });
    expect(screen.getByRole('button').getAttribute('aria-label')).toContain('empty');
  });

  it('calls onCellClick with the correct row/col on click', async () => {
    const user = userEvent.setup();
    const { onCellClick } = renderCell({ row: 3, col: 6 });

    await user.click(screen.getByRole('button'));

    expect(onCellClick).toHaveBeenCalledWith(3, 6);
  });

  it('does not render the number-picker popover when isPopoverOpen is false', () => {
    renderCell({ isPopoverOpen: false });
    expect(screen.queryByRole('button', { name: /^Quick-place/ })).not.toBeInTheDocument();
  });

  it('does not render the popover for a given/hint cell even when isPopoverOpen is true', () => {
    renderCell({ isGiven: true, value: 5, isPopoverOpen: true });
    expect(screen.queryByRole('button', { name: /^Quick-place/ })).not.toBeInTheDocument();
  });

  it('renders the number-picker popover for an editable cell when isPopoverOpen is true', () => {
    renderCell({ isPopoverOpen: true });
    expect(screen.getByRole('button', { name: /^Quick-place 5/ })).toBeInTheDocument();
  });

  it('picking a digit dispatches PLACE_DIGIT and closes the popover', async () => {
    const user = userEvent.setup();
    const { dispatch, onClosePopover } = renderCell({ row: 1, col: 2, isPopoverOpen: true });

    await user.click(screen.getByRole('button', { name: /^Quick-place 5/ }));

    expect(dispatch).toHaveBeenCalledWith({ type: 'PLACE_DIGIT', digit: 5 });
    expect(onClosePopover).toHaveBeenCalled();
  });

  it('shows an Erase button in the popover only when the cell has a value', () => {
    renderCell({ value: 0, isPopoverOpen: true });
    expect(screen.queryByRole('button', { name: /^Erase cell/ })).not.toBeInTheDocument();
  });

  it('erasing via the popover dispatches ERASE_CELL and closes the popover', async () => {
    const user = userEvent.setup();
    const { dispatch, onClosePopover } = renderCell({ value: 7, isPopoverOpen: true });

    await user.click(screen.getByRole('button', { name: /^Erase cell/ }));

    expect(dispatch).toHaveBeenCalledWith({ type: 'ERASE_CELL' });
    expect(onClosePopover).toHaveBeenCalled();
  });
});
