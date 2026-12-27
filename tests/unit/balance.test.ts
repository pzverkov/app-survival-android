import { describe, it, expect } from 'vitest';
import { playShift, type Bot } from '../helpers/bots';
import type { EvalPreset } from '../../src/types';

const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);
const runs = (preset: EvalPreset, bot: Bot) => SEEDS.map((seed) => playShift(preset, seed, bot));

// Target share of shifts a competent player finishes.
const TARGETS: Array<[EvalPreset, number, number]> = [
  ['JUNIOR_MID', 0.8, 1],
  ['SENIOR', 0.4, 0.65],
  ['STAFF', 0.2, 0.45],
  ['PRINCIPAL', 0.08, 0.28],
];

describe.each(TARGETS)('%s balance', (preset, min, max) => {
  it('ends an unattended shift after one and a half to two and a half minutes', () => {
    const secs = runs(preset, 'idle').map((r) => r.durationSec).sort((a, b) => a - b);
    expect(secs[50]).toBeGreaterThanOrEqual(85);
    expect(secs[50]).toBeLessThanOrEqual(160);
  });

  it('does not reward deleting the app or skipping repairs', () => {
    const won = (bot: Bot) => runs(preset, bot).filter((r) => r.endReason === 'SHIFT_COMPLETE').length;
    expect(won('stripped')).toBe(0);
    expect(won('triage')).toBeLessThanOrEqual(SEEDS.length * 0.05);
  }, 60_000);

  it('lets a competent player finish the target share of shifts', () => {
    const won = runs(preset, 'competent').filter((r) => r.endReason === 'SHIFT_COMPLETE').length / SEEDS.length;
    expect(won).toBeGreaterThanOrEqual(min);
    expect(won).toBeLessThanOrEqual(max);
  }, 60_000);
});
