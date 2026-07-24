import React from 'react';
import { useGameContext } from '../hooks/useGameContext';
import { Header } from './Header';
import { SudokuBoard } from './SudokuBoard';
import { CompletionModal } from './CompletionModal';

/**
 * Main game screen layout
 * 
 * Requirements: 4.1, 4.2
 */
export const GameScreen: React.FC = () => {
  const { state } = useGameContext();
  const { phase } = state;

  return (
    <div className={`game-screen phase-${phase}`}>
      <Header />
      <main className="game-main">
        <SudokuBoard />
        {phase === 'paused' && (
          <div className="paused-overlay">
            <p>Game Paused</p>
          </div>
        )}
      </main>
      <CompletionModal />
    </div>
  );
};
