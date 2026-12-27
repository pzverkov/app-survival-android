import { GameSim } from '../../src/sim';
import type { ComponentType, EvalPreset } from '../../src/types';

const HARDENING: ComponentType[] = ['AUTH', 'KEYSTORE', 'SANITIZER', 'A11Y', 'ABUSE'];

/** One action, in the order a competent player would reach for it. */
function act(sim: GameSim, repairs: boolean) {
  const select = (id: number) => sim.setSelected(id);
  const hurt = sim.components.find((c) => c.down || c.health < 50);
  if (hurt && repairs) {
    select(hurt.id);
    if (sim.repairSelected().ok) return;
  }
  // Save capacity for the worst open ticket instead of spending it on whatever fits.
  const worst = [...sim.tickets]
    .filter((t) => !t.deferred)
    .sort((a, b) => b.severity - a.severity || b.impact - a.impact)[0];
  if (worst) {
    if (worst.effort <= sim.engCapacity) {
      sim.fixTicket(worst.id);
      return;
    }
    if (sim.budget > 900 && sim.buyCapacityRefill().ok) return;
  }
  if (!repairs) return;
  const busiest = sim.components
    .filter((c) => c.tier < 3 && sim.queueDepth(c.id) > c.cap)
    .sort((a, b) => sim.queueDepth(b.id) / b.cap - sim.queueDepth(a.id) / a.cap)[0];
  if (busiest) {
    select(busiest.id);
    if (sim.upgradeSelected().ok) return;
  }
  const missing = HARDENING.find((type) => !sim.components.some((c) => c.type === type));
  if (missing && sim.budget > 1200) sim.addComponent(missing, 100, 100);
}

/**
 * idle: presses Start and nothing else. competent: repairs, fixes, upgrades and hardens.
 * triage: only fixes tickets. stripped: deletes everything behind the UI, then plays competently.
 */
export type Bot = 'idle' | 'competent' | 'triage' | 'stripped';

export function playShift(preset: EvalPreset, seed: number, bot: Bot) {
  const sim = new GameSim();
  sim.setPreset(preset);
  sim.reset({ width: 800, height: 600 }, { seed });
  if (bot === 'stripped') {
    for (const c of [...sim.components]) {
      sim.setSelected(c.id);
      sim.deleteSelected();
    }
  }
  sim.setRunning(true);
  while (sim.running) {
    // A person manages about one action every two seconds.
    if (bot !== 'idle' && sim.timeSec % 2 === 0) act(sim, bot !== 'triage');
    sim.tick();
  }
  return sim.lastRun!;
}
