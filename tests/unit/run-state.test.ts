import { describe, it, expect, afterEach, vi } from 'vitest';
import { GameSim } from '../../src/sim';
import { loadScoreboard } from '../../src/scoreboard';

const BOUNDS = { width: 800, height: 600 };

function play(sim: GameSim, ticks: number) {
  sim.setRunning(true);
  for (let i = 0; i < ticks; i++) sim.tick();
}

describe('reset', () => {
  it('leaves a used sim identical to a fresh one', () => {
    const used = new GameSim();
    used.reset(BOUNDS, { seed: 1 });
    used.link(used.components[5]!.id, used.components[0]!.id);
    play(used, 1200);
    used.reset(BOUNDS, { seed: 7 });
    const fresh = new GameSim();
    fresh.reset(BOUNDS, { seed: 7 });
    // incidentHandlers are per-instance closures, so they never compare equal.
    expect({ ...used, incidentHandlers: null }).toEqual({ ...fresh, incidentHandlers: null });
  });

  it('lets a second run end', () => {
    const sim = new GameSim();
    for (const seed of [1, 2]) {
      sim.reset(BOUNDS, { seed });
      sim.budget = -1000;
      play(sim, 5);
      expect(sim.lastRun?.seed).toBe(seed);
    }
  });
});

describe('auto-target', () => {
  it('removes an upward dependency that skips layers before one that does not', () => {
    const sim: any = new GameSim();
    sim.reset(BOUNDS, { seed: 1 });
    const id = (t: string) => sim.components.find((c: any) => c.type === t).id;
    sim.links = [{ from: id('VM'), to: id('UI') }, { from: id('DB'), to: id('UI') }];
    expect(sim.chooseWorstViolation().fromType).toBe('DB');
  });
});

describe('loadScoreboard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('drops entries that would break rendering', () => {
    const good = { runId: 'a', finalScore: 1, durationSec: 2, architectureDebt: 0, rating: 5, endedAtTs: 3 };
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify([null, {}, good]) });
    expect(loadScoreboard()).toEqual([good]);
  });
});
