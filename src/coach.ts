// Plain guidance for new players: what to do now, and why a shift failed.
import type { EndReason } from './types';

export type CoachState = {
  timeSec: number;
  ended: boolean;
  capacity: number;
  parts: { type: string; health: number; down: boolean }[];
  tickets: (Urgency & { effort: number })[];
};

type Urgency = { severity: number; impact: number; ageSec: number; deferred: boolean };

/** Backlog order: deferred last, then severity, impact and age. */
export function byUrgency(a: Urgency, b: Urgency): number {
  return Number(a.deferred) - Number(b.deferred) || b.severity - a.severity || b.impact - a.impact || b.ageSec - a.ageSec;
}

export type Hint = { key: string; params?: Record<string, string | number> };

const WORN_BELOW = 50;

export function coachTip(s: CoachState): Hint | null {
  if (s.ended) return null;
  if (s.timeSec === 0) return { key: 'coach.start' };
  const down = s.parts.find((p) => p.down);
  if (down) return { key: 'coach.down', params: { part: down.type } };
  const top = [...s.tickets].sort(byUrgency)[0];
  if (top && !top.deferred && top.severity >= 2) return { key: s.capacity >= top.effort ? 'coach.ticket' : 'coach.capacity' };
  const worn = s.parts.find((p) => p.health < WORN_BELOW);
  if (worn) return { key: 'coach.wearing', params: { part: worn.type } };
  return { key: 'coach.steady' };
}

export function runAdvice(reason: EndReason, s: CoachState): Hint[] {
  if (reason === 'SHIFT_COMPLETE') return [];
  const out: Hint[] = [];
  if (reason === 'BUDGET_DEPLETED') out.push({ key: 'advice.budget' });
  const down = s.parts.filter((p) => p.down).map((p) => p.type);
  if (down.length) out.push({ key: 'advice.down', params: { part: down.join(', ') } });
  const open = s.tickets.filter((t) => !t.deferred).length;
  if (open) out.push({ key: 'advice.tickets', params: { n: open } });
  if (!out.length) out.push({ key: 'advice.rating' });
  return out.slice(0, 2);
}
