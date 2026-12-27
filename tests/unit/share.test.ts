import { describe, it, expect } from 'vitest';
import { shareText } from '../../src/share';

const run: any = { endReason: 'SHIFT_COMPLETE', durationSec: 540, rating: 4.62, finalScore: 5230, preset: 'SENIOR', seed: 42 };

describe('the shareable result', () => {
  it('names the daily shift so others can play the same one', () => {
    expect(shareText(run, 'A', 'daily-2026-12-27', 'https://x.test/')).toBe(
      'App Survival, daily shift 2026-12-27\nSurvived 9:00 | grade A | 4.6 stars | 5230 pts\nhttps://x.test/',
    );
  });

  it('names a scenario, since its seed alone does not replay the timeline', () => {
    expect(shareText(run, 'B', null, 'https://x.test/', 'Release Train')).toContain('App Survival, scenario Release Train\n');
  });

  it('gives the seed for any other run and says when the shift failed', () => {
    expect(shareText({ ...run, endReason: 'RATING_COLLAPSED', durationSec: 104 }, 'D', null, 'https://x.test/')).toBe(
      'App Survival, SENIOR seed 42\nLasted 1:44 | grade D | 4.6 stars | 5230 pts\nhttps://x.test/',
    );
  });
});
