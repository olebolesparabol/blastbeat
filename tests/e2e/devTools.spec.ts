import { expect, test } from '@playwright/test';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const TUNING_FILE = 'src/tuning.json';
const notes = () => (existsSync('playtest') ? readdirSync('playtest') : []);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => (window as any).game?.scene.isActive('Menu') && document.querySelector('.dev-panel'));
  await page.keyboard.press('Space');
  await page.waitForFunction(() => (window as any).game.scene.isActive('Game'));
});

test('F stops the game and saves a note, with a picture, and spaces and arrows can be typed', async ({ page }) => {
  const before = notes();
  await page.waitForTimeout(500);
  await page.keyboard.press('f');
  await page.locator('.dev-note textarea').pressSequentially('was wadsf too  fast');
  await page.screenshot({ path: 'test-results/note.png' });
  expect(await page.evaluate(() => (window as any).game.scene.isActive('Game'))).toBe(false);
  await page.getByRole('button', { name: "Doesn't work" }).click();
  await expect(page.locator('.dev-toast')).toHaveText('Note saved');

  const added = notes().filter((name) => !before.includes(name));
  try {
    expect(added).toHaveLength(2);
    const note = JSON.parse(readFileSync(`playtest/${added.find((name) => name.endsWith('.json'))}`, 'utf8'));
    expect(note).toMatchObject({ status: 'open', verdict: 'does not work', text: 'was wadsf too  fast', when: { section: 'Intro' }, band: ['drums'] });
    expect(readFileSync(`playtest/${added.find((name) => name.endsWith('.png'))}`).length).toBeGreaterThan(2000);
  } finally {
    added.forEach((name) => rmSync(`playtest/${name}`));
  }
  await page.waitForFunction(() => (window as any).game.scene.isActive('Game'));
  await page.keyboard.down('Space');
  await expect.poll(() => page.evaluate(() => (window as any).game.scene.getScene('Game').world.playing)).toBe(true);
});

test('a slider changes the game at once, and Save writes the file without a reload', async ({ page }) => {
  const original = readFileSync(TUNING_FILE, 'utf8');
  try {
    await page.keyboard.press('t');
    await page.getByText('Stage', { exact: true }).click();
    const speed = page.locator('[data-path="stage.speed"]');
    await speed.fill('600');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Game').world.tuning.stage.speed)).toBe(600);
    await page.getByText('Stage', { exact: true }).click();
    await page.getByText('Bass pusher (tank)').click();
    await page.getByText('Hype man').click();
    await page.screenshot({ path: 'test-results/sliders.png' });
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('.dev-toast')).toHaveText('Saved in tuning.json');
    expect(readFileSync(TUNING_FILE, 'utf8')).toBe(original.replace(/("stage": { "speed": )[\d.]+/, '$1600'));

    await page.waitForTimeout(800); // A reload would have sent us back to the menu.
    expect(await page.evaluate(() => (window as any).game.scene.isActive('Game'))).toBe(true);
    await page.getByText('Stage', { exact: true }).click();
    await speed.fill('300');
    await page.getByRole('button', { name: 'Back to saved' }).click();
    await expect(speed).toHaveValue('600');
  } finally {
    writeFileSync(TUNING_FILE, original);
  }
});

test('the director can jump to any part of the song', async ({ page }) => {
  await page.keyboard.press('t');
  await page.locator('.dev-panel select').selectOption({ label: 'Solo' });
  await page.waitForFunction(() => (window as any).game.scene.getScene('Game').world.beat.position > 63 * 16);
  expect(await page.evaluate(() => (window as any).game.scene.getScene('Game').world.band.members)).toEqual(['drums', 'bass', 'rhythm', 'lead', 'vocals']);
});

test('other websites cannot write files', async ({ request }) => {
  const response = await request.post('/__playtest/tuning', { data: {}, headers: { origin: 'https://example.com' } });
  expect(await response.text()).not.toBe('saved');
});
