import { useGameStore } from '../store/gameStore';
import { useEffect, useState } from 'react';
import { audio } from '../utils/audio';
import { useTranslation } from 'react-i18next';

export function GameHUD() {
  const { t } = useTranslation();
  const player = useGameStore((state) => state.player);
  const kills = useGameStore((state) => state.kills);
  const time = useGameStore((state) => state.time);
  const gameState = useGameStore((state) => state.gameState);

  if (gameState !== 'PLAYING' && gameState !== 'LEVEL_UP') return null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const healthPercent = (player.health / player.maxHealth) * 100;
  const expPercent = (player.exp / player.expToNextLevel) * 100;

  const [muted, setMuted] = useState<boolean>(audio.muted);
  useEffect(() => {
    setMuted(audio.muted);
  }, []);
  const toggleAudio = () => {
    audio.toggleMute();
    setMuted(audio.muted);
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-10">
      {/* Top HUD */}
      <div
        className="absolute top-0 left-0 right-0 p-4"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 1rem)' }}
      >
        <div className="flex justify-between items-start gap-4">
          {/* Health Bar */}
          <div className="flex-1 max-w-xs">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-white text-sm font-bold drop-shadow-lg">💗 {t('combat.hp')}</span>
              <span className="text-white text-xs drop-shadow-lg">
                {Math.ceil(player.health)}/{player.maxHealth}
              </span>
            </div>
            <div className="w-full h-6 bg-black/50 border-2 border-red-900 rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-300"
                style={{ width: `${healthPercent}%` }}
              />
            </div>
          </div>

          {/* Stats */}
          <div className="flex flex-col items-end gap-1">
            {/* Audio toggle */}
            <button
              onClick={toggleAudio}
              className="pointer-events-auto mb-2 bg-black/60 px-3 py-1 rounded border border-green-600 hover:border-green-400 text-green-300 text-sm font-bold"
              aria-label="Toggle audio"
            >
              {muted ? `🔇 ${t('combat.audioOff')}` : `🔊 ${t('combat.audioOn')}`}
            </button>
            <div className="bg-black/60 px-3 py-1 rounded border border-yellow-600">
              <span className="text-yellow-400 text-sm font-bold drop-shadow-lg">⏱️ {formatTime(time)}</span>
            </div>
            <div className="bg-black/60 px-3 py-1 rounded border border-purple-600">
              <span className="text-purple-300 text-sm font-bold drop-shadow-lg">💀 {kills}</span>
            </div>
          </div>
        </div>

        {/* Level & EXP Bar */}
        <div className="mt-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-white text-sm font-bold drop-shadow-lg">⭐ {t('combat.level')} {player.level}</span>
          </div>
          <div className="w-full h-4 bg-black/50 border-2 border-blue-900 rounded overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-300"
              style={{ width: `${expPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Weapon Icons */}
      <div className="absolute bottom-0 left-0 right-0 p-4" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}>
        <div className="flex justify-center gap-2 flex-wrap">
          {player.weapons.map((weapon) => (
            <div key={weapon.type} className="bg-black/70 border-2 border-orange-600 rounded-lg p-2 min-w-[3rem] flex flex-col items-center">
              <span className="text-2xl">{getWeaponIcon(weapon.type)}</span>
              <span className="text-orange-300 text-xs font-bold mt-1">Lv.{weapon.level}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function getWeaponIcon(type: string): string {
  const icons: Record<string, string> = {
    WHIP: '⚡',
    WAND: '🪄',
    KNIFE: '🔪',
    AXE: '🪓',
    GARLIC: '🧄',
    CROSS: '✝️',
  };
  return icons[type] || '⚔️';
}
