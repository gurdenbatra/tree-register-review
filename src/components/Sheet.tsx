import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { CHOICES, FIELD_LABEL, type Edit, type Field, type Outcome, type Proposal } from '../types';
import { useKeys } from '../useKeys';

interface Props {
  proposal: Proposal;
  keysOn: boolean;
  /** True when the person got here by a key or a decision, so the title should take focus and be read out. */
  takeFocus: boolean;
  onDecide: (outcome: Outcome) => void;
}

type Mode = 'read' | 'correct' | 'sendBack';

/** One tree and what the agent proposes for it, with the three things a person can do about it. */
export function Sheet({ proposal, keysOn, takeFocus, onDecide }: Props) {
  const proposed = () => Object.fromEntries(proposal.edits.map((e) => [e.field, e.to])) as Partial<Record<Field, string>>;
  const [mode, setMode] = useState<Mode>('read');
  const [values, setValues] = useState(proposed);
  const [reason, setReason] = useState('');
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (takeFocus) title.current?.focus();
  }, [takeFocus]);

  const approve = () => {
    if (proposal.stale) return;
    const corrected = proposal.edits.filter((e) => values[e.field] !== e.to).map((e) => e.field);
    onDecide({ kind: 'approved', values, corrected });
  };
  const cancel = () => {
    setMode('read');
    setValues(proposed);
    setReason('');
    title.current?.focus();
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === 'correct') approve();
    else onDecide({ kind: 'sentBack', reason: reason.trim() });
  };
  const escape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') cancel();
  };

  useKeys(
    mode === 'read'
      ? { a: approve, e: () => !proposal.stale && setMode('correct'), r: () => setMode('sendBack') }
      : {},
    keysOn,
  );

  return (
    <article aria-labelledby="sheet-title">
      <h2 id="sheet-title" ref={title} tabIndex={-1} className="font-display text-3xl leading-none sm:text-4xl">
        {proposal.place}
      </h2>
      <p className="label mt-2">Tree {proposal.id}</p>
      <p className="mt-4 max-w-prose text-lg">{proposal.summary}</p>

      {proposal.stale && (
        <p className="mt-4 max-w-prose border-l-4 border-sorrel pl-3">
          <strong className="text-sorrel">The record changed after the agent read it.</strong> {proposal.stale} It cannot
          be approved as it stands. Send it back and the agent will read the record again.
        </p>
      )}

      <form onSubmit={submit} onKeyDown={escape}>
        <dl className="mt-6 border-t border-ink">
          {proposal.edits.map((edit, i) => (
            <Row
              key={edit.field}
              edit={edit}
              editing={mode === 'correct'}
              first={i === 0}
              value={values[edit.field] ?? ''}
              onChange={(value) => setValues({ ...values, [edit.field]: value })}
            />
          ))}
        </dl>

        {mode === 'sendBack' && (
          <div className="mt-6">
            <label htmlFor="reason" className="block font-bold">
              What is wrong with it?
            </label>
            <p id="reason-help" className="text-muted">
              The agent reads this before it proposes again.
            </p>
            <textarea id="reason" aria-describedby="reason-help" className="field mt-2" rows={3} required autoFocus value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {mode === 'read' ? (
            <>
              <button type="button" className="button button-main" disabled={!!proposal.stale} onClick={approve}>
                Approve {keysOn && <kbd>A</kbd>}
              </button>
              <button type="button" className="button" disabled={!!proposal.stale} onClick={() => setMode('correct')}>
                Correct {keysOn && <kbd>E</kbd>}
              </button>
              <button type="button" className="button" onClick={() => setMode('sendBack')}>
                Send back {keysOn && <kbd>R</kbd>}
              </button>
            </>
          ) : (
            <>
              <button type="submit" className="button button-main">
                {mode === 'correct' ? 'Approve with these values' : 'Send back'}
              </button>
              <button type="button" className="button" onClick={cancel}>
                Cancel {keysOn && <kbd>Esc</kbd>}
              </button>
            </>
          )}
        </div>
      </form>
    </article>
  );
}

interface RowProps {
  edit: Edit;
  editing: boolean;
  first: boolean;
  value: string;
  onChange: (value: string) => void;
}

/** One proposed change: the old value, the new one, the passage it rests on, and any doubt. */
function Row({ edit, editing, first, value, onChange }: RowProps) {
  const id = `value-${edit.field}`;
  const choices = CHOICES[edit.field];
  return (
    <div className="grid gap-x-6 gap-y-1 border-b border-rule py-4 sm:grid-cols-[8rem_1fr]">
      <dt className="label pt-1">{editing ? <label htmlFor={id}>{FIELD_LABEL[edit.field]}</label> : FIELD_LABEL[edit.field]}</dt>
      <dd>
        <p className="text-lg">
          <span className="sr-only">Now: </span>
          <del className="text-muted">{edit.from}</del>
        </p>
        {editing ? (
          choices ? (
            <select id={id} className="field mt-1" autoFocus={first} value={value} onChange={(e) => onChange(e.target.value)}>
              {choices.map((choice) => (
                <option key={choice}>{choice}</option>
              ))}
            </select>
          ) : (
            <input id={id} className="field mt-1" autoFocus={first} required value={value} onChange={(e) => onChange(e.target.value)} />
          )
        ) : (
          <p className="text-lg">
            <span className="sr-only">Proposed: </span>
            <ins className="font-bold text-moss no-underline">{edit.to}</ins>
          </p>
        )}
        <figure className="mt-3 max-w-prose">
          <blockquote className="border-l border-ink pl-3">“{edit.source.quote}”</blockquote>
          <figcaption className="label mt-1 pl-3">
            {edit.source.report}, {edit.source.date}
          </figcaption>
        </figure>
        {edit.doubt && (
          <p className="mt-3 max-w-prose">
            <strong>The agent is not sure.</strong> {edit.doubt}
          </p>
        )}
      </dd>
    </div>
  );
}
