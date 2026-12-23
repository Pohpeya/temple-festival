import { useState, useCallback, useRef } from 'react';
import { html } from 'htm/react';
import { TempleFairBackground } from './components/TempleFairBackground.js';
import { TempleFairWorld } from './components/TempleFairWorld.js';
import { PrizeModal } from './components/PrizeModal.js';
import { RingTossGame } from './games/RingTossGame.js';
import { BalloonDartsGame } from './games/BalloonDartsGame.js';
import { DunkTankGame } from './games/DunkTankGame.js';
import { EggLotteryGame } from './games/EggLotteryGame.js';
import { loadProgress, addBonusTickets } from './utils/storage.js';
import { sound } from './utils/audio.js';

export function App() {
  const [screen, setScreen] = useState('world');
  const [showPrizes, setShowPrizes] = useState(false);
  const [progress, setProgress] = useState(() => loadProgress());
  const [isMuted, setIsMuted] = useState(() => sound.isMuted());
  const playerPosRef = useRef({ x: 0, z: 7.5 });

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
    setScreen('world');
  }, []);

  const handleProgressUpdate = useCallback((nextProgress) => {
    setProgress(nextProgress);
  }, []);

  const handleEarnBonusTickets = useCallback((amount) => {
    const next = addBonusTickets(amount);
    setProgress(next);
  }, []);

  return html`
    <div className="h-[100dvh] w-full flex items-center justify-center bg-gradient-to-b from-[#17092b] to-[#2e1065] overflow-hidden">
      <!-- Mobile Portrait Container -->
      <div className="relative w-full max-w-[440px] h-[100dvh] flex flex-col overflow-hidden sm:rounded-[2.2rem] sm:h-[min(100dvh,860px)] sm:border-4 sm:border-amber-300/40 shadow-2xl">
        <${TempleFairBackground} dimmed=${screen !== 'world'} />

        ${screen === 'world' &&
        html`
          <${TempleFairWorld}
            progress=${progress}
            isMuted=${isMuted}
            onToggleSound=${handleToggleSound}
            onEnterGame=${handleSelectGame}
            onOpenPrizes=${() => setShowPrizes(true)}
            onEarnBonusTickets=${handleEarnBonusTickets}
            playerPosRef=${playerPosRef}
          />
          ${showPrizes &&
          html`
            <${PrizeModal}
              progress=${progress}
              onClose=${() => {
                sound.playClick();
                setShowPrizes(false);
              }}
            />
          `}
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

        ${screen === 'dunk-tank' &&
        html`
          <${DunkTankGame}
            isMuted=${isMuted}
            onToggleSound=${handleToggleSound}
            onGoHome=${handleGoHome}
            onProgressUpdate=${handleProgressUpdate}
            unlockedPrizes=${progress.unlockedPrizes}
          />
        `}

        ${screen === 'egg-lottery' &&
        html`
          <${EggLotteryGame}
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
