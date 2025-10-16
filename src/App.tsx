import { Game3DScene } from './components/Game3DScene';
import { PlayerController } from './components/PlayerController';
import { GameEngine } from './components/GameEngine';
import { GameHUD } from './components/GameHUD';
import { MenuScreen } from './components/MenuScreen';
import { LevelUpScreen } from './components/LevelUpScreen';
import { GameOverScreen } from './components/GameOverScreen';
import { AudioController } from './components/AudioController';
import { DamageFloatingText } from './components/DamageFloatingText';
import { useGameStore } from './store/gameStore';
import { DebugPanel } from './components/DebugPanel';

function App() {
  const gameState = useGameStore((state) => state.gameState);

  return (
    <div className="w-full h-dvh overflow-hidden bg-black">
      {/* 3D Scene */}
      {(gameState === 'PLAYING' || gameState === 'LEVEL_UP') && (
        <>
          <Game3DScene />
          <PlayerController />
          <GameEngine />
          <GameHUD />
          <AudioController />
          {/* Damage floating text */}
          <DamageFloatingText />
          {/* Debug overlay */}
          <DebugPanel />
        </>
      )}

      {/* UI Overlays */}
      <MenuScreen />
      <LevelUpScreen />
      <GameOverScreen />
    </div>
  );
}

export default App;
