import React, {
  createContext,
  useReducer,
  useEffect,
  useRef,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { GameState, GameAction, Difficulty } from '@backend/types';
import { gameReducer, initialState } from './gameReducer';
import { generatePuzzle } from '@backend/engine/puzzleGenerator';

// ---------------------------------------------------------------------------
// Context shape
// ---------------------------------------------------------------------------

interface GameContextValue {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

// ---------------------------------------------------------------------------
// Context creation
// ---------------------------------------------------------------------------

export const GameContext = createContext<GameContextValue | null>(null);

// ---------------------------------------------------------------------------
// GameProvider
// ---------------------------------------------------------------------------

interface GameProviderProps {
  children: ReactNode;
}

/**
 * GameProvider wraps the application and provides game state and dispatch via
 * the GameContext.
 *
 * Side effects managed here (kept out of the pure reducer):
 *   1. **Timer**: dispatches `TICK` every 1 second while `phase === 'active'`.
 *   2. **Puzzle generation**: when `generationAttempts` is incremented (i.e. a
 *      START_GAME with only a difficulty is requested via a separate trigger),
 *      async puzzle generation runs here and dispatches the full `START_GAME`
 *      action (with puzzle + solution) on success, or `GENERATION_ERROR` on
 *      failure.
 *
 * Requirements: 1.7, 1.8, 5.2, 5.5
 */
export function GameProvider({ children }: GameProviderProps) {
  const [state, dispatch] = useReducer(gameReducer, initialState);

  // -------------------------------------------------------------------------
  // Effect 1: 1-second timer tick
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (state.phase !== 'active') {
      return; // nothing to set up — let cleanup from any prior interval run
    }

    const intervalId = setInterval(() => {
      dispatch({ type: 'TICK' });
    }, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [state.phase]);

  // -------------------------------------------------------------------------
  // Effect 2: async puzzle generation
  //
  // We use a separate piece of state — `pendingGeneration` — stored in a ref
  // so we don't need to plumb it through the reducer. The trigger object is
  // set by an internal helper and cleared when generation completes.
  //
  // The reducer exposes `generationAttempts` which increases after each
  // GENERATION_ERROR. We listen to it to drive retries. The initial request
  // is conveyed via the `pendingDifficulty` ref set by `requestGeneration`.
  // -------------------------------------------------------------------------
  const pendingDifficulty = useRef<Difficulty | null>(null);
  const isGenerating = useRef(false);

  /**
   * Kicks off puzzle generation for a given difficulty. Call this instead of
   * dispatching START_GAME directly — the effect below will dispatch the full
   * action once generation succeeds.
   *
   * We expose this via a secondary context value in a real app, but here the
   * DifficultyPicker dispatches { type: 'START_GAME', difficulty } (without a
   * puzzle). To keep the reducer pure the design routes the async side-effect
   * through this provider.
   *
   * The actual trigger path:
   *   DifficultyPicker → dispatch({ type: 'START_GAME', difficulty })
   *
   * But per the design, START_GAME without a puzzle/solution triggers
   * generation. We detect this by watching for phase transitions — when
   * `generationAttempts` is 0 and we just received a difficulty, we need to
   * generate. The cleanest way given the existing types is to listen on a
   * derived signal.
   */

  // We detect a "start generation" request by watching for:
  //   - phase is NOT yet 'active' (still 'idle')
  //   - difficulty is set
  //   - generationAttempts just changed OR difficulty just changed
  // Because START_GAME without puzzle/solution would set phase to 'idle' with
  // difficulty, we track a separate signal ref instead.
  //
  // The DifficultyPicker will dispatch a lightweight action; we handle it via
  // an internal signal. We expose `startGeneration` through context so the
  // DifficultyPicker can call it.

  // -------------------------------------------------------------------------
  // Public: request generation for a difficulty
  // -------------------------------------------------------------------------
  function startGeneration(difficulty: Difficulty) {
    if (isGenerating.current) return;
    pendingDifficulty.current = difficulty;
    // Reset generation state in the reducer — we dispatch GENERATION_ERROR
    // with attempt 0 as a way to reset, but actually we just trigger via ref.
    // We need the reducer to know a generation is starting, so we dispatch a
    // synthetic first-attempt error (attempt 0 = reset) — but that pollutes
    // the reducer. Instead, we simply increment by dispatching nothing yet
    // and letting the effect below handle it on the next render.
    //
    // To force the effect to run we set a counter in the ref:
    generationTrigger.current += 1;
    // Force a re-render so the effect below picks up the new trigger:
    setGenerationSignal(s => s + 1);
  }

  // A tiny piece of React state used solely to trigger the generation effect
  // without coupling to reducer state.
  const [generationSignal, setGenerationSignal] = React.useState(0);
  const generationTrigger = useRef(0);
  const lastHandledTrigger = useRef(0);

  useEffect(() => {
    const difficulty = pendingDifficulty.current;
    if (
      difficulty === null ||
      isGenerating.current ||
      lastHandledTrigger.current === generationTrigger.current
    ) {
      return;
    }

    lastHandledTrigger.current = generationTrigger.current;
    isGenerating.current = true;

    let attempt = 0;

    async function tryGenerate() {
      while (attempt < 3) {
        attempt++;

        // generatePuzzle is synchronous but potentially slow — run it in a
        // microtask/macrotask so it doesn't block the paint thread.
        const result = await new Promise<ReturnType<typeof generatePuzzle>>(
          (resolve) => {
            // Use setTimeout to yield to the event loop
            setTimeout(() => {
              resolve(generatePuzzle(difficulty!));
            }, 0);
          }
        );

        if (result.success) {
          // Success — dispatch the full START_GAME action
          dispatch({
            type: 'START_GAME',
            difficulty: difficulty!,
            puzzle: result.puzzle,
            solution: result.solution,
          });
          pendingDifficulty.current = null;
          isGenerating.current = false;
          return;
        }

        // Generation failed for this attempt
        dispatch({ type: 'GENERATION_ERROR', attempt });
      }

      // All 3 attempts exhausted — reducer already set generationError=true
      // via the last GENERATION_ERROR dispatch above (attempt === 3)
      pendingDifficulty.current = null;
      isGenerating.current = false;
    }

    tryGenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generationSignal]);

  // -------------------------------------------------------------------------
  // Context value
  // -------------------------------------------------------------------------
  const contextValue: GameContextValue & { startGeneration: (d: Difficulty) => void } = {
    state,
    dispatch,
    startGeneration,
  };

  return (
    <GameContext.Provider value={contextValue as GameContextValue}>
      {children}
    </GameContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Extended context type (for consumers that need startGeneration)
// ---------------------------------------------------------------------------

export interface ExtendedGameContextValue extends GameContextValue {
  startGeneration: (difficulty: Difficulty) => void;
}

/**
 * Returns the full GameContext value including the `startGeneration` helper.
 * Components should prefer the `useGameContext` hook in hooks/useGameContext.ts
 * for standard state/dispatch access.
 */
export function useGameContextExtended(): ExtendedGameContextValue {
  const ctx = React.useContext(GameContext);
  if (ctx === null) {
    throw new Error('useGameContextExtended must be used within a GameProvider');
  }
  return ctx as ExtendedGameContextValue;
}
