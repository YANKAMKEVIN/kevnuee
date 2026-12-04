// Identité « La ruche » : lettrage embarqué, boutons-alvéoles, jauges à cellules du HUD, rayon qui vit
// au repos, et une mise en page qui ne déborde ni ne se chevauche du petit téléphone à l'ordinateur.
import { expect, test, type Page } from '@playwright/test';
import { world } from './util';

type Box = { x: number; y: number; width: number; height: number };

const overlap = (a: Box, b: Box): boolean => a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;

async function box(page: Page, sel: string): Promise<Box> {
  const b = await page.locator(sel).first().boundingBox();
  if (!b) throw new Error(`${sel} sans boîte`);
  return b;
}

/** Cellules vivantes visibles dont la ronde tourne (animations infinies en cours). */
const liveCells = (page: Page): Promise<number> =>
  page.evaluate(() => [...document.querySelectorAll('.vive')].filter((c) => getComputedStyle(c).display !== 'none' && c.getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity)).length);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('accueil : Titan One embarquée, verbe du jeu, alvéoles hexagonales sans coin arrondi', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cta = page.getByTestId('jouer');
  await expect(cta).toContainText('Essaimer');
  await page.evaluate(() => document.fonts.load('400 20px "Titan One"'));
  expect(await page.evaluate(() => [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Titan One' && f.status === 'loaded'))).toBe(true);
  await expect(page.locator('.logo')).toHaveCSS('font-family', /Titan One/);
  await expect(cta).toHaveCSS('font-family', /Titan One/);

  // Bouton principal : hexagone étiré (six sommets). Menus : hexagones réguliers. Aucun rayon de courbure.
  const points = (clip: string): number => (clip.match(/polygon\((.*)\)/)?.[1] ?? '').split(',').length;
  expect(points(await cta.evaluate((e) => getComputedStyle(e).clipPath))).toBe(6);
  for (const id of ['boutique', 'grimoire', 'options']) {
    const cell = page.getByTestId(id);
    expect(points(await cell.evaluate((e) => getComputedStyle(e).clipPath)), id).toBe(6);
    const b = await cell.boundingBox();
    expect((b?.width ?? 0) / (b?.height ?? 1), `${id} : proportions d'un hexagone régulier`).toBeCloseTo(0.866, 1);
    expect(Math.min(b?.width ?? 0, b?.height ?? 0), `${id} : cible tactile`).toBeGreaterThanOrEqual(48);
  }
  const rounded = await page.locator('button:visible').evaluateAll((els) => els.filter((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius) > 0).length);
  expect(rounded).toBe(0);

  // Les trois compteurs sont des cellules ; rien n'est plein au premier lancement.
  await expect(page.locator('[data-testid=compteurs] .compteur')).toHaveCount(3);
  await expect(page.locator('.compteur.operculee')).toHaveCount(0);

  // Clavier : la grande alvéole se prend au Tab et s'active à Entrée.
  await cta.focus();
  await expect(cta).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('jeu')).toBeVisible();
  expect(errors).toEqual([]);
});

test('accueil : rien ne déborde ni ne se chevauche, du petit téléphone à l’ordinateur', async ({ page }) => {
  for (const vp of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 768, height: 1024 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(vp);
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
    const where = `${vp.width}×${vp.height}`;
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${where} : pas de débordement horizontal`).toBe(true);
    const parts = { coulee: await box(page, '.coulee'), logo: await box(page, '.logo'), compteurs: await box(page, '[data-testid=compteurs]'), cta: await box(page, '.btn.cta'), menus: await box(page, '.title-more') };
    for (const [name, b] of Object.entries(parts)) {
      expect(b.x, `${where} : ${name} sort à gauche`).toBeGreaterThanOrEqual(-1);
      expect(b.y, `${where} : ${name} sort en haut`).toBeGreaterThanOrEqual(-1);
      expect(b.x + b.width, `${where} : ${name} sort à droite`).toBeLessThanOrEqual(vp.width + 1);
      expect(b.y + b.height, `${where} : ${name} sort en bas`).toBeLessThanOrEqual(vp.height + 1);
    }
    // Les alvéoles du menu ne se touchent pas entre elles, ni la grande alvéole, ni les compteurs, ni le titre.
    expect(overlap(parts.cta, parts.menus), `${where} : grande alvéole / menus`).toBe(false);
    expect(overlap(parts.cta, parts.compteurs), `${where} : grande alvéole / compteurs`).toBe(false);
    expect(overlap(parts.menus, parts.compteurs), `${where} : menus / compteurs`).toBe(false);
    expect(overlap(parts.logo, parts.compteurs), `${where} : titre / compteurs`).toBe(false);
    expect(overlap(parts.logo, parts.cta), `${where} : titre / grande alvéole`).toBe(false);
    // Le titre ne coupe pas : il tient dans la coulée de miel.
    expect(parts.logo.x + parts.logo.width, `${where} : titre coupé`).toBeLessThanOrEqual(vp.width);
    expect(await liveCells(page), `${where} : le rayon vit`).toBeGreaterThanOrEqual(5);
  }
});

test('HUD : les cellules se remplissent de miel et s’operculent, la vie et la pause sont des alvéoles', async ({ page }) => {
  await page.goto('/?graine=3');
  await page.getByTestId('jouer').click();
  await expect.poll(async () => (await world(page))?.time ?? 0).toBeGreaterThan(0.5);
  await page.getByTestId('pause').click();
  await expect(page.getByTestId('pause-panel')).toBeVisible();

  const xp = page.getByRole('progressbar', { name: 'Expérience' });
  await expect(xp.locator('.alv')).toHaveCount(12);
  await expect(page.getByRole('progressbar', { name: 'Vie', exact: true }).locator('.alv')).toHaveCount(6);

  // Mi-jauge : six cellules operculées, la septième vide ; la valeur est annoncée aux lecteurs d'écran.
  await page.evaluate(() => {
    const p = (window as unknown as { __kev: { world: { player: { xp: number; xpNext: number; hp: number; stats: { maxHp: number } } } } }).__kev.world.player;
    p.xp = p.xpNext * 0.5;
    p.hp = p.stats.maxHp * 0.5;
  });
  await page.getByTestId('reprendre').click();
  await expect(page.getByRole('progressbar', { name: 'Vie', exact: true })).toHaveAttribute('aria-valuenow', /^(4\d|50)$/);
  await expect(page.getByRole('progressbar', { name: 'Vie', exact: true }).locator('.alv.operculee')).toHaveCount(await page.getByRole('progressbar', { name: 'Vie', exact: true }).evaluate((e) => Math.floor((Number(e.getAttribute('aria-valuenow')) / 100) * 6 + 0.02)));
  const now = Number(await xp.getAttribute('aria-valuenow'));
  expect(now).toBeGreaterThanOrEqual(50);
  expect(await xp.locator('.alv.operculee').count()).toBeGreaterThanOrEqual(6);
  // Le miel monte par transform seul (pas de largeur ni de marge animée).
  expect(await xp.locator('.alv .miel').first().evaluate((e) => getComputedStyle(e).transform)).toMatch(/matrix\(1, 0, 0, 1, 0, 0\)/);

  // La pause est une alvéole d'au moins 44 px, et l'étiquette de niveau n'est pas une pastille arrondie.
  const pause = await box(page, '[data-testid=pause]');
  expect(Math.min(pause.width, pause.height)).toBeGreaterThanOrEqual(44);
  await expect(page.getByTestId('pause')).toHaveCSS('border-radius', '0px');
  await expect(page.locator('.lvl')).toHaveCSS('border-radius', '0px');
  // Le chronomètre ne touche ni la vie ni les compteurs.
  const timer = await box(page, '[data-testid=timer]');
  expect(overlap(timer, await box(page, '.jauge.vie'))).toBe(false);
  expect(overlap(timer, await box(page, '.hudright'))).toBe(false);
});

test.describe('mouvement réduit', () => {
  test.use({ reducedMotion: 'reduce' });
  test('le rayon et l’abeille se figent', async ({ page }) => {
    await expect(page.getByTestId('jouer')).toBeVisible();
    expect(await liveCells(page)).toBe(0);
    expect(await page.evaluate(() => document.querySelector('.abeille')?.getAnimations({ subtree: true }).length ?? -1)).toBe(0);
  });
});
