import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { loadProposals, saveDecision, type Demo } from './api';
import { initial, reduce } from './queue';
import type { Outcome, Proposal } from './types';

/** Joins the queue's rules (queue.ts) to the server (api.ts): loads on start, saves each decision. */
export function useQueue(demo: Demo) {
  const [state, dispatch] = useReducer(reduce, initial);
  const [round, setRound] = useState(0); // each reload is a new round
  const settings = useRef(demo);
  useEffect(() => {
    settings.current = demo; // a save always uses the settings as they are now
  }, [demo]);

  useEffect(() => {
    let current = true; // an older round must not overwrite a newer one
    dispatch({ type: 'load' });
    loadProposals(settings.current).then(
      (proposals) => current && dispatch({ type: 'loaded', proposals }),
      () => current && dispatch({ type: 'loadFailed' }),
    );
    return () => {
      current = false;
    };
  }, [round]);

  const decide = useCallback((proposal: Proposal, outcome: Outcome) => {
    dispatch({ type: 'decide', decision: { proposal, outcome } });
    // shortcut: reopening a decision is not sent to the server, only saving is. Add it when there is a real one.
    saveDecision({ proposal, outcome }, settings.current).catch(() => dispatch({ type: 'saveFailed', id: proposal.id }));
  }, []);

  return { state, dispatch, decide, reload: () => setRound((n) => n + 1) };
}
