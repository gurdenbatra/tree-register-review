import type { Decision, Proposal } from './types';

// Everything the queue can be, and every way it can change. No React, no timers, no network:
// a plain function from (state, action) to state, so each rule has a test in queue.test.ts.

/** The last thing that happened. It is shown on screen and read out by a screen reader. */
export type Notice =
  | { kind: 'decided'; decision: Decision }
  | { kind: 'notSaved'; decision: Decision }
  | { kind: 'reopened'; proposal: Proposal };

export interface State {
  status: 'loading' | 'ready' | 'failed';
  all: Proposal[]; // as loaded, in the order the register sent them
  decided: Decision[]; // newest first
  openId: string | null; // the proposal on the sheet
  notice: Notice | null;
}

export type Action =
  | { type: 'load' }
  | { type: 'loaded'; proposals: Proposal[] }
  | { type: 'loadFailed' }
  | { type: 'open'; id: string }
  | { type: 'step'; by: 1 | -1 }
  | { type: 'decide'; decision: Decision }
  | { type: 'saveFailed'; id: string }
  | { type: 'reopen'; id: string };

export const initial: State = { status: 'loading', all: [], decided: [], openId: null, notice: null };

/** What still needs a decision. Derived, so a reopened proposal returns to its own place in the order. */
export const pending = (s: State): Proposal[] =>
  s.all.filter((p) => !s.decided.some((d) => d.proposal.id === p.id));

export function reduce(s: State, a: Action): State {
  switch (a.type) {
    case 'load':
      return initial;
    case 'loaded':
      return { ...s, status: 'ready', all: a.proposals, openId: a.proposals[0]?.id ?? null };
    case 'loadFailed':
      return { ...s, status: 'failed' };
    case 'open':
      return { ...s, openId: a.id };
    case 'step': {
      const queue = pending(s);
      const at = queue.findIndex((p) => p.id === s.openId);
      const next = queue[Math.min(queue.length - 1, Math.max(0, at + a.by))];
      return next ? { ...s, openId: next.id } : s;
    }
    case 'decide': {
      // Optimistic: the proposal leaves the queue now. If the save fails, 'saveFailed' brings it back.
      const queue = pending(s);
      const at = queue.findIndex((p) => p.id === a.decision.proposal.id);
      if (at < 0) return s;
      const next = queue[at + 1] ?? queue[at - 1];
      return {
        ...s,
        decided: [a.decision, ...s.decided],
        openId: next?.id ?? null,
        notice: { kind: 'decided', decision: a.decision },
      };
    }
    case 'saveFailed':
    case 'reopen': {
      const decision = s.decided.find((d) => d.proposal.id === a.id);
      if (!decision) return s; // already undone by hand
      // shortcut: a failed save is matched by tree id, so it could undo a second decision made on the same tree
      // while the first save was still in flight. Give each save its own id when there is a real server.
      return {
        ...s,
        decided: s.decided.filter((d) => d !== decision),
        openId: a.id,
        notice:
          a.type === 'saveFailed'
            ? { kind: 'notSaved', decision }
            : { kind: 'reopened', proposal: decision.proposal },
      };
    }
  }
}
