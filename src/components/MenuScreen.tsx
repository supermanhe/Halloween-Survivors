import { useGameStore } from '../store/gameStore';
import { audio } from '../utils/audio';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

export function MenuScreen() {
  const { t, i18n } = useTranslation();
  const gameState = useGameStore((state) => state.gameState);
  const setGameState = useGameStore((state) => state.setGameState);
  const reset = useGameStore((state) => state.reset);

  if (gameState !== 'MENU') return null;

  const handleStart = async () => {
    console.log('[Menu] Start clicked -> reset + PLAYING');
    reset();
    setGameState('PLAYING');
    await audio.unlock();
    audio.startBGM();
  };

  const currentLang = (i18n.resolvedLanguage || i18n.language || 'en').toLowerCase();
  const isActive = (code: string) => currentLang.startsWith(code);

  const switchLang = (code: 'zh' | 'ja' | 'en') => {
    i18n.changeLanguage(code);
    try {
      // persist manually for robustness (i18next usually handles this)
      window.localStorage.setItem('i18nextLng', code);
    } catch {}
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-purple-950 via-black to-orange-950 z-50 flex flex-col items-center justify-center p-4">
      {/* Lang Switcher */}
      <div className="absolute top-4 right-4">
        <div className="flex items-center gap-1 bg-black/50 border-2 border-orange-600 rounded-full p-1">
          <button
            onClick={() => switchLang('zh')}
            className={clsx(
              'px-3 py-1 text-sm rounded-full transition-colors',
              isActive('zh') ? 'bg-orange-600 text-white' : 'text-gray-200 hover:bg-white/10'
            )}
            aria-label="Switch to Chinese"
          >
            {t('menu.lang_zh')}
          </button>
          <button
            onClick={() => switchLang('ja')}
            className={clsx(
              'px-3 py-1 text-sm rounded-full transition-colors',
              isActive('ja') ? 'bg-orange-600 text-white' : 'text-gray-200 hover:bg-white/10'
            )}
            aria-label="Switch to Japanese"
          >
            {t('menu.lang_ja')}
          </button>
          <button
            onClick={() => switchLang('en')}
            className={clsx(
              'px-3 py-1 text-sm rounded-full transition-colors',
              isActive('en') ? 'bg-orange-600 text-white' : 'text-gray-200 hover:bg-white/10'
            )}
            aria-label="Switch to English"
          >
            {t('menu.lang_en')}
          </button>
        </div>
      </div>

      {/* Title */}
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-red-500 to-purple-600 drop-shadow-[0_0_30px_rgba(255,100,0,0.8)] mb-4 animate-pulse">
          🎃 {t('menu.title')} 🎃
        </h1>
        <p className="text-xl md:text-2xl text-yellow-300 drop-shadow-lg">
          {t('menu.subtitle')}
        </p>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12 max-w-2xl">
        <div className="bg-black/50 border-2 border-orange-600 rounded-lg p-4 text-center">
          <span className="text-3xl mb-2 block">👻</span>
          <p className="text-white text-sm">{t('menu.feature1')}</p>
        </div>
        <div className="bg-black/50 border-2 border-orange-600 rounded-lg p-4 text-center">
          <span className="text-3xl mb-2 block">⚔️</span>
          <p className="text-white text-sm">{t('menu.feature2')}</p>
        </div>
        <div className="bg-black/50 border-2 border-orange-600 rounded-lg p-4 text-center">
          <span className="text-3xl mb-2 block">📱</span>
          <p className="text-white text-sm">{t('menu.feature_pc')}</p>
        </div>
        <div className="bg-black/50 border-2 border-orange-600 rounded-lg p-4 text-center">
          <span className="text-3xl mb-2 block">📲</span>
          <p className="text-white text-sm">{t('menu.feature_mobile')}</p>
        </div>
      </div>

      {/* Start Button */}
      <button
        onClick={handleStart}
        className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white text-2xl md:text-3xl font-bold py-6 px-12 rounded-full border-4 border-yellow-400 shadow-[0_0_40px_rgba(255,100,0,0.8)] hover:shadow-[0_0_60px_rgba(255,100,0,1)] transform hover:scale-110 active:scale-95 transition-all duration-200 animate-pulse"
      >
        🎮 {t('menu.start')} 🎮
      </button>

      {/* Controls Hint */}
      <div className="mt-8 text-center text-gray-400 text-xs md:text-sm">
        <p>{t('menu.hint1')}</p>
        <p>{t('menu.hint2')}</p>
      </div>

      {/* Footer */}
      <div className="absolute bottom-4 text-center text-gray-500 text-xs">
        <p>{t('menu.footer')}</p>
      </div>
    </div>
  );
}
