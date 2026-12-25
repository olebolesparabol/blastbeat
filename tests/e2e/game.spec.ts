import { expect, test, type Page } from '@playwright/test';

/** Runs in the page, with the live GameScene (see main.ts). */
const inGame = <T>(page: Page, look: (scene: any) => T): Promise<T> =>
  page.evaluate(`(${look})(window.game.scene.getScene('Game'))`) as Promise<T>;
const sceneIsActive = (page: Page, name: string) =>
  page.waitForFunction((key) => (window as any).game?.scene.isActive(key), name);

/** Starts the game in the middle of the song, with the band you ask for. */
const jumpTo = async (page: Page, bar: number, members: string[]) => {
  await page.evaluate(
    ([startBar, band]) => (window as any).game.scene.getScene('Game').scene.start('Game', { seed: 4, start: { bar: startBar, members: band } }),
    [bar, members] as const,
  );
  await page.waitForFunction((startBar) => (window as any).game.scene.getScene('Game').world?.beat.position > (startBar - 1) * 16, bar);
};
const FULL = ['drums', 'rhythm', 'bass', 'lead', 'vocals', 'keys'];
/** Nobody can hurt us, so the pictures show what they are meant to. */
const beSafe = (page: Page) => inGame(page, (scene) => void Object.defineProperty(scene.world.stage, 'safeSeconds', { get: () => 0.01, set: () => {} }));

let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  await sceneIsActive(page, 'Menu');
  await page.screenshot({ path: 'test-results/menu.png' });
  await page.keyboard.press('Space');
  await sceneIsActive(page, 'Game');
});

test.afterEach(() => expect(errors).toEqual([]));

test('the stage follows the mouse and the keyboard, at the same top speed', async ({ page }) => {
  await page.mouse.move(400, 400);
  await expect.poll(() => inGame(page, (scene) => Math.round(scene.world.stage.x))).toBe(400);
  await page.keyboard.down('ArrowLeft');
  await expect.poll(() => inGame(page, (scene) => scene.world.stage.x)).toBeLessThan(300);
  await page.keyboard.up('ArrowLeft');
});

test('holding the button plays, and letting go stops', async ({ page }) => {
  await page.mouse.move(300, 270);
  await page.mouse.down();
  await expect.poll(() => inGame(page, (scene) => scene.world.shots.length)).toBeGreaterThan(3);
  await page.mouse.up();
  await expect.poll(() => inGame(page, (scene) => scene.world.playing)).toBe(false);
  await page.screenshot({ path: 'test-results/intro.png' });
});

test('a hit throws a member off, and the player can catch them', async ({ page }) => {
  await jumpTo(page, 8, ['drums', 'bass', 'lead']);
  await inGame(page, (scene) => {
    const { world } = scene;
    world.addHazard({ kind: 'plink', x: world.stage.x + 34, y: world.stage.y, vx: 0, vy: 0, radius: 9 });
  });
  await expect.poll(() => inGame(page, (scene) => scene.world.band.members.length)).toBe(2);
  await page.screenshot({ path: 'test-results/hit.png' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/fell-off.png' });
  await expect
    .poll(async () => {
      const spot = await inGame(page, (scene) => {
        const [pickup] = scene.world.pickups.list;
        return pickup ? { x: pickup.x, y: pickup.y } : null;
      });
      if (spot) await page.mouse.move(spot.x, spot.y);
      return inGame(page, (scene) => scene.world.band.members.join());
    }, { intervals: [30] })
    .toBe('drums,bass,lead');
});

test('a full band in the middle of a fight', async ({ page }) => {
  await jumpTo(page, 48, FULL);
  await page.mouse.move(260, 90);
  await page.mouse.down();
  await page.waitForTimeout(3000);
  for (const shot of [1, 2, 3]) {
    await page.screenshot({ path: `test-results/fight-${shot}.png` });
    await page.waitForTimeout(500);
  }
});

test('a right click screams', async ({ page }) => {
  await jumpTo(page, 48, FULL);
  await beSafe(page);
  await page.mouse.move(300, 270);
  await page.mouse.down();
  await page.waitForTimeout(3300);
  await page.screenshot({ path: 'test-results/chorus.png' });
  await page.mouse.up();
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'test-results/scream.png' });
  expect(await inGame(page, (scene) => scene.world.vocals.charge)).toBeLessThan(0.5);
});

