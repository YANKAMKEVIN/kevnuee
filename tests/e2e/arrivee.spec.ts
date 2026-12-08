import { expect, test } from '@playwright/test';

// L'arrivée de la Nuée : dès les premières secondes, le bandeau s'allume et la colonne de papillons passe.
test('la Nuée arrive dans les 4 premières secondes', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByTestId('jouer').click();
  await expect(page.getByTestId('jeu')).toBeVisible();
  await expect(page.locator('.warn')).toHaveText('La Nuée arrive !', { timeout: 4_000 });
});
