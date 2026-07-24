/**
 * Integration tests for the full game flow.
 *
 * Requirements: 1.8, 3.5, 4.1, 5.4
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import App from './App';
import type { Board, Grid } from '@backend/types';

vi.mock('@backend/engine/puzzleGenerator', () => ({
  generatePuzzle: vi.fn(),
}));

import { generatePuzzle } from '@backend/engine/puzzleGenerator';
const mockGeneratePuzzle = vi.mocked(generatePuzzle);

function createSolutionFixture(): Grid {
  return [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9],
  ];
}

/** A puzzle with a single empty cell (8,8) so one placement completes it. */
function createAlmostCompletePuzzle(): Board {
  const solution = createSolutionFixture();
  return solution.map((row, r) =>
    row.map((value, c) => {
      const isEmpty = r === 8 && c === 8;
      return {
        value: isEmpty ? 0 : value,
        isGiven: !isEmpty,
        isHint: false,
        isEditable: isEmpty,
      };
    })
  );
}

/**
 * A fully-given board (nothing editable) that is deliberately invalid — the
 * first two cells of row 0 are duplicated — so it never reaches 'completed'
 * and every cell is ineligible for a hint (Requirement 3.5).
 */
function createFullyGivenConflictingPuzzle(): Board {
  const solution = createSolutionFixture();
  const board: Board = solution.map((row) =>
    row.map((value) => ({
      value,
      isGiven: true,
      isHint: false,
      isEditable: false,
    }))
  );
  board[0][1].value = board[0][0].value; // introduce a row conflict
  return board;
}

async function flushOneAttempt() {
  await act(async () => {
    vi.runAllTimers();
    await Promise.resolve();
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  mockGeneratePuzzle.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Full game flow integration', () => {
  it('starts a game, fills the last cell, and transitions to the completion screen (Req 4.1)', async () => {
    const puzzle = createAlmostCompletePuzzle();
    const solution = createSolutionFixture();
    mockGeneratePuzzle.mockReturnValue({ success: true, puzzle, solution });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /^Easy$/ }));
    await flushOneAttempt();

    // Select the one remaining empty cell (row 9, col 9 in 1-indexed aria-label)
    // — this also opens the direct number-picker popover for it.
    fireEvent.click(screen.getByRole('button', { name: /row 9, column 9/ }));

    // Place the correct digit for that cell via the popover (solution[8][8] === 9)
    fireEvent.click(screen.getByRole('button', { name: /^Quick-place 9/ }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/solved/i)).toBeInTheDocument();
  });

  it('preserves the timer value and disables the board while paused (Req 5.4)', async () => {
    const puzzle = createAlmostCompletePuzzle();
    const solution = createSolutionFixture();
    mockGeneratePuzzle.mockReturnValue({ success: true, puzzle, solution });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /^Medium$/ }));
    await flushOneAttempt();

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByLabelText('Elapsed time')).toHaveTextContent('00:05');

    fireEvent.click(screen.getByRole('button', { name: 'Pause game' }));

    // The direct number-picker popover must not open while paused, even if
    // a cell click is received
    fireEvent.click(screen.getByRole('button', { name: /row 9, column 9/ }));
    expect(screen.queryByRole('button', { name: /^Quick-place/ })).not.toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    // Timer must not have advanced while paused
    expect(screen.getByLabelText('Elapsed time')).toHaveTextContent('00:05');

    fireEvent.click(screen.getByRole('button', { name: 'Resume game' }));

    // Once resumed, clicking the cell opens the popover again
    fireEvent.click(screen.getByRole('button', { name: /row 9, column 9/ }));
    expect(screen.getByRole('button', { name: /^Quick-place 9/ })).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByLabelText('Elapsed time')).toHaveTextContent('00:07');
  });

  it('shows an error banner after 3 failed generation attempts, then recovers on retry (Req 1.8)', async () => {
    mockGeneratePuzzle.mockReturnValue({ success: false });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /^Hard$/ }));
    await flushOneAttempt(); // attempt 1
    await flushOneAttempt(); // attempt 2
    await flushOneAttempt(); // attempt 3

    expect(screen.getByRole('alert')).toHaveTextContent(/failed to generate/i);
    expect(mockGeneratePuzzle).toHaveBeenCalledTimes(3);

    // Retry succeeds
    const puzzle = createAlmostCompletePuzzle();
    const solution = createSolutionFixture();
    mockGeneratePuzzle.mockReturnValue({ success: true, puzzle, solution });

    fireEvent.click(screen.getByRole('button', { name: /^Hard$/ }));
    await flushOneAttempt();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Elapsed time')).toBeInTheDocument();
  });

  it('shows a notification instead of a hint when no cell is eligible for one (Req 3.5)', async () => {
    const puzzle = createFullyGivenConflictingPuzzle();
    const solution = createSolutionFixture();
    mockGeneratePuzzle.mockReturnValue({ success: true, puzzle, solution });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /^Easy$/ }));
    await flushOneAttempt();

    fireEvent.click(screen.getByRole('button', { name: 'Request hint' }));

    expect(screen.getByRole('status')).toHaveTextContent(/no hints available/i);
  });
});
