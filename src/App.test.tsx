import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';

/** Opens the app at an address, as a visitor would. `delay=0` keeps the stand-in server instant. */
async function open(search = '') {
  window.history.replaceState(null, '', `/?delay=0${search}`);
  localStorage.clear();
  render(<App />);
  return userEvent.setup();
}
const sheet = () => screen.findByRole('article');
const title = (name: string) => screen.findByRole('heading', { level: 2, name });

describe('reviewing a proposal', () => {
  it('shows what would change, the passage it rests on, and what the agent is unsure of', async () => {
    await open();
    expect(screen.getByText('Loading the queue')).toBeInTheDocument();
    const s = within(await sheet());
    expect(s.getByRole('heading', { name: 'Mill Lane 14' })).toBeInTheDocument();
    expect(s.getByText('Tilia cordata')).toBeInTheDocument();
    expect(s.getByText('Tilia × europaea')).toBeInTheDocument();
    expect(s.getByText(/both common lime/)).toBeInTheDocument();
    expect(s.getByText('The agent is not sure.')).toBeInTheDocument();
  });

  it('approves with A, moves on, and undoes with U', async () => {
    const user = await open();
    await title('Mill Lane 14');
    await user.keyboard('a');
    expect(screen.getByRole('status')).toHaveTextContent('Mill Lane 14. Approved as proposed.');
    expect(await title('Canal Row 3')).toHaveFocus();
    await user.keyboard('u');
    expect(await title('Mill Lane 14')).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Mill Lane 14 is back in the queue.');
  });

  it('lets the person correct a value before approving, and records which one', async () => {
    const user = await open();
    await title('Mill Lane 14');
    await user.keyboard('jj');
    await title('School Yard');
    await user.click(screen.getByRole('button', { name: /^Correct/ }));
    await user.selectOptions(screen.getByLabelText('Condition'), 'fair');
    await user.click(screen.getByRole('button', { name: 'Approve with these values' }));
    await user.click(screen.getByRole('button', { name: /^Decided/ }));
    expect(within(screen.getByRole('region', { name: 'Decided' })).getByText(/Approved with your condition/)).toBeInTheDocument();
  });

  it('sends a proposal back with a reason, and typing the reason triggers no shortcut', async () => {
    const user = await open();
    await title('Mill Lane 14');
    await user.keyboard('r');
    await user.type(screen.getByLabelText('What is wrong with it?'), 'a rare error');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Mill Lane 14'); // still here: no A, R or E fired
    await user.click(screen.getByRole('button', { name: 'Send back' }));
    expect(screen.getByRole('status')).toHaveTextContent('Mill Lane 14. Sent back: a rare error.');
  });

  it('Escape leaves a correction and throws the typed value away', async () => {
    const user = await open();
    await title('Mill Lane 14');
    await user.keyboard('e');
    await user.clear(screen.getByLabelText('Species'));
    await user.keyboard('Quercus robur{Escape}');
    expect(screen.queryByLabelText('Species')).not.toBeInTheDocument();
    expect(screen.getByText('Tilia × europaea')).toBeInTheDocument();
  });

  it('will not approve a proposal whose record changed under it', async () => {
    const user = await open();
    await title('Mill Lane 14');
    await user.click(screen.getByRole('button', { name: /Station Square 2/ }));
    await title('Station Square 2');
    expect(screen.getByRole('button', { name: /^Approve/ })).toBeDisabled();
    await user.keyboard('a');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Station Square 2');
    expect(screen.getByRole('button', { name: /^Send back/ })).toBeEnabled();
  });

  it('a decision can be reopened from Decided', async () => {
    const user = await open();
    await title('Mill Lane 14');
    await user.keyboard('a');
    await user.click(screen.getByRole('button', { name: /^Decided/ }));
    await user.click(screen.getByRole('button', { name: 'Reopen Mill Lane 14' }));
    expect(await title('Mill Lane 14')).toHaveFocus();
  });

  it('single-key shortcuts can be switched off', async () => {
    const user = await open();
    await title('Mill Lane 14');
    await user.click(screen.getByRole('checkbox', { name: 'Single-key shortcuts' }));
    await user.keyboard('a');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Mill Lane 14');
    expect(localStorage.getItem('keys')).toBe('off');
  });
});

describe('when things are empty or go wrong', () => {
  it('says so when nothing needs a decision', async () => {
    await open('&empty');
    expect(await title('Nothing needs you.')).toBeInTheDocument();
  });

  it('says so when the queue is finished, and moves focus there', async () => {
    const user = await open();
    await title('Mill Lane 14');
    for (const place of ['Mill Lane 14', 'Canal Row 3', 'School Yard', 'Orchard Street 9']) {
      await user.click(await screen.findByRole('button', { name: new RegExp(place) }));
      await title(place);
      await user.keyboard('a');
    }
    await title('Station Square 2');
    await user.keyboard('r');
    await user.type(screen.getByLabelText('What is wrong with it?'), 'Already ordered.{Enter}');
    await user.click(screen.getByRole('button', { name: 'Send back' }));
    expect(await title('Nothing needs you.')).toHaveFocus();
  });

  it('offers another try when the queue does not load', async () => {
    await open('&failLoad');
    expect(await screen.findByRole('alert')).toHaveTextContent('The register did not answer.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('puts a decision back when it could not be saved, and offers another try', async () => {
    const user = await open('&failSave');
    await title('Mill Lane 14');
    await user.keyboard('a');
    expect(await screen.findByText('Not saved. Mill Lane 14 is back in the queue.')).toBeInTheDocument();
    expect(await title('Mill Lane 14')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
