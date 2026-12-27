import { describe, it, expect, afterEach, vi } from 'vitest';
import { GameSim } from '../../src/sim';
import { loadScoreboard } from '../../src/scoreboard';
import { isScoreSane } from '../../src/integrity';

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
    used.budget = 3000;
    used.link(used.components[5]!.id, used.components[0]!.id);
    used.applyRefactor(used.tickets.find((t) => t.kind === 'ARCHITECTURE_DEBT')!.id, 'ADD_BOUNDARY');
    expect(used.bonusScore).toBeGreaterThan(0);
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

describe('score integrity', () => {
  it('remembers an upgrade after the component is deleted', () => {
    const sim = new GameSim();
    sim.reset(BOUNDS, { seed: 1 });
    sim.selectedId = sim.components[1]!.id;
    expect(sim.upgradeSelected().ok).toBe(true);
    sim.deleteSelected();
    expect(sim.upgradesUsed).toBe(1);
  });

  it('accepts a short run that earned rewards', () => {
    const sim = new GameSim();
    sim.reset(BOUNDS, { seed: 1 });
    sim.applyReward(0, 1660);
    sim.budget = -1000;
    play(sim, 5);
    const run = sim.lastRun!;
    expect(isScoreSane(run.finalScore, run.durationSec, run.multiplier, run.bonusScore)).toBe(true);
  });

  it('accepts a run with every reward that spends all its budget on refactors', () => {
    // 15,740 from achievements, plus $6,350 of lifetime budget at 90 score per $70.
    expect(isScoreSane(15_740 + 8_164, 0, 1, 15_740 + 8_164)).toBe(true);
  });

  it('caps what rewards can explain', () => {
    expect(isScoreSane(1e9, 5, 1, 1e9)).toBe(false);
  });
});

describe('refactor bonus', () => {
  it('pays at most once per 30s of game time', () => {
    const sim = new GameSim();
    sim.reset(BOUNDS, { seed: 1 });
    const id = (type: string) => sim.components.find((c) => c.type === type)!.id;
    const refactor = () => {
      const before = sim.bonusScore;
      sim.link(id('DB'), id('UI'));
      const ticket = sim.tickets.find((t) => t.kind === 'ARCHITECTURE_DEBT')!;
      expect(sim.applyRefactor(ticket.id, 'ADD_BOUNDARY').ok).toBe(true);
      return sim.bonusScore - before;
    };

    expect(refactor()).toBe(0);
    play(sim, 30);
    expect(refactor()).toBeGreaterThan(0);
    expect(refactor()).toBe(0);
    play(sim, 30);
    expect(refactor()).toBeGreaterThan(0);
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
