# Tree register review

A review queue for a city's tree register. An AI agent reads field reports and proposes changes to the register. A person approves each proposal, corrects it, or sends it back with a reason. Nothing is saved without that person's yes.

Try it: https://gurdenbatra.github.io/tree-register-review/

This is a small demo. The content is invented, and there is no agent and no server behind it: `src/api.ts` stands in for both, so the loading, empty and error states can be seen and tested.

Built with React 19, TypeScript in strict mode, Vite and Tailwind CSS 4. Tested with Vitest, Testing Library, Playwright and axe.

## Run it

```bash
pnpm install
pnpm dev
```

```bash
pnpm test        # the queue's rules and the interface, in jsdom
pnpm test:e2e    # a whole review by keyboard in Chromium and WebKit, with axe on every state
```

The footer has "Try the other states": a slow connection, a failed load, a failed save and an empty queue. The same switches work from the address, for example `/?failSave`.

## Keys

| Key | What it does |
| --- | --- |
| J, K | Next and previous tree |
| A | Approve |
| E | Correct a value, then approve |
| R | Send back with a reason |
| U | Undo the last decision |
| Esc | Leave a correction or a reason |

## Decisions

**One tree is one item.** A report about one tree often changes two fields that depend on each other: the condition drops to poor, so the next action becomes replace. Reviewing the fields apart would let half of a change through.

**The source sits beside the change.** Each edit shows the old value, the new value, and the sentence from the report it rests on, with the report's date. The reviewer checks the claim against the quote without opening anything else.

**Three answers.** Approve takes the proposal as it is. Correct is for when the reviewer knows the right value: fixing it in place is faster than a round trip, and the decision records which fields were changed by hand. Send back is for when the proposal is wrong and the reviewer does not know the right value. It needs a reason, because the agent reads the reason before it proposes again.

**Doubt in words, and only when there is some.** There is no confidence score. A percentage looks exact and does not say what to check. A sentence does: "I matched this tree by its place in the row, not by a tag number." If every edit carried a warning, people would stop reading them.

**A proposal that no longer fits the record cannot be approved.** If someone changed the tree's record after the agent read it, Approve and Correct are off and the sheet says why. Send back still works.

**Undo is a list of decisions.** A message that offers undo for a few seconds and then disappears puts a time limit on fixing a mistake. That is hard on anyone who reads slowly, uses a screen reader or works by keyboard (WCAG 2.2.1). Here every decision stays under Decided and can be reopened at any time. The newest one also has an Undo link in the notice.

**A decision leaves the queue before it is saved.** Someone working through a queue by keyboard should not wait on each save. If the save fails, the tree returns to its own place in the queue and the notice says so, with a way to try again.

**Single keys, with a switch.** The shortcuts never fire while someone is typing, and the footer has a switch to turn them off (WCAG 2.1.4). The choice is remembered in the browser.

**Focus follows the work.** After a decision, focus moves to the next tree's title, so a screen reader reads it and Tab reaches its buttons. When the queue is finished, focus moves to "Nothing needs you."

**The look is a field sheet.** White paper, ruled lines and a label column. Green marks the value that will be saved. Red marks what needs care. There are no cards and no shadows. The only animation is the loading placeholder, and it stays still when the system asks for reduced motion.

## Where things are

| File | What it holds |
| --- | --- |
| `src/types.ts` | The words of the domain: proposal, edit, source, decision |
| `src/data/proposals.ts` | Five invented proposals |
| `src/api.ts` | The stand-in server, with switchable delay and failure |
| `src/queue.ts` | Every rule of the queue as one plain function, tested in `queue.test.ts` |
| `src/useQueue.ts` | Joins the rules to the server: load, save, roll back |
| `src/useKeys.ts` | The single-key shortcuts |
| `src/App.tsx` | The page: views, notice, shortcuts, focus, footer |
| `src/components/Sheet.tsx` | One tree, its edits and the three answers |
| `src/components/QueueList.tsx` | The trees that still need a decision |
| `src/components/Decided.tsx` | Past decisions, each with Reopen |
| `src/App.test.tsx` | The interface, tested the way a person uses it |
| `e2e/review.spec.ts` | Browser tests: keyboard, axe, small phone, reduced motion |

## What is not here

- A real agent or a real register. The proposals are written by hand.
- Saving a reopened decision. Only new decisions go to the stand-in server.
- A test with a screen reader by a person. The checks are axe, roles and focus in the automated tests.
- Dark colours.
- Filters, search, or a queue long enough to need them.

## Credits

Built pairing with Claude Code.

The typefaces are Mazius Display by Alberto Casagrande and Necto Mono by Marco Condello, from [Collletttivo](https://www.collletttivo.it), under the SIL Open Font License. The code is under the MIT License.
