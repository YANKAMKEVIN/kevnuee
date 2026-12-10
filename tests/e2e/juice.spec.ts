import { expect, test, type Page } from '@playwright/test';

// La ruche qui récompense : la première montée de niveau est mise en scène (onde dorée avant les cartes),
// les cartes arrivent teintées selon ce qu'elles offrent, les coups font sauter des nombres et les ennemis
// abattus éclatent en miel.
type Juice = { levelWaves: number; numbers: number; drops: number; sips: number; trails: number } | null;
const juice = (page: Page) =>
  page.evaluate(() => (window as unknown as { __kev: { juice: Juice } }).__kev.juice);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('montée de niveau mise en scène, nombres et éclats de miel', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.getByTestId('jouer').click();
  await expect(page.getByTestId('jeu')).toBeVisible();

  // L'onde part d'abord ; les cartes s'ouvrent ensuite.
  await expect.poll(async () => (await juice(page))?.levelWaves ?? 0, { timeout: 60_000, intervals: [50] }).toBeGreaterThan(0);
  const waveAt = Date.now();
  await expect(page.getByTestId('levelup')).toBeVisible({ timeout: 5_000 });
  const cardsAt = Date.now();
  expect(cardsAt - waveAt).toBeGreaterThanOrEqual(300);

  // Cartes teintées selon leur nature (l'étiquette reste écrite).
  const cards = page.locator('[data-testid^=choix-]');
  await expect(cards).toHaveCount(3);
  for (let i = 0; i < 3; i++) await expect(cards.nth(i)).toHaveClass(/tone-(arme|talent|niveau|bonus)/);
  await expect(page.locator('.levelup .tag').first()).not.toHaveText('');
  // Cible tactile confortable.
  const box = await cards.first().boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);

  await page.getByTestId('choix-0').click();
  await expect(page.getByTestId('levelup')).toBeHidden();
  const j = await juice(page);
  expect(j?.numbers ?? 0).toBeGreaterThan(0);
  expect(j?.drops ?? 0).toBeGreaterThan(0);
  // La récolte se voit : gouttes aspirées en traînes dorées, gorgées autour du héros.
  expect(j?.sips ?? 0).toBeGreaterThan(0);
  expect(j?.trails ?? 0).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test.describe('mouvement réduit', () => {
  test.use({ reducedMotion: 'reduce' });
  test('les cartes s’ouvrent sans attendre', async ({ page }) => {
    await page.getByTestId('jouer').click();
    await expect.poll(async () => (await juice(page))?.levelWaves ?? 0, { timeout: 60_000, intervals: [50] }).toBeGreaterThan(0);
    await expect(page.getByTestId('levelup')).toBeVisible({ timeout: 300 });
  });
});
