import { useState, useCallback } from 'react';
import { html } from 'htm/react';
import { TempleFairBackground } from './components/TempleFairBackground.js';
import { TopBar } from './components/TopBar.js';
import { MainMenu } from './components/MainMenu.js';
import { RingTossGame } from './games/RingTossGame.js';
import { BalloonDartsGame } from './games/BalloonDartsGame.js';
import { loadProgress } from './utils/storage.js';
import { sound } from './utils/audio.js';

export function App() {
  const [screen, setScreen] = useState('menu');
  const [progress, setProgress] = useState(() => loadProgress());
  const [isMuted, setIsMuted] = useState(() => sound.isMuted());

  const handleToggleSound = useCallback(() => {
    sound.unlock();
    const nextMuted = sound.toggleMute();
    setIsMuted(nextMuted);
    if (!nextMuted) {
      sound.playClick();
    }
  }, []);

  const handleSelectGame = useCallback((game) => {
    sound.unlock();
    sound.playClick();
    setScreen(game);
  }, []);

  const handleGoHome = useCallback(() => {
    setScreen('menu');
  }, []);

  const handleProgressUpdate = useCallback((nextProgress) => {
    setProgress(nextProgress);
  }, []);

  return html`
    <div className="h-[100dvh] w-full flex items-center justify-center bg-gradient-to-b from-[#17092b] to-[#2e1065] overflow-hidden">
      <!-- Mobile Portrait Container -->
      <div className="relative w-full max-w-[440px] h-[100dvh] flex flex-col overflow-hidden sm:rounded-[2.2rem] sm:h-[min(100dvh,860px)] sm:border-4 sm:border-amber-300/40 shadow-2xl">
        <${TempleFairBackground} dimmed=${screen !== 'menu'} />

        ${screen === 'menu' &&
        html`
          <${TopBar}
            showBack=${false}
            isMuted=${isMuted}
            onToggleSound=${handleToggleSound}
            centerContent=${html`
              <div className="px-3 py-1 rounded-full bg-purple-950/65 border border-amber-300/60 text-amber-200 text-xs font-bold tracking-wide">
                🎪 ซุ้มเกมงานวัดไทย
              </div>
            `}
          />
          <${MainMenu} progress=${progress} onSelectGame=${handleSelectGame} />
        `}

        ${screen === 'ring-toss' &&
        html`
          <${RingTossGame}
            isMuted=${isMuted}
            onToggleSound=${handleToggleSound}
            onGoHome=${handleGoHome}
            onProgressUpdate=${handleProgressUpdate}
            unlockedPrizes=${progress.unlockedPrizes}
          />
        `}

        ${screen === 'balloon-darts' &&
        html`
          <${BalloonDartsGame}
            isMuted=${isMuted}
            onToggleSound=${handleToggleSound}
            onGoHome=${handleGoHome}
            onProgressUpdate=${handleProgressUpdate}
            unlockedPrizes=${progress.unlockedPrizes}
          />
        `}
      </div>
    </div>
  `;
}
