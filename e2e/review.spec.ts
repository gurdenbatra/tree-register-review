import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const axe = async (page: Page, where: string) =>
  expect((await new AxeBuilder({ page }).analyze()).violations, `axe: ${where}`).toEqual([]);
const title = (page: Page, name: string) => page.getByRole('heading', { level: 2, name });
// Screenshots are written only when SHOTS names a folder, so a normal run leaves no files behind.
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
};

test('a whole review by keyboard, with every state passing axe', async ({ page }, info) => {
  await page.goto('/?delay=0');
  await expect(title(page, 'Mill Lane 14')).toBeVisible();
  await axe(page, 'queue');
  await shot(page, `${info.project.name}-queue`);

  await page.keyboard.press('a');
  await expect(page.getByRole('status')).toContainText('Mill Lane 14. Approved as proposed.');
  await expect(title(page, 'Canal Row 3')).toBeFocused();

  await page.keyboard.press('j');
  await expect(title(page, 'School Yard')).toBeFocused();
  await page.keyboard.press('e');
  await expect(page.getByLabel('Condition')).toBeFocused();
  await axe(page, 'correcting');
  await shot(page, `${info.project.name}-correct`);
  await page.getByLabel('Condition').selectOption('fair');
  await page.getByRole('button', { name: 'Approve with these values' }).click();
  await expect(page.getByRole('status')).toContainText('School Yard. Approved with your condition.');

  await page.keyboard.press('u');
  await expect(title(page, 'School Yard')).toBeFocused();

  await page.getByRole('button', { name: /Station Square 2/ }).click();
  await expect(page.getByRole('button', { name: /^Approve/ })).toBeDisabled();
  await page.keyboard.press('r');
  await expect(page.getByLabel('What is wrong with it?')).toBeFocused();
  await axe(page, 'sending back');
  await shot(page, `${info.project.name}-send-back`);
  await page.getByRole('button', { name: 'Send back' }).click(); // no reason yet: the browser refuses
  await expect(title(page, 'Station Square 2')).toBeVisible();
  await page.getByLabel('What is wrong with it?').fill('Pruning is already ordered.');
  await page.keyboard.press('Enter'); // a new line in the reason, not a submit
  await page.getByRole('button', { name: 'Send back' }).click();
  await expect(page.getByRole('status')).toContainText('Sent back: Pruning is already ordered.');

  await page.getByRole('button', { name: /^Decided/ }).click();
  await expect(page.getByRole('button', { name: 'Reopen Mill Lane 14' })).toBeVisible();
  await axe(page, 'decided');
  await shot(page, `${info.project.name}-decided`);
});

test('empty, failed and unsaved states say what happened and pass axe', async ({ page }) => {
  await page.goto('/?delay=0&empty');
  await expect(title(page, 'Nothing needs you.')).toBeVisible();
  await axe(page, 'empty');

  await page.goto('/?delay=0&failLoad');
  await expect(page.getByRole('alert')).toContainText('The register did not answer.');
  await axe(page, 'failed to load');
  await shot(page, 'failed');

  await page.goto('/?delay=0&failSave');
  await expect(title(page, 'Mill Lane 14')).toBeVisible();
  await page.keyboard.press('a');
  await expect(page.getByText('Not saved. Mill Lane 14 is back in the queue.')).toBeVisible();
  await expect(title(page, 'Mill Lane 14')).toBeVisible();
  await axe(page, 'not saved');
});

test('it fits a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?delay=0');
  await expect(title(page, 'Mill Lane 14')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await axe(page, 'small phone');
  await shot(page, 'phone');
});

test('with reduced motion nothing animates while loading', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?delay=4000');
  await expect(page.getByText('Loading the queue')).toBeVisible();
  const animation = await page.locator('[aria-busy] [aria-hidden]').evaluate((el) => getComputedStyle(el).animationName);
  expect(animation).toBe('none');
});
