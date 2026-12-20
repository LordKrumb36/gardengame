import { SavedProgress } from './types';

const STORAGE_KEY = 'garten_hops_save_v1';

const DEFAULT_SAVE: SavedProgress = {
  highScore: 0,
  bestWave: 1,
  totalHarvested: 0,
  totalScared: 0,
};

export function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      bestWave: typeof parsed.bestWave === 'number' ? parsed.bestWave : 1,
      totalHarvested: typeof parsed.totalHarvested === 'number' ? parsed.totalHarvested : 0,
      totalScared: typeof parsed.totalScared === 'number' ? parsed.totalScared : 0,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function saveProgress(update: {
  score: number;
  wave: number;
  harvested: number;
  scared: number;
  harvestedDelta?: number;
  scaredDelta?: number;
}): SavedProgress {
  const prev = loadProgress();
  const harvestedToStore = update.harvestedDelta ?? update.harvested;
  const scaredToStore = update.scaredDelta ?? update.scared;
  const next: SavedProgress = {
    highScore: Math.max(prev.highScore, update.score),
    bestWave: Math.max(prev.bestWave, update.wave),
    totalHarvested: prev.totalHarvested + harvestedToStore,
    totalScared: prev.totalScared + scaredToStore,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy errors
  }

  let targetOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  if (typeof document !== 'undefined' && document.referrer) {
    try {
      targetOrigin = new URL(document.referrer).origin;
    } catch {
      targetOrigin = '';
    }
  }

  // Notify only the embedding parent's origin, never an arbitrary origin.
  if (
    typeof window !== 'undefined' &&
    window.parent &&
    window.parent !== window &&
    targetOrigin &&
    targetOrigin !== 'null'
  ) {
    try {
      window.parent.postMessage(
        {
          type: 'GARDENGAME_SCORE',
          score: update.score,
          highScore: next.highScore,
          wave: update.wave,
          harvested: update.harvested,
          scared: update.scared,
        },
        targetOrigin,
      );
    } catch {
      // Ignore cross-origin postMessage restrictions
    }
  }

  return next;
}
