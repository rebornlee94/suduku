import { useContext } from 'react';
import { GameContext } from '../state/GameContext';
import type { GameState, GameAction } from '@backend/types';
import type { Dispatch } from 'react';

/**
 * Convenience hook for accessing game state and dispatch from any component
 * inside <GameProvider>.
 *
 * Throws a descriptive error when called outside a GameProvider so misuse
 * is caught early in development rather than producing a silent null-ref.
 *
 * Requirements: 1.6
 */
export function useGameContext(): { state: GameState; dispatch: Dispatch<GameAction> } {
  const ctx = useContext(GameContext);
  if (ctx === null) {
    throw new Error(
      'useGameContext must be used within a <GameProvider>. ' +
        'Ensure the component is rendered inside GameProvider.'
    );
  }
  return ctx;
}
