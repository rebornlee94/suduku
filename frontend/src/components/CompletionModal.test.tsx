import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CompletionModal } from './CompletionModal';
import { GameContext } from '../state/GameContext';
import { initialState } from '../state/gameReducer';
import type { GameState } from '@backend/types';

/**
 * Unit tests for <CompletionModal />
 *
 * Requirements: 4.1, 4.2
 */

function renderCompletionModal(overrides: Partial<GameState>) {
  const state: GameState = { ...initialState, ...overrides };

  render(
    <GameContext.Provider value={{ state, dispatch: () => {} }}>
      <CompletionModal />
    </GameContext.Provider>
  );
}

describe('<CompletionModal />', () => {
  it('renders nothing when the game is not completed', () => {
    renderCompletionModal({ phase: 'active' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders the elapsed time in MM:SS format when completed', () => {
    renderCompletionModal({ phase: 'completed', elapsedSeconds: 125, hintCount: 0 });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('02:05')).toBeInTheDocument();
  });

  it('renders the hint count when completed', () => {
    renderCompletionModal({ phase: 'completed', elapsedSeconds: 0, hintCount: 4 });
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  it('provides a "Play Again" button', () => {
    renderCompletionModal({ phase: 'completed' });
    expect(screen.getByRole('button', { name: /play again/i })).toBeInTheDocument();
  });
});
