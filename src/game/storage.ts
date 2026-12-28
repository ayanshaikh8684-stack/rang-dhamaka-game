import { BOARD_SIZE, type SavedGameState } from './types';

const BEST_SCORE_KEY = 'rang_dhamaka_best_v1';
const LEGACY_BEST_SCORE_KEY = 'block_blast_hi_best_v1';
const GAME_STATE_KEY = 'rang_dhamaka_state_v1';
const LEGACY_GAME_STATE_KEY = 'block_blast_hi_state_v1';

export function loadBestScore(): number {
  try {
    const raw =
      window.localStorage.getItem(BEST_SCORE_KEY) ??
      window.localStorage.getItem(LEGACY_BEST_SCORE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(Math.floor(Math.max(0, score))));
  } catch {
    // ignore storage errors
  }
}

export function loadSavedGame(): SavedGameState | null {
  try {
    const raw =
      window.localStorage.getItem(GAME_STATE_KEY) ??
      window.localStorage.getItem(LEGACY_GAME_STATE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SavedGameState;
    if (
      !data ||
      !Array.isArray(data.board) ||
      data.board.length !== BOARD_SIZE ||
      !Array.isArray(data.tray) ||
      data.tray.length !== 3 ||
      typeof data.score !== 'number'
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function saveGameState(state: SavedGameState): void {
  try {
    window.localStorage.setItem(GAME_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function clearSavedGame(): void {
  try {
    window.localStorage.removeItem(GAME_STATE_KEY);
  } catch {
    // ignore storage errors
  }
}
