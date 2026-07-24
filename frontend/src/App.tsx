import React from 'react';
import { GameProvider, useGameContextExtended } from './state/GameContext';
import { DifficultyPicker } from './components/DifficultyPicker';
import { GameScreen } from './components/GameScreen';
import './App.css';

const AppContent: React.FC = () => {
  const { state } = useGameContextExtended();
  const { phase } = state;

  return (
    <div className="app-container">
      {phase === 'idle' ? <DifficultyPicker /> : <GameScreen />}
    </div>
  );
};

function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}

export default App;
