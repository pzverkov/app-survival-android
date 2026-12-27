import { describe, it, expect, vi, afterEach } from 'vitest';
import { GameSim } from '../../src/sim';
import { gradePostmortem } from '../../src/postmortem';
import { getWeeklyChallenge } from '../../src/challenges';
import type { RunResult } from '../../src/types';

const BOUNDS = { width: 800, height: 600 };
const fresh = (): any => {
  const sim = new GameSim();
  sim.reset(BOUNDS, { seed: 1 });
  return sim;
};
const find = (sim: any, type: string) => sim.components.find((c: any) => c.type === type);

afterEach(() => vi.useRealTimers());

describe('the UI is the app', () => {
  it('cannot be deleted', () => {
    const sim = fresh();
    sim.setSelected(find(sim, 'UI').id);
    expect(sim.deleteSelected()).toBe(false);
    expect(find(sim, 'UI')).toBeDefined();
  });

  it('earns nothing and recovers nothing while it is down', () => {
    const sim = fresh();
    find(sim, 'UI').down = true;
    sim.rating = 3;
    sim.tick();
    expect(sim.score).toBe(0);
    expect(sim.rating).toBeLessThanOrEqual(3);
  });
});

it('starts a shift with a clean architecture', () => {
  const sim = fresh();
  expect(sim.architectureDebt).toBe(0);
  expect(sim.tickets).toHaveLength(0);
  expect(sim.getArchViolations()).toEqual([]);
  sim.link(find(sim, 'VM').id, find(sim, 'DB').id);
  expect(sim.architectureDebt).toBeGreaterThan(0);
});

it('stacks the starter app in rows on a narrow screen', () => {
  const sim: any = new GameSim();
  sim.reset({ width: 390, height: 355 }, { seed: 1 });
  const xs = sim.components.map((c: any) => c.x);
  const ys = sim.components.map((c: any) => c.y);
  expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(270);
  expect(new Set(ys).size).toBeGreaterThanOrEqual(3);
});

it('throws the same incidents at different builds on the same seed', () => {
  const incidents = (change: (s: any) => void) => {
    const sim: any = new GameSim();
    sim.setPreset('SENIOR');
    sim.reset({ width: 800, height: 600 }, { seed: 20261227 });
    change(sim);
    sim.setRunning(true);
    const at: string[] = [];
    const dispatch = sim.dispatchIncident.bind(sim);
    sim.dispatchIncident = (kind: string, tiers: unknown) => { at.push(sim.timeSec + ' ' + kind); dispatch(kind, tiers); };
    for (let i = 0; i < 150; i++) {
      sim.rating = 5; sim.budget = 3000; sim.securityPosture = 100;
      sim.tick();
    }
    return at;
  };
  const stock = incidents(() => {});
  const changed = incidents((s) => { s.links.splice(0, s.links.length); });
  expect(stock.length).toBeGreaterThan(1);
  expect(changed).toEqual(stock);
});

it('raises the same zero-day advisories at different builds on the same seed', () => {
  const advisories = (seed: number, change: (s: any) => void) => {
    const sim: any = new GameSim();
    sim.setPreset('SENIOR');
    sim.reset({ width: 800, height: 600 }, { seed });
    change(sim);
    sim.setRunning(true);
    for (let i = 0; i < 430; i++) { sim.rating = 5; sim.budget = 3000; sim.tick(); }
    return sim.advisories.map((a: any) => a.dep + ' ' + a.severity);
  };
  let seen = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const stock = advisories(seed, () => {});
    seen += stock.length;
    expect(advisories(seed, (s) => { s.links.splice(0, s.links.length); })).toEqual(stock);
  }
  expect(seen).toBeGreaterThan(0);
});

it('fails a request that has nowhere to go', () => {
  const sim = fresh();
  sim.unlink(find(sim, 'UI').id, find(sim, 'VM').id);
  sim.setRunning(true);
  for (let i = 0; i < 5; i++) sim.tick();
  expect(sim.reqFail).toBeGreaterThan(sim.reqOk);
});

it('a deferred ticket does not come back as a duplicate', () => {
  const sim = fresh();
  const janks = () => sim.tickets.filter((x: any) => x.kind === 'JANK');
  sim.createTicket('JANK', 'Jank', 'Performance', 1, 40, 3);
  sim.deferTicket(janks()[0].id);
  sim.createTicket('JANK', 'Jank', 'Performance', 1, 40, 3);
  expect(janks()).toHaveLength(1);
});

describe('postmortem grade follows survival', () => {
  const run = (endReason: string, durationSec: number) => ({ endReason, durationSec, rating: 1, architectureDebt: 0 }) as RunResult;

  it('gives an early collapse a D', () => {
    expect(gradePostmortem([], run('RATING_COLLAPSED', 100)).letter).toBe('D');
  });

  it('lets a finished shift earn the top grade', () => {
    expect(gradePostmortem([], run('SHIFT_COMPLETE', 540)).letter).toBe('S');
  });

  it('caps an unfinished shift at C', () => {
    expect(gradePostmortem([], run('BUDGET_DEPLETED', 400)).letter).toBe('C');
  });
});

it('the weekly challenge changes on Monday', () => {
  vi.useFakeTimers();
  const id = (iso: string) => {
    vi.setSystemTime(new Date(iso));
    return getWeeklyChallenge().id;
  };
  const monday = id('2026-03-02T12:00:00Z');
  expect(id('2026-03-08T12:00:00Z')).toBe(monday);
  expect(id('2026-03-09T12:00:00Z')).not.toBe(monday);
  expect(id('2026-03-01T12:00:00Z')).not.toBe(monday);
});
