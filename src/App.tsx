import { useEffect, useRef, useState } from 'react';
import { demoFromUrl, type Demo } from './api';
import { Decided, describe } from './components/Decided';
import { QueueList } from './components/QueueList';
import { Sheet } from './components/Sheet';
import { pending, type Action, type Notice } from './queue';
import { useKeys } from './useKeys';
import { useQueue } from './useQueue';

type View = 'queue' | 'decided';

const say = (notice: Notice): string => {
  switch (notice.kind) {
    case 'decided':
      return `${notice.decision.proposal.place}. ${describe(notice.decision).replace(/\.$/, '')}.`; // a typed reason may end in its own full stop
    case 'notSaved':
      return `Not saved. ${notice.decision.proposal.place} is back in the queue.`;
    case 'reopened':
      return `${notice.proposal.place} is back in the queue.`;
  }
};

/** The page: which view is showing, the shortcuts, and where focus goes after each move. */
export function App() {
  const [demo, setDemo] = useState<Demo>(() => demoFromUrl(window.location.search));
  const { state, dispatch, decide, reload } = useQueue(demo);
  const [view, setView] = useState<View>('queue');
  const [keysOn, setKeysOn] = useState(() => localStorage.getItem('keys') !== 'off');
  const [moved, setMoved] = useState(false); // until the person acts, focus stays where the browser put it
  const emptyTitle = useRef<HTMLHeadingElement>(null);

  const queue = pending(state);
  const open = queue.find((p) => p.id === state.openId);
  const { notice } = state;

  const go = (action: Action) => {
    setMoved(true);
    setView('queue');
    dispatch(action);
  };
  const undo = () => {
    if (notice?.kind === 'decided') go({ type: 'reopen', id: notice.decision.proposal.id });
  };

  useKeys(view === 'queue' ? { j: () => go({ type: 'step', by: 1 }), k: () => go({ type: 'step', by: -1 }), u: undo } : {}, keysOn);

  const empty = state.status === 'ready' && view === 'queue' && queue.length === 0;
  useEffect(() => {
    if (empty && moved) emptyTitle.current?.focus(); // the last decision removed the sheet that had focus
  }, [empty, moved]);

  const setKeys = (on: boolean) => {
    setKeysOn(on);
    localStorage.setItem('keys', on ? 'on' : 'off');
  };
  const tab = (name: View, label: string, count: number) => (
    <button
      type="button"
      aria-current={view === name ? 'page' : undefined}
      onClick={() => setView(name)}
      className={`min-h-11 border-b-2 px-1 ${view === name ? 'border-ink font-bold' : 'border-transparent text-muted hover:border-rule'}`}
    >
      {label} <span className="label ml-1">{count}</span>
    </button>
  );

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-t-[3px] border-ink pt-4">
        <h1 className="font-display text-2xl leading-none">Tree register</h1>
        <nav aria-label="Views" className="flex gap-6">
          {tab('queue', 'Needs you', queue.length)}
          {tab('decided', 'Decided', state.decided.length)}
        </nav>
      </header>

      <div role="status" aria-live={notice?.kind === 'notSaved' ? 'assertive' : 'polite'} className="mt-4 min-h-11">
        {notice && (
          <p className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 ${notice.kind === 'notSaved' ? 'border-l-4 border-sorrel' : 'bg-wash'}`}>
            <span>{say(notice)}</span>
            {notice.kind === 'decided' && (
              <button type="button" className="min-h-8" onClick={undo}>
                <span className="underline underline-offset-4">Undo</span> {keysOn && <kbd>U</kbd>}
              </button>
            )}
            {notice.kind === 'notSaved' && (
              <button type="button" className="underline underline-offset-4" onClick={() => decide(notice.decision.proposal, notice.decision.outcome)}>
                Try again
              </button>
            )}
          </p>
        )}
      </div>

      <main className="mt-6">
        {state.status === 'loading' && (
          <div aria-busy="true">
            <p className="text-lg">Loading the queue</p>
            <div aria-hidden="true" className="mt-4 space-y-3 motion-safe:animate-pulse">
              <div className="h-11 max-w-60 bg-wash" />
              <div className="h-11 max-w-60 bg-wash" />
              <div className="h-11 max-w-60 bg-wash" />
            </div>
          </div>
        )}

        {state.status === 'failed' && (
          <div role="alert">
            <h2 className="font-display text-3xl leading-none">The register did not answer.</h2>
            <p className="mt-3 max-w-prose text-lg">Nothing was lost, because nothing had loaded yet.</p>
            <button type="button" className="button button-main mt-5" onClick={reload}>
              Try again
            </button>
          </div>
        )}

        {state.status === 'ready' && view === 'decided' && (
          <section aria-labelledby="decided-title">
            <h2 id="decided-title" className="sr-only">
              Decided
            </h2>
            <Decided decided={state.decided} onReopen={(id) => go({ type: 'reopen', id })} />
          </section>
        )}

        {empty && (
          <div>
            <h2 ref={emptyTitle} tabIndex={-1} className="font-display text-3xl leading-none">
              Nothing needs you.
            </h2>
            <p className="mt-3 max-w-prose text-lg">
              {state.decided.length === 0 ? 'The agent has proposed no changes to the register.' : 'Every proposal has a decision. Each one can still be reopened.'}
            </p>
            {state.decided.length > 0 && (
              <button type="button" className="button mt-5" onClick={() => setView('decided')}>
                See what was decided
              </button>
            )}
          </div>
        )}

        {state.status === 'ready' && view === 'queue' && open && (
          <div className="grid items-start gap-10 md:grid-cols-[15rem_1fr]">
            <QueueList queue={queue} openId={open.id} onOpen={(id) => go({ type: 'open', id })} />
            <Sheet key={open.id} proposal={open} keysOn={keysOn} takeFocus={moved} onDecide={(outcome) => { setMoved(true); decide(open, outcome); }} />
          </div>
        )}
      </main>

      <footer className="mt-16 space-y-3 border-t border-ink pt-4 text-sm text-muted">
        <p>Invented content. No street, report or tree here is real.</p>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={keysOn} onChange={(e) => setKeys(e.target.checked)} />
          Single-key shortcuts
        </label>
        {keysOn && (
          <p className="label">
            <kbd>J</kbd> next <kbd>K</kbd> previous <kbd>A</kbd> approve <kbd>E</kbd> correct <kbd>R</kbd> send back <kbd>U</kbd> undo
          </p>
        )}
        <details>
          <summary className="min-h-11 cursor-pointer py-2">Try the other states</summary>
          <div className="flex flex-col gap-1 pb-2">
            {(
              [
                ['Slow connection', demo.delay > 1000, { delay: demo.delay > 1000 ? 400 : 2500 }],
                ['Saving fails', demo.failSave, { failSave: !demo.failSave }],
                ['Loading fails', demo.failLoad, { failLoad: !demo.failLoad }],
                ['Empty queue', demo.empty, { empty: !demo.empty }],
              ] as const
            ).map(([label, on, change]) => (
              <label key={label} className="flex min-h-11 items-center gap-2">
                <input type="checkbox" checked={on} onChange={() => setDemo({ ...demo, ...change })} />
                {label}
              </label>
            ))}
            <button type="button" className="button mt-2 self-start" onClick={reload}>
              Load the queue again
            </button>
          </div>
        </details>
      </footer>
    </div>
  );
}
