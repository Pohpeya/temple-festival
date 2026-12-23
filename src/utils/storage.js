const PROGRESS_KEY = 'temple_fair_kids_progress_v1';
const SOUND_KEY = 'temple_fair_kids_sound_muted_v1';

const DEFAULT_PROGRESS = {
  totalStars: 0,
  totalTickets: 0,
  bestRingToss: 0,
  bestBalloonDarts: 0,
  bestDunkTank: 0,
  bestEggLottery: 0,
  unlockedPrizes: [],
};

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw);
    return {
      totalStars: Number(parsed.totalStars) || 0,
      totalTickets: Number(parsed.totalTickets) || 0,
      bestRingToss: Number(parsed.bestRingToss) || 0,
      bestBalloonDarts: Number(parsed.bestBalloonDarts) || 0,
      bestDunkTank: Number(parsed.bestDunkTank) || 0,
      bestEggLottery: Number(parsed.bestEggLottery) || 0,
      unlockedPrizes: Array.isArray(parsed.unlockedPrizes) ? parsed.unlockedPrizes : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors on private browsers
  }
}

/**
 * Updates player stats after finishing a round and returns { progress, isNewBest, isNewPrize }.
 */
export function recordRoundResult(gameKey, score, stars, tickets, prizeId) {
  const prev = loadProgress();
  let isNewBest = false;
  let bestRingToss = prev.bestRingToss;
  let bestBalloonDarts = prev.bestBalloonDarts;
  let bestDunkTank = prev.bestDunkTank;
  let bestEggLottery = prev.bestEggLottery;

  if (gameKey === 'ring-toss' && score > bestRingToss) {
    bestRingToss = score;
    isNewBest = true;
  } else if (gameKey === 'balloon-darts' && score > bestBalloonDarts) {
    bestBalloonDarts = score;
    isNewBest = true;
  } else if (gameKey === 'dunk-tank' && score > bestDunkTank) {
    bestDunkTank = score;
    isNewBest = true;
  } else if (gameKey === 'egg-lottery' && score > bestEggLottery) {
    bestEggLottery = score;
    isNewBest = true;
  }

  const unlockedSet = new Set(prev.unlockedPrizes);
  const isNewPrize = Boolean(prizeId && !unlockedSet.has(prizeId));
  if (prizeId) {
    unlockedSet.add(prizeId);
  }

  const next = {
    totalStars: prev.totalStars + stars,
    totalTickets: prev.totalTickets + tickets,
    bestRingToss,
    bestBalloonDarts,
    bestDunkTank,
    bestEggLottery,
    unlockedPrizes: Array.from(unlockedSet),
  };

  saveProgress(next);
  return { progress: next, isNewBest, isNewPrize };
}

export function addBonusTickets(amount) {
  const prev = loadProgress();
  const next = {
    ...prev,
    totalTickets: prev.totalTickets + amount,
  };
  saveProgress(next);
  return next;
}

export function getSavedSoundMuted() {
  try {
    return window.localStorage.getItem(SOUND_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSoundMuted(muted) {
  try {
    window.localStorage.setItem(SOUND_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}
