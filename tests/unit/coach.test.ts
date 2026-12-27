import { describe, it, expect } from 'vitest';
import { byUrgency, coachTip, runAdvice, type CoachState } from '../../src/coach';

const calm: CoachState = {
  timeSec: 30,
  ended: false,
  capacity: 10,
  parts: [{ type: 'NET', health: 100, down: false }],
  tickets: [],
};
const ticket = { severity: 3, impact: 80, ageSec: 0, effort: 5, deferred: false };

describe('the first shift guide', () => {
  it('starts by asking the player to press Start', () => {
    expect(coachTip({ ...calm, timeSec: 0 })?.key).toBe('coach.start');
  });

  it('puts a part that is down before anything else', () => {
    const tip = coachTip({ ...calm, parts: [{ type: 'NET', health: 0, down: true }], tickets: [ticket] });
    expect(tip).toEqual({ key: 'coach.down', params: { part: 'NET' } });
  });

  it('points at a serious ticket, or says capacity is short for it', () => {
    expect(coachTip({ ...calm, tickets: [ticket] })?.key).toBe('coach.ticket');
    expect(coachTip({ ...calm, capacity: 2, tickets: [ticket] })?.key).toBe('coach.capacity');
    expect(coachTip({ ...calm, tickets: [{ ...ticket, deferred: true }] })?.key).toBe('coach.steady');
  });

  it('judges the same ticket the list shows on top', () => {
    const cheap = { severity: 2, impact: 40, ageSec: 90, effort: 2, deferred: false };
    const big = { severity: 2, impact: 90, ageSec: 1, effort: 6, deferred: false };
    const parked = { severity: 3, impact: 95, ageSec: 1, effort: 1, deferred: true };
    expect([parked, cheap, big].sort(byUrgency)).toEqual([big, cheap, parked]);
    expect(coachTip({ ...calm, capacity: 3, tickets: [parked, cheap, big] })?.key).toBe('coach.capacity');
  });

  it('warns about a worn part when nothing is urgent', () => {
    expect(coachTip({ ...calm, parts: [{ type: 'DB', health: 40, down: false }] })?.key).toBe('coach.wearing');
  });

  it('says nothing once the shift is over', () => {
    expect(coachTip({ ...calm, ended: true })).toBeNull();
  });
});

describe('what went wrong', () => {
  it('stays quiet after a finished shift', () => {
    expect(runAdvice('SHIFT_COMPLETE', calm)).toEqual([]);
  });

  it('names the parts that went down and the tickets left open', () => {
    const advice = runAdvice('RATING_COLLAPSED', { ...calm, parts: [{ type: 'NET', health: 0, down: true }, { type: 'DB', health: 0, down: true }], tickets: [ticket] });
    expect(advice).toEqual([
      { key: 'advice.down', params: { part: 'NET, DB' } },
      { key: 'advice.tickets', params: { n: 1 } },
    ]);
  });

  it('always gives a reason for a failed shift', () => {
    expect(runAdvice('BUDGET_DEPLETED', calm)).toEqual([{ key: 'advice.budget' }]);
    expect(runAdvice('RATING_COLLAPSED', calm)).toEqual([{ key: 'advice.rating' }]);
  });
});
