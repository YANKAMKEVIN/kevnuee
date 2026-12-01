import { expect, test } from '@playwright/test';
import { saved, world } from './util';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('parcours joueur : entrée directe, déplacement, montée de niveau, pause, abandon, résultats, héros et terres', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await expect(page.getByTestId('ecran-titre')).toBeVisible();
  // Toute première partie : « Jouer » mène droit dans la Prairie, avec la gardienne par défaut.
  await page.getByTestId('jouer').click();
  await expect(page.getByTestId('jeu')).toBeVisible();
  await expect.poll(async () => (await world(page))?.time ?? 0).toBeGreaterThan(0.5);

  // Déplacement : joystick tactile sur téléphone, clavier sur ordinateur.
  const before = (await world(page))?.x ?? 0;
  if (test.info().project.name === 'mobile') {
    const vp = page.viewportSize() ?? { width: 400, height: 800 };
    await page.mouse.move(vp.width / 2, vp.height / 2);
    await page.mouse.down();
    await page.mouse.move(vp.width / 2 + 60, vp.height / 2, { steps: 4 });
    await page.waitForTimeout(700);
    await page.mouse.up();
  } else {
    await page.keyboard.down('d');
    await page.waitForTimeout(700);
    await page.keyboard.up('d');
  }
  expect((await world(page))?.x ?? 0).toBeGreaterThan(before + 40);

  // Première montée de niveau : on choisit une carte à la main.
  await expect(page.getByTestId('levelup')).toBeVisible({ timeout: 60_000 });
  await page.getByTestId('choix-0').click();
  await expect(page.getByTestId('levelup')).toBeHidden();
  await expect.poll(async () => (await world(page))?.level ?? 0).toBeGreaterThanOrEqual(2);

  // Pause puis reprise, le temps est figé pendant la pause.
  await page.getByTestId('pause').click();
  await expect(page.getByTestId('pause-panel')).toBeVisible();
  const t1 = (await world(page))?.time ?? 0;
  await page.waitForTimeout(500);
  expect((await world(page))?.time ?? 0).toBeCloseTo(t1, 3);
  await page.getByTestId('reprendre').click();
  await expect.poll(async () => (await world(page))?.time ?? 0).toBeGreaterThan(t1 + 0.2);

  // La partie suspendue est sauvegardée à la pause.
  await page.getByTestId('pause').click();
  expect((await saved(page)).run).not.toBeNull();
  await page.getByTestId('abandonner').click();
  await expect(page.getByTestId('resultats')).toBeVisible();
  const s = await saved(page);
  expect(s.life.runs).toBe(1);
  expect(s.run).toBeNull();
  await page.getByTestId('retour').click();
  await expect(page.getByTestId('ecran-titre')).toBeVisible();
  await expect(page.getByTestId('reprendre-partie')).toHaveCount(0);

  // Dès la deuxième nuit, « Jouer » ouvre le choix du héros puis de la terre.
  await page.getByTestId('jouer').click();
  await expect(page.getByTestId('heros-bran')).toHaveClass(/locked/);
  await page.getByTestId('heros-ambre').click();
  await expect(page.getByTestId('terre-marais')).toHaveClass(/locked/);
  await page.getByTestId('terre-prairie').click();
  await expect(page.getByTestId('jeu')).toBeVisible();
  await expect.poll(async () => (await world(page))?.time ?? 0).toBeGreaterThan(0.3);
  expect(errors).toEqual([]);
});

test('menus : boutique, grimoire, options persistent', async ({ page }) => {
  await page.getByTestId('boutique').click();
  await expect(page.getByTestId('ecran-boutique')).toBeVisible();
  await expect(page.getByTestId('achat-puissance')).toHaveClass(/poor/);
  await page.getByTestId('retour-menu').click();
  await page.getByTestId('grimoire').click();
  await expect(page.getByTestId('ecran-grimoire')).toContainText('Première veille');
  await page.getByTestId('retour-menu').click();
  await page.getByTestId('options').click();
  await page.locator('select').first().selectOption('fixe');
  await page.reload();
  expect((await saved(page)).settings.joystick).toBe('fixe');
});

test('une partie interrompue (onglet rechargé) peut être reprise', async ({ page }) => {
  await page.goto('/?graine=4');
  await page.getByTestId('jouer').click();
  await expect.poll(async () => (await world(page))?.time ?? 0).toBeGreaterThan(3);
  await page.getByTestId('pause').click();
  const t = (await world(page))?.time ?? 0;
  await page.reload();
  await page.getByTestId('reprendre-partie').click();
  await expect.poll(async () => (await world(page))?.time ?? 0).toBeGreaterThan(t);
  expect((await world(page))?.time ?? 0).toBeLessThan(t + 5);
});
