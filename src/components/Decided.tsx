import { FIELD_LABEL, type Decision } from '../types';

interface Props {
  decided: Decision[];
  onReopen: (id: string) => void;
}

/** In plain words, what was decided about a proposal. Also used for the notice after each decision. */
export function describe({ outcome }: Decision): string {
  if (outcome.kind === 'sentBack') return `Sent back: ${outcome.reason}`;
  if (outcome.corrected.length === 0) return 'Approved as proposed';
  return `Approved with your ${outcome.corrected.map((f) => FIELD_LABEL[f].toLowerCase()).join(' and ')}`;
}

/** Every decision so far, newest first. Any of them can be reopened. */
export function Decided({ decided, onReopen }: Props) {
  if (decided.length === 0) return <p className="max-w-prose text-lg">Nothing decided yet. Decisions you make appear here, and each one can be reopened.</p>;
  return (
    <ol className="border-t border-ink">
      {decided.map((decision) => (
        <li key={decision.proposal.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-rule py-3">
          <p>
            <strong>{decision.proposal.place}</strong>
            <span className="label ml-3">Tree {decision.proposal.id}</span>
            <br />
            {describe(decision)}
          </p>
          <button type="button" className="button" aria-label={`Reopen ${decision.proposal.place}`} onClick={() => onReopen(decision.proposal.id)}>
            Reopen
          </button>
        </li>
      ))}
    </ol>
  );
}
