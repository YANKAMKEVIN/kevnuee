import { expect, test } from '@playwright/test';

/** Les illustrations peintes passent par des variables CSS : on vérifie qu'elles se chargent vraiment. */
test('les illustrations peintes se chargent (accueil)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('ecran-titre')).toBeVisible();
  const url = await page.evaluate(() => {
    const bg = getComputedStyle(document.querySelector('.title-screen') as Element, '::before').backgroundImage;
    return /url\("([^"]+titre\.webp)"\)/.exec(bg)?.[1] ?? null;
  });
  expect(url).not.toBeNull();
  const ok = await page.evaluate(async (u) => (await fetch(u as string)).ok, url);
  expect(ok).toBe(true);
});