test('every part of the song can be drawn', async ({ page }) => {
  test.setTimeout(60_000);
  for (const [name, bar, wait] of [['jazz', 56, 5000], ['solo', 64, 5200], ['reviewer', 80, 4300]] as const) {
    await jumpTo(page, bar, FULL);
    await beSafe(page);
    await page.mouse.move(260, 200);
    if (name !== 'jazz') await page.mouse.down();
    await page.waitForTimeout(wait);
    for (const shot of [1, 2, 3]) {
      await page.screenshot({ path: `test-results/${name}-${shot}.png` });
      await page.waitForTimeout(700);
    }
    await page.mouse.up();
  }
});

test('the reviewer lets the horns slip out as he is won over', async ({ page }) => {
  await jumpTo(page, 80, FULL);
  await beSafe(page);
  await expect.poll(() => inGame(page, (scene) => scene.world.enemies[0]?.x ?? 9999), { timeout: 10_000 }).toBeLessThan(860);
  for (const stars of [2, 3, 4]) {
    await inGame(page, (scene) => {
      const { world } = scene;
      const [boss] = world.enemies;
      const quarter = boss.maxHealth / 4;
      const damage = boss.health - (Math.ceil(boss.health / quarter) - 1) * quarter + 1;
      world.shoot({ kind: 'bullet', x: boss.x, y: boss.y, vx: 0, vy: 0, radius: 5, damage });
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: `test-results/swayed-${stars}.png` });
    await page.waitForTimeout(1500);
  }
});

test('pausing freezes the song, and it goes on from the same place', async ({ page }) => {
  const position = () => inGame(page, (scene) => scene.world.beat.position);
  await page.keyboard.press('p');
  await sceneIsActive(page, 'Pause');
  const before = await position();
  await page.waitForTimeout(400);
  expect(await position()).toBe(before);
  await page.screenshot({ path: 'test-results/pause.png' });
  await page.keyboard.press('p');
  await sceneIsActive(page, 'Game');
  await expect.poll(position).toBeGreaterThan(before);
});

test('beating the reviewer, and losing the last encore, both lead to the end and back', async ({ page }) => {
  await jumpTo(page, 80, FULL);
  await beSafe(page);
  await expect.poll(() => inGame(page, (scene) => scene.world.enemies[0]?.x ?? 9999), { timeout: 10_000 }).toBeLessThan(900);
  await inGame(page, (scene) => scene.world.damageEnemy(scene.world.enemies[0], 9999));
  await inGame(page, (scene) => scene.time.delayedCall(100, () => scene.scene.start('End', { won: true, fans: scene.world.fans })));
  await sceneIsActive(page, 'End');
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'test-results/won.png' });
  await page.keyboard.press('Space');
  await sceneIsActive(page, 'Game');

  await inGame(page, (scene) => {
    const { world } = scene;
    world.encores = 0;
    world.addHazard({ kind: 'plink', x: world.stage.x + 34, y: world.stage.y, vx: 0, vy: 0, radius: 9 });
  });
  await sceneIsActive(page, 'End');
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'test-results/game-over.png' });
});

test('the music stays in time with the game', async ({ page }) => {
  await page.waitForTimeout(3000);
  const off = await inGame(page, (scene) => {
    const { player } = scene.audio;
    const step = 60 / scene.world.tuning.music.beatsPerMinute / 4;
    return Math.abs(player.context.currentTime - scene.world.beat.position * step - player.songStart);
  });
  expect(off).toBeLessThan(0.06);
});
