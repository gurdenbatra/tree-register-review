import type { Proposal } from '../types';

interface Props {
  queue: Proposal[];
  openId: string | null;
  onOpen: (id: string) => void;
}

/** The trees that still need a decision. The open one is marked for the eye and for a screen reader. */
export function QueueList({ queue, openId, onOpen }: Props) {
  return (
    <nav aria-label="Needs you">
      <ol className="border-t border-ink">
        {queue.map((proposal) => {
          const open = proposal.id === openId;
          return (
            <li key={proposal.id} className="border-b border-rule">
              <button
                type="button"
                aria-current={open || undefined}
                onClick={() => onOpen(proposal.id)}
                className={`flex min-h-11 w-full items-baseline justify-between gap-3 px-3 py-2 text-left hover:bg-wash ${open ? 'bg-wash font-bold shadow-[inset_3px_0_0_var(--color-ink)]' : ''}`}
              >
                <span>{proposal.place}</span>
                <span className="label font-normal">{proposal.stale ? 'changed' : proposal.edits.length === 1 ? '1 edit' : `${proposal.edits.length} edits`}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
