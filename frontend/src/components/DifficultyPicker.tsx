import React from 'react';
import { useGameContextExtended } from '../state/GameContext';
import type { Difficulty } from '@backend/types';

/**
 * Difficulty selection screen
 * 
 * Requirements: 1.3, 1.4, 1.5, 1.8
 */
export const DifficultyPicker: React.FC = () => {
  const { state, startGeneration } = useGameContextExtended();

  const handleStartGame = (difficulty: Difficulty) => {
    startGeneration(difficulty);
  };

  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

  return (
    <div className="difficulty-picker">
      <h1>Sudoku</h1>
      {state.generationError && (
        <div className="error-banner" role="alert">
          Failed to generate puzzle. Please try again.
        </div>
      )}
      <div className="difficulty-buttons">
        {difficulties.map((diff) => (
          <button
            key={diff}
            onClick={() => handleStartGame(diff)}
            className={`difficulty-button ${diff}`}
            disabled={state.phase === 'active' || (state.difficulty === diff && state.generationAttempts > 0 && !state.generationError)}
          >
            {diff.charAt(0).toUpperCase() + diff.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
};
