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
}): SavedProgress {
  const prev = loadProgress();
  const next: SavedProgress = {
    highScore: Math.max(prev.highScore, update.score),
    bestWave: Math.max(prev.bestWave, update.wave),
    totalHarvested: prev.totalHarvested + update.harvested,
    totalScared: prev.totalScared + update.scared,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy errors
  }

  // Notify parent frame if embedded inside the Gartenplaner app
  if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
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
        '*',
      );
    } catch {
      // Ignore cross-origin postMessage restrictions
    }
  }

  return next;
}
