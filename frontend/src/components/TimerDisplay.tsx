import React from 'react';
import { useGameContext } from '../hooks/useGameContext';
import { formatTime } from '@backend/engine/formatter';

/**
 * Renders the elapsed time in MM:SS format
 * 
 * Requirement: 5.3
 */
export const TimerDisplay: React.FC = () => {
  const { state } = useGameContext();
  
  return (
    <div className="timer-display" aria-label="Elapsed time">
      {formatTime(state.elapsedSeconds)}
    </div>
  );
};
