// Best-score persistence. localStorage can throw (private mode, blocked
// storage, SSR), so every access is wrapped in try/catch.

const KEY = "midnight-files:best-score";

export function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(KEY);
    const n = raw === null ? 0 : Number(raw);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    window.localStorage.setItem(KEY, String(score));
  } catch {
    // Ignore: the game still works without saving.
  }
}
