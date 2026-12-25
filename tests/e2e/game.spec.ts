import { expect, test, type Page } from '@playwright/test';

/** Runs in the page, with the live GameScene (see main.ts). */
const inGame = <T>(page: Page, look: (scene: any) => T): Promise<T> =>
  page.evaluate(`(${look})(window.game.scene.getScene('Game'))`) as Promise<T>;
const sceneIsActive = (page: Page, name: string) =>
  page.waitForFunction((key) => (window as any).game?.scene.isActive(key), name);

/** Starts the game in the middle of the song, with the band you ask for. */
const jumpTo = async (page: Page, bar: number, members: string[], level = 'festival') => {
  await page.evaluate(
    ([startBar, band, id]) => (window as any).game.scene.getScene('Game').scene.start('Game', { seed: 4, level: id, start: { bar: startBar, members: band } }),
    [bar, members, level] as const,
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
  test.setTimeout(90_000);
  for (const [name, bar, wait] of [['subwoofer', 16, 5200], ['hype', 33, 5600], ['breakdown', 56, 4300], ['solo', 64, 5200]] as const) {
    await jumpTo(page, bar, FULL);
    await beSafe(page);
    await page.mouse.move(300, 200);
    if (name === 'solo') await page.mouse.down();
    await page.waitForTimeout(wait);
    for (const shot of [1, 2, 3]) {
      await page.screenshot({ path: `test-results/${name}-${shot}.png` });
      await page.waitForTimeout(700);
    }
    await page.mouse.up();
  }
});

test('the DJ is found out, one mood at a time, and the critic has the last word', async ({ page }) => {
  test.setTimeout(90_000);
  await jumpTo(page, 80, FULL);
  await beSafe(page);
  await expect.poll(() => inGame(page, (scene) => scene.world.enemies[0]?.x ?? 9999), { timeout: 10_000 }).toBeLessThan(870);
  await page.waitForTimeout(1500);
  for (const shot of [1, 2, 3]) {
    await page.waitForTimeout(700);
    await page.screenshot({ path: `test-results/dj-${shot}.png` });
  }
  for (const mood of [2, 3, 4, 5]) {
    await inGame(page, (scene) => {
      const { world } = scene;
      const boss = world.enemies.find((enemy: any) => enemy.kind === 'dj');
      const quarter = boss.maxHealth / 4;
      const damage = boss.health - (Math.ceil(boss.health / quarter) - 1) * quarter + 1;
      world.shoot({ kind: 'bullet', x: boss.x, y: boss.y, vx: 0, vy: 0, radius: 5, damage });
    });
    await page.waitForTimeout(mood === 5 ? 1300 : 300);
    await page.screenshot({ path: `test-results/dj-mood-${mood}.png` });
    if (mood < 5) await page.waitForTimeout(2200);
  }
  await sceneIsActive(page, 'End');
  await page.waitForTimeout(2300);
  await page.screenshot({ path: 'test-results/review.png' });
  // The band goes on tour, and nobody is left behind.
  await page.keyboard.press('Space');
  await sceneIsActive(page, 'Game');
  await page.waitForTimeout(300);
  expect(await inGame(page, (scene) => [scene.world.level.id, scene.world.band.members.length, scene.world.beat.position < 0])).toEqual(['jazzClub', 6, true]);
});

test('the menu goes straight to the jazz club', async ({ page }) => {
  await page.reload();
  await sceneIsActive(page, 'Menu');
  await page.keyboard.press('2');
  await sceneIsActive(page, 'Game');
  expect(await inGame(page, (scene) => scene.world.level.id)).toBe('jazzClub');

  await page.reload();
  await sceneIsActive(page, 'Menu');
  await page.waitForTimeout(300);
  await page.mouse.click(480, 460);
  await sceneIsActive(page, 'Game');
  expect(await inGame(page, (scene) => scene.world.level.id)).toBe('jazzClub');
});

test('every part of the jazz club can be drawn', async ({ page }) => {
  test.setTimeout(120_000);
  const visits = [['kittens', 4, 6500], ['bear', 9, 7500], ['first-solo', 20, 6000], ['crooner', 28, 7000], ['slow-dance', 36, 7500], ['big-solo', 55, 7000]] as const;
  for (const [name, bar, wait] of visits) {
    await jumpTo(page, bar, FULL, 'jazzClub');
    await beSafe(page);
    await page.mouse.move(300, 230);
    if (name.includes('solo')) await page.mouse.down();
    await page.waitForTimeout(wait);
    await page.screenshot({ path: `test-results/club-${name}.png` });
    await page.mouse.up();
  }
});

test('Don Whiskers loses his hat, and then he wants hair', async ({ page }) => {
  test.setTimeout(90_000);
  await jumpTo(page, 64, FULL, 'jazzClub');
  await beSafe(page);
  const boss = (look: string) => page.waitForFunction(`(() => { const boss = window.game.scene.getScene('Game').world.enemies.find((enemy) => enemy.kind === 'bandleader'); return boss && (${look}); })()`, undefined, { timeout: 20_000 });
  await boss('boss.mirror');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/bandleader-mirror.png' });
  await boss('boss.spraying');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/bandleader-spray.png' });
  for (const mood of [2, 3, 4, 5]) {
    await inGame(page, (scene) => {
      const { world } = scene;
      const enemy = world.enemies.find(({ kind }: any) => kind === 'bandleader');
      const quarter = enemy.maxHealth / 4;
      const wanted = enemy.health - (Math.ceil(enemy.health / quarter) - 1) * quarter + 1;
      const damage = wanted / world.numbers.power / (enemy.mirror ? 2 : 1);
      world.shoot({ kind: 'bullet', x: enemy.x, y: enemy.y, vx: 0, vy: 0, radius: 5, damage });
    });
    if (mood === 5) break;
    if (mood === 3) {
      await boss('boss.columns.length === 2');
      await page.waitForTimeout(150);
      await page.screenshot({ path: 'test-results/bandleader-columns.png' });
    }
    await page.waitForTimeout(400);
    await page.screenshot({ path: `test-results/bandleader-mood-${mood}.png` });
    await page.waitForTimeout(1500);
  }
  await page.waitForTimeout(1300);
  await page.screenshot({ path: 'test-results/bandleader-won.png' });
  await sceneIsActive(page, 'End');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/club-review.png' });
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

test('losing the last encore ends the show, and then it can start again', async ({ page }) => {
  await inGame(page, (scene) => {
    const { world } = scene;
    world.encores = 0;
    world.addHazard({ kind: 'plink', x: world.stage.x, y: world.stage.y, vx: 0, vy: 0, radius: 9 });
  });
  await sceneIsActive(page, 'End');
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'test-results/game-over.png' });
  await page.keyboard.press('Space');
  await sceneIsActive(page, 'Game');
});

test('the music stays in time with the game', async ({ page }) => {
  await page.waitForTimeout(3000);
  const off = await inGame(page, (scene) => {
    const { player } = scene.audio;
    const step = 60 / scene.world.numbers.beatsPerMinute / 4;
    return Math.abs(player.context.currentTime - scene.world.beat.position * step - player.songStart);
  });
  expect(off).toBeLessThan(0.06);
});
