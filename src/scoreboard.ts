import type { ScoreEntry } from './types';
import { sealStorageKey, verifyStorageKey } from './integrity';

// Bumped when a balance change makes earlier scores incomparable.
const KEY = 'asr:scoreboard:v2';
const MAX = 20;

export function loadScoreboard(): ScoreEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Storage is shared with every page on the origin, so entries are untrusted.
    return (parsed as ScoreEntry[]).filter(e => [e?.finalScore, e?.durationSec, e?.architectureDebt, e?.rating, e?.endedAtTs].every(Number.isFinite));
  } catch {
    return [];
  }
}

export function saveScoreboard(entries: ScoreEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX)));
  } catch {
    // ignore (private browsing / quota)
  }
}

export function addScoreEntry(entry: ScoreEntry): ScoreEntry[] {
  const cur = loadScoreboard();
  // De-dupe by runId.
  const filtered = cur.filter(e => e.runId !== entry.runId);
  const next = [entry, ...filtered]
    .sort((a, b) => (b.finalScore - a.finalScore) || (b.durationSec - a.durationSec) || (b.endedAtTs - a.endedAtTs))
    .slice(0, MAX);
  saveScoreboard(next);
  return next;
}

export function clearScoreboard(): void {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(KEY + ':sig');
  } catch {
    // ignore
  }
}

export async function sealScoreboard(key: CryptoKey): Promise<void> {
  return sealStorageKey(KEY, key);
}

export async function verifyScoreboard(key: CryptoKey): Promise<boolean | null> {
  return verifyStorageKey(KEY, key);
}
