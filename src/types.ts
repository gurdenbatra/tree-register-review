// The words of the domain. Every other file speaks in these.

export type Field = 'species' | 'condition' | 'action';

export const FIELD_LABEL: Record<Field, string> = {
  species: 'Species',
  condition: 'Condition',
  action: 'Next action',
};

/** Fields with a fixed list of values. Species is free text. */
export const CHOICES: Partial<Record<Field, readonly string[]>> = {
  condition: ['good', 'fair', 'poor', 'dead'],
  action: ['none', 'water', 'prune', 'replace'],
};

/** The passage in a field report that an edit rests on. */
export interface Source {
  report: string;
  date: string;
  quote: string;
}

/** One field the agent wants to change. `doubt` is set only when the agent could not settle something. */
export interface Edit {
  field: Field;
  from: string;
  to: string;
  source: Source;
  doubt?: string;
}

/** One tree and everything the agent proposes for it. `stale` says why the proposal no longer fits the record. */
export interface Proposal {
  id: string;
  place: string;
  summary: string;
  edits: Edit[];
  stale?: string;
}

export type Outcome =
  | { kind: 'approved'; values: Partial<Record<Field, string>>; corrected: Field[] }
  | { kind: 'sentBack'; reason: string };

export interface Decision {
  proposal: Proposal;
  outcome: Outcome;
}
