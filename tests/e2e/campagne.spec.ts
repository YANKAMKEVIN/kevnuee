import { expect, test } from '@playwright/test';
import { fullShop, saved, seedSave, world } from './util';

// Partie complète de 15 minutes jouée par le pilote automatique, accélérée ×20.
test('le pilote automatique libère la Prairie et débloque la suite', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await seedSave(page, { shop: fullShop(), life: { kills: 0, runs: 1, victories: 0, bestTime: {}, bossesKilled: [], evolutions: [], goldEarned: 0, bestLevel: 0, heroWins: [] } });
  await page.goto('/?bot&vitesse=20&graine=5');
  await page.getByTestId('jouer').click();
  await page.getByTestId('heros-ambre').click();
  await page.getByTestId('terre-prairie').click();
  await expect.poll(async () => (await world(page))?.time ?? 0, { timeout: 120_000 }).toBeGreaterThan(300);
  const mid = await world(page);
  expect(mid?.kills ?? 0).toBeGreaterThan(300);
  await expect(page.getByTestId('resultats')).toBeVisible({ timeout: 240_000 });
  await expect(page.getByTestId('resultats')).toHaveClass(/win/);
  const s = await saved(page);
  expect(s.achievements).toEqual(expect.arrayContaining(['clear_prairie', 'reine', 'bourdon']));
  expect(s.gold).toBeGreaterThan(500);
  await page.getByTestId('retour').click();
  await page.getByTestId('jouer').click();
  await expect(page.getByTestId('heros-orin')).not.toHaveClass(/locked/);
  await page.getByTestId('heros-orin').click();
  await expect(page.getByTestId('terre-marais')).not.toHaveClass(/locked/);
  expect(errors).toEqual([]);
});
