import { proposals } from './data/proposals';
import type { Decision, Proposal } from './types';

// A stand-in for the register's server. It waits, and it fails when asked to,
// so the loading, empty and error states can be seen and tested without a backend.

export interface Demo {
  delay: number;
  failLoad: boolean;
  failSave: boolean;
  empty: boolean;
}

/** Reads the demo settings from the address, e.g. `?delay=0&failSave`. */
export function demoFromUrl(search: string): Demo {
  const q = new URLSearchParams(search);
  const delay = Number(q.get('delay') ?? 400);
  return {
    delay: Number.isFinite(delay) && delay >= 0 ? delay : 400,
    failLoad: q.has('failLoad'),
    failSave: q.has('failSave'),
    empty: q.has('empty'),
  };
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export async function loadProposals(demo: Demo): Promise<Proposal[]> {
  await wait(demo.delay);
  if (demo.failLoad) throw new Error('The register did not answer.');
  return demo.empty ? [] : proposals;
}

export async function saveDecision(_decision: Decision, demo: Demo): Promise<void> {
  await wait(demo.delay);
  if (demo.failSave) throw new Error('The register did not save the decision.');
}
