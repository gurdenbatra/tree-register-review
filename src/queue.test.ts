import { describe, expect, it } from 'vitest';
import { proposals } from './data/proposals';
import { initial, pending, reduce, type State } from './queue';
import type { Decision } from './types';

const [lime, ash, chestnut] = proposals as [(typeof proposals)[0], (typeof proposals)[0], (typeof proposals)[0]];
const loaded = reduce(initial, { type: 'loaded', proposals });
const approve = (proposal = lime): Decision => ({ proposal, outcome: { kind: 'approved', values: {}, corrected: [] } });
const ids = (s: State) => pending(s).map((p) => p.id);

describe('the queue', () => {
  it('opens the first proposal once loaded', () => {
    expect(loaded.status).toBe('ready');
    expect(loaded.openId).toBe(lime.id);
  });

  it('opens nothing when the register has nothing to review', () => {
    expect(reduce(initial, { type: 'loaded', proposals: [] }).openId).toBeNull();
  });

  it('steps through the queue and stops at both ends', () => {
    const back = reduce(loaded, { type: 'step', by: -1 });
    expect(back.openId).toBe(lime.id);
    const on = reduce(loaded, { type: 'step', by: 1 });
    expect(on.openId).toBe(ash.id);
    const end = proposals.reduce((s) => reduce(s, { type: 'step', by: 1 }), loaded);
    expect(end.openId).toBe(proposals.at(-1)!.id);
  });

  it('a decision leaves the queue at once and the next proposal opens', () => {
    const s = reduce(loaded, { type: 'decide', decision: approve() });
    expect(ids(s)).not.toContain(lime.id);
    expect(s.openId).toBe(ash.id);
    expect(s.notice).toEqual({ kind: 'decided', decision: approve() });
  });

  it('deciding the last one in the queue opens the one before it', () => {
    const last = proposals.at(-1)!;
    const s = reduce({ ...loaded, openId: last.id }, { type: 'decide', decision: approve(last) });
    expect(s.openId).toBe(proposals.at(-2)!.id);
  });

  it('deciding everything leaves nothing open', () => {
    const s = proposals.reduce((state, p) => reduce(state, { type: 'decide', decision: approve(p) }), loaded);
    expect(pending(s)).toEqual([]);
    expect(s.openId).toBeNull();
  });

  it('a failed save puts the proposal back in its own place and says so', () => {
    const decided = reduce({ ...loaded, openId: ash.id }, { type: 'decide', decision: approve(ash) });
    const s = reduce(decided, { type: 'saveFailed', id: ash.id });
    expect(ids(s)).toEqual(proposals.map((p) => p.id));
    expect(s.openId).toBe(ash.id);
    expect(s.notice?.kind).toBe('notSaved');
  });

  it('a decision can be reopened later, whatever was decided after it', () => {
    let s = reduce(loaded, { type: 'decide', decision: approve(lime) });
    s = reduce(s, { type: 'decide', decision: approve(ash) });
    s = reduce(s, { type: 'reopen', id: lime.id });
    expect(ids(s)[0]).toBe(lime.id);
    expect(s.decided.map((d) => d.proposal.id)).toEqual([ash.id]);
    expect(s.openId).toBe(lime.id);
  });

  it('a save that fails after the person already undid it changes nothing', () => {
    let s = reduce(loaded, { type: 'decide', decision: approve(chestnut) });
    s = reduce(s, { type: 'reopen', id: chestnut.id });
    expect(reduce(s, { type: 'saveFailed', id: chestnut.id })).toBe(s);
  });
});
