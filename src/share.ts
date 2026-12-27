// A short result a player can paste anywhere, so others can try the same shift.
import type { RunResult } from './types';

export function shareText(run: RunResult, grade: string, challengeId: string | null, url: string, scenario?: string): string {
  const [, kind, date] = challengeId?.match(/^(daily|weekly)-(.+)$/) ?? [];
  const which = kind ? `${kind} shift ${date}` : scenario ? `scenario ${scenario}` : `${run.preset} seed ${run.seed}`;
  const time = `${Math.floor(run.durationSec / 60)}:${String(run.durationSec % 60).padStart(2, '0')}`;
  const outcome = run.endReason === 'SHIFT_COMPLETE' ? 'Survived' : 'Lasted';
  return `App Survival, ${which}\n${outcome} ${time} | grade ${grade} | ${run.rating.toFixed(1)} stars | ${run.finalScore} pts\n${url}`;
}
