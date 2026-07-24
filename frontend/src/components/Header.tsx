import React, { useState } from 'react';
import { useGameContext } from '../hooks/useGameContext';
import { TimerDisplay } from './TimerDisplay';
import { HINT_LIMITS } from '@backend/types';

/**
 * Game header with controls and status
 *
 * Requirements: 3.1, 3.5, 5.4
 */
export const Header: React.FC = () => {
  const { state, dispatch } = useGameContext();
  const { phase, difficulty, board, hintCount } = state;
  const [hintUnavailable, setHintUnavailable] = useState(false);

  const hintLimit = difficulty ? HINT_LIMITS[difficulty] : 0;
  const hintsRemaining = Math.max(0, hintLimit - hintCount);
  const hintLimitReached = hintsRemaining <= 0;

  const handleHint = () => {
    if (hintLimitReached) {
      return;
    }
    // Mirrors selectHintCell's eligibility check: a hint is only unavailable
    // when every cell is given or already hinted (no editable cell remains).
    const noEligibleCells = board.every((row) => row.every((cell) => !cell.isEditable));
    if (noEligibleCells) {
      setHintUnavailable(true);
      return;
    }
    setHintUnavailable(false);
    dispatch({ type: 'REQUEST_HINT' });
  };

  return (
    <header className="game-header">
      <div className="game-status">
        {difficulty && (
          <span className={`difficulty-badge ${difficulty}`}>
            {difficulty.toUpperCase()}
          </span>
        )}
        <TimerDisplay />
      </div>

      <div className="game-controls">
        <button
          onClick={() => dispatch({ type: phase === 'paused' ? 'RESUME_GAME' : 'PAUSE_GAME' })}
          disabled={phase === 'completed' || phase === 'idle'}
          aria-label={phase === 'paused' ? 'Resume game' : 'Pause game'}
        >
          {phase === 'paused' ? 'Resume' : 'Pause'}
        </button>

        <button
          onClick={handleHint}
          disabled={phase !== 'active' || hintLimitReached}
          aria-label="Request hint"
          title={`${hintsRemaining} hint${hintsRemaining === 1 ? '' : 's'} remaining`}
        >
          Hint ({hintsRemaining})
        </button>

        <button
          onClick={() => window.location.reload()} // Simplest way to "New Game" for now, or we could dispatch a reset
          aria-label="New game"
        >
          New Game
        </button>
      </div>

      {hintUnavailable && (
        <div className="hint-notice" role="status">
          The puzzle is already fully filled — no hints available.
        </div>
      )}

      {hintLimitReached && phase === 'active' && (
        <div className="hint-notice" role="status">
          No hints remaining for {difficulty} difficulty.
        </div>
      )}
    </header>
  );
};
