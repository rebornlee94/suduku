import React from 'react';
import { useGameContext } from '../hooks/useGameContext';
import { formatTime } from '@backend/engine/formatter';

/**
 * Modal shown upon puzzle completion
 * 
 * Requirements: 4.1, 4.2
 */
export const CompletionModal: React.FC = () => {
  const { state } = useGameContext();
  const { phase, elapsedSeconds, hintCount } = state;

  if (phase !== 'completed') return null;

  return (
    <div className="completion-modal-overlay">
      <div className="completion-modal" role="dialog" aria-labelledby="completion-title">
        <h2 id="completion-title">Congratulations!</h2>
        <p>You solved the Sudoku!</p>
        <div className="stats">
          <p>Time: <strong>{formatTime(elapsedSeconds)}</strong></p>
          <p>Hints used: <strong>{hintCount}</strong></p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="new-game-button"
        >
          Play Again
        </button>
      </div>
    </div>
  );
};
