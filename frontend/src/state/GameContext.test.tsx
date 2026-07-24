/**
 * Unit tests for GameContext async puzzle generation and retry logic
 *
 * Requirements: 1.8
 *
 * Tests verify:
 *  - startGeneration dispatches START_GAME on first-attempt success
 *  - startGeneration retries up to 3 times when generatePuzzle fails
 *  - startGeneration succeeds after N < 3 failures
 *  - After exactly 3 failures, generationError=true and phase='idle'
 *  - The timer effect dispatches TICK every second while phase='active'
 *  - The timer effect stops when phase is not 'active'
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { GameProvider, useGameContextExtended } from './GameContext';
import type { Board, Grid } from '@backend/types';

// ---------------------------------------------------------------------------
// Mock the puzzle generator module
// ---------------------------------------------------------------------------

vi.mock('@backend/engine/puzzleGenerator', () => ({
  generatePuzzle: vi.fn(),
}));

import { generatePuzzle } from '@backend/engine/puzzleGenerator';
const mockGeneratePuzzle = vi.mocked(generatePuzzle);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Creates a minimal valid solved Sudoku grid fixture.
 */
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

/**
 * Creates a puzzle board fixture with the last cell empty so the game starts
 * in 'active' phase rather than immediately completing.
 */
function createPuzzleFixture(): Board {
  const solution = createSolutionFixture();
  return solution.map((row, r) =>
    row.map((value, c) => {
      // Leave the last cell (8,8) empty so phase stays 'active'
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

// ---------------------------------------------------------------------------
// Test consumer component — reads state from GameContext
// ---------------------------------------------------------------------------

interface CapturedContextValue {
  state: ReturnType<typeof useGameContextExtended>['state'];
  dispatch: ReturnType<typeof useGameContextExtended>['dispatch'];
  startGeneration: ReturnType<typeof useGameContextExtended>['startGeneration'];
}

/**
 * A simple component that captures context value so tests can introspect it.
 */
function TestConsumer({
  onRender,
}: {
  onRender: (val: CapturedContextValue) => void;
}) {
  const ctx = useGameContextExtended();
  // Capture on every render
  onRender({ state: ctx.state, dispatch: ctx.dispatch, startGeneration: ctx.startGeneration });
  return null;
}

// ---------------------------------------------------------------------------
// Shared setup
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.useFakeTimers();
  mockGeneratePuzzle.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// Helpers for advancing through async generation steps
// ---------------------------------------------------------------------------

/**
 * Each generation attempt wraps generatePuzzle in a setTimeout(0).
 * We need to flush that timer AND let the microtask queue drain.
 * This helper runs all pending timers and lets promises settle.
 */
async function flushOneAttempt() {
  await act(async () => {
    vi.runAllTimers();
    // yield to let promise callbacks (.then) run
    await Promise.resolve();
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('GameProvider — async puzzle generation', () => {
  it('transitions to active phase when generation succeeds on first attempt', async () => {
    const puzzle = createPuzzleFixture();
    const solution = createSolutionFixture();

    mockGeneratePuzzle.mockReturnValue({ success: true, puzzle, solution });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    // Trigger generation
    act(() => {
      captured!.startGeneration('medium');
    });

    // Flush the effect trigger (setGenerationSignal causes a re-render + effect)
    await flushOneAttempt();

    expect(captured!.state.phase).toBe('active');
    expect(captured!.state.difficulty).toBe('medium');
    expect(captured!.state.generationError).toBe(false);
    expect(captured!.state.generationAttempts).toBe(0);
    expect(mockGeneratePuzzle).toHaveBeenCalledTimes(1);
    expect(mockGeneratePuzzle).toHaveBeenCalledWith('medium');
  });

  it('succeeds on second attempt after one failure', async () => {
    const puzzle = createPuzzleFixture();
    const solution = createSolutionFixture();

    // Fail once, then succeed
    mockGeneratePuzzle
      .mockReturnValueOnce({ success: false })
      .mockReturnValueOnce({ success: true, puzzle, solution });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    act(() => {
      captured!.startGeneration('easy');
    });

    // Attempt 1 fails
    await flushOneAttempt();
    // Attempt 2 succeeds
    await flushOneAttempt();

    expect(captured!.state.phase).toBe('active');
    expect(captured!.state.difficulty).toBe('easy');
    expect(captured!.state.generationError).toBe(false);
    expect(mockGeneratePuzzle).toHaveBeenCalledTimes(2);
  });

  it('succeeds on third attempt after two failures', async () => {
    const puzzle = createPuzzleFixture();
    const solution = createSolutionFixture();

    // Fail twice, then succeed
    mockGeneratePuzzle
      .mockReturnValueOnce({ success: false })
      .mockReturnValueOnce({ success: false })
      .mockReturnValueOnce({ success: true, puzzle, solution });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    act(() => {
      captured!.startGeneration('hard');
    });

    await flushOneAttempt(); // attempt 1 fails
    await flushOneAttempt(); // attempt 2 fails
    await flushOneAttempt(); // attempt 3 succeeds

    expect(captured!.state.phase).toBe('active');
    expect(captured!.state.difficulty).toBe('hard');
    expect(captured!.state.generationError).toBe(false);
    expect(mockGeneratePuzzle).toHaveBeenCalledTimes(3);
  });

  it('sets generationError=true after all 3 attempts fail', async () => {
    // All attempts fail
    mockGeneratePuzzle.mockReturnValue({ success: false });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    act(() => {
      captured!.startGeneration('medium');
    });

    // Flush all three failure attempts
    await flushOneAttempt(); // attempt 1 fails
    await flushOneAttempt(); // attempt 2 fails
    await flushOneAttempt(); // attempt 3 fails

    expect(captured!.state.phase).toBe('idle');
    expect(captured!.state.generationError).toBe(true);
    expect(captured!.state.generationAttempts).toBe(3);
    expect(mockGeneratePuzzle).toHaveBeenCalledTimes(3);
  });

  it('dispatches GENERATION_ERROR with correct attempt numbers during retries', async () => {
    // All three attempts fail so we can observe intermediate error states
    mockGeneratePuzzle.mockReturnValue({ success: false });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    act(() => {
      captured!.startGeneration('hard');
    });

    // After first failure: attempt=1, error flag still false
    await flushOneAttempt();
    expect(captured!.state.generationAttempts).toBe(1);
    expect(captured!.state.generationError).toBe(false);

    // After second failure: attempt=2, error flag still false
    await flushOneAttempt();
    expect(captured!.state.generationAttempts).toBe(2);
    expect(captured!.state.generationError).toBe(false);

    // After third failure: attempt=3, error flag is now true
    await flushOneAttempt();
    expect(captured!.state.generationAttempts).toBe(3);
    expect(captured!.state.generationError).toBe(true);
  });

  it('does not retry more than 3 times', async () => {
    // All attempts fail; there are only 3 max so generatePuzzle should be
    // called exactly 3 times regardless of further timer advancement.
    mockGeneratePuzzle.mockReturnValue({ success: false });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    act(() => {
      captured!.startGeneration('easy');
    });

    await flushOneAttempt();
    await flushOneAttempt();
    await flushOneAttempt();

    const callCountAfterExhaustion = mockGeneratePuzzle.mock.calls.length;

    // Flush more — no additional calls should be made
    await flushOneAttempt();
    await flushOneAttempt();

    expect(mockGeneratePuzzle).toHaveBeenCalledTimes(callCountAfterExhaustion);
    expect(callCountAfterExhaustion).toBe(3);
  });

  it('provides state and dispatch through GameContext', () => {
    let contextValue: ReturnType<typeof useGameContextExtended> | null = null;

    function ContextCaptor() {
      contextValue = useGameContextExtended();
      return null;
    }

    render(
      <GameProvider>
        <ContextCaptor />
      </GameProvider>
    );

    expect(contextValue).not.toBeNull();
    expect(contextValue!.state).toBeDefined();
    expect(contextValue!.dispatch).toBeDefined();
    expect(typeof contextValue!.startGeneration).toBe('function');
    // Initial state should be idle
    expect(contextValue!.state.phase).toBe('idle');
    expect(contextValue!.state.generationError).toBe(false);
    expect(contextValue!.state.generationAttempts).toBe(0);
  });

  it('calls generatePuzzle with the requested difficulty', async () => {
    const puzzle = createPuzzleFixture();
    const solution = createSolutionFixture();

    mockGeneratePuzzle.mockReturnValue({ success: true, puzzle, solution });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    act(() => { captured!.startGeneration('hard'); });
    await flushOneAttempt();

    expect(mockGeneratePuzzle).toHaveBeenCalledWith('hard');
  });
});

describe('GameProvider — timer effect', () => {
  it('dispatches TICK every second while game is active', async () => {
    const puzzle = createPuzzleFixture();
    const solution = createSolutionFixture();

    mockGeneratePuzzle.mockReturnValue({ success: true, puzzle, solution });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    // Start a game
    act(() => { captured!.startGeneration('easy'); });
    await flushOneAttempt();

    expect(captured!.state.phase).toBe('active');
    expect(captured!.state.elapsedSeconds).toBe(0);

    // Advance 3 seconds
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });

    expect(captured!.state.elapsedSeconds).toBe(3);
  });

  it('does not dispatch TICK when game is paused', async () => {
    const puzzle = createPuzzleFixture();
    const solution = createSolutionFixture();

    mockGeneratePuzzle.mockReturnValue({ success: true, puzzle, solution });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    // Start the game
    act(() => { captured!.startGeneration('medium'); });
    await flushOneAttempt();

    expect(captured!.state.phase).toBe('active');

    // Advance 2 seconds
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(captured!.state.elapsedSeconds).toBe(2);

    // Pause the game
    act(() => { captured!.dispatch({ type: 'PAUSE_GAME' }); });
    expect(captured!.state.phase).toBe('paused');

    // Advance 5 more seconds — timer should not advance
    await act(async () => { vi.advanceTimersByTime(5000); });
    expect(captured!.state.elapsedSeconds).toBe(2);
  });

  it('resumes TICK after game is resumed from pause', async () => {
    const puzzle = createPuzzleFixture();
    const solution = createSolutionFixture();

    mockGeneratePuzzle.mockReturnValue({ success: true, puzzle, solution });

    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    // Start the game
    act(() => { captured!.startGeneration('hard'); });
    await flushOneAttempt();

    // Advance 1 second
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(captured!.state.elapsedSeconds).toBe(1);

    // Pause, advance, resume
    act(() => { captured!.dispatch({ type: 'PAUSE_GAME' }); });
    await act(async () => { vi.advanceTimersByTime(3000); }); // 3s paused, no tick
    expect(captured!.state.elapsedSeconds).toBe(1);

    act(() => { captured!.dispatch({ type: 'RESUME_GAME' }); });

    // Advance 2 more seconds after resume
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(captured!.state.elapsedSeconds).toBe(3);
  });

  it('timer is at 0 and not running before game starts', async () => {
    let captured: CapturedContextValue | null = null;

    render(
      <GameProvider>
        <TestConsumer onRender={val => { captured = val; }} />
      </GameProvider>
    );

    // Advance time without starting a game
    await act(async () => { vi.advanceTimersByTime(5000); });

    expect(captured!.state.elapsedSeconds).toBe(0);
    expect(captured!.state.phase).toBe('idle');
  });
});

describe('useGameContextExtended — outside provider', () => {
  it('throws when used outside GameProvider', () => {
    // Silence React error boundary output in test
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    function BadConsumer() {
      useGameContextExtended();
      return null;
    }

    expect(() => render(<BadConsumer />)).toThrow(
      'useGameContextExtended must be used within a GameProvider'
    );

    consoleSpy.mockRestore();
  });
});
