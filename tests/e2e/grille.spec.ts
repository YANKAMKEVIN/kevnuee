// Grille tirée du top 10 mobile, mesurée sur le téléphone (le projet « ordinateur » ignore ce fichier) :
// accueil à une seule grande alvéole sous le pouce, un seul toucher avant de jouer, main fantôme jusqu'au
// premier déplacement (fait en moins de 10 s) puis sur la première carte, contrastes, cibles de 44 px,
// fin de partie qui arrive en file et finit sur ce qui attend le joueur, relance en un toucher.
import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { saved, world } from './util';

const lum = (c: number[]): number => {
  const f = (v: number): number => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(c[0] ?? 0) + 0.7152 * f(c[1] ?? 0) + 0.0722 * f(c[2] ?? 0);
};
/** Contraste WCAG d'une couleur CSS (rgb ou rgba, opacité des parents comprise) sur un fond opaque. */
function contrast(css: string, alpha: number, bg: number[]): number {
  const [r = 0, g = 0, b = 0, a = 1] = (css.match(/[\d.]+/g) ?? []).map(Number);
  const k = a * alpha;
  const c = [r, g, b].map((v, i) => v * k + (bg[i] ?? 0) * (1 - k));
  const [hi, lo] = [lum(c), lum(bg)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
const MIEL = [242, 169, 0]; // --miel : la coulée, la grande alvéole, les compteurs pleins
const CIRE = [255, 241, 194]; // --cire : les cellules du menu et les plaques
const NOIR = [26, 23, 18]; // --noir : le rayon, les alvéoles du bilan
const PRE = [70, 62, 40]; // le plus clair du terrain sous le voile du guide

async function readable(page: Page, selectors: string[], bg: number[]): Promise<void> {
  for (const sel of selectors) {
    const [color, alpha] = await page.locator(sel).first().evaluate((el) => {
      let op = 1;
      for (let n: Element | null = el; n; n = n.parentElement) op *= Number(getComputedStyle(n).opacity);
      return [getComputedStyle(el).color, op] as const;
    });
    expect(contrast(color, alpha, bg), `contraste de « ${sel} »`).toBeGreaterThanOrEqual(4.5);
  }
}

/** Attend la fin des animations d'entrée (les boucles infinies du décor et de la main continuent). */
async function settle(page: Page): Promise<void> {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
}

/** Toutes les commandes visibles font au moins 44 × 44 px. */
async function targets(page: Page, where: string): Promise<void> {
  const small = await page.locator('button:visible, select:visible, input:visible').evaluateAll((els) =>
    els.map((e) => [(e as HTMLElement).dataset.testid ?? e.textContent?.trim() ?? e.tagName, e.getBoundingClientRect()] as const).filter(([, r]) => r.width < 44 || r.height < 44).map(([n, r]) => `${n} ${Math.round(r.width)}×${Math.round(r.height)}`));
  expect(small, `cibles de moins de 44 px (${where})`).toEqual([]);
}

/** Un vrai glissement du doigt (événements tactiles). */
async function swipe(cdp: CDPSession, from: { x: number; y: number }, dx: number, ms: number): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y }] });
  for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (dx * k) / 6, y: from.y }] });
  await new Promise((r) => setTimeout(r, ms));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

const center = async (page: Page, testId: string): Promise<{ x: number; y: number }> => {
  const b = await page.getByTestId(testId).first().boundingBox();
  if (!b) throw new Error(`${testId} sans boîte`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('grille : un gros bouton, un toucher avant de jouer, premier geste guidé en moins de 10 s', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  const t0 = Date.now();
  await page.goto('/?vitesse=3');
  const h = page.viewportSize()?.height ?? 0;

  // Accueil : une seule grande alvéole de miel, au moins 240 × 52, centré entre 72 et 79 % de la hauteur.
  const go = page.getByTestId('jouer');
  await expect(go).toContainText('Première nuit');
  await settle(page);
  const b = await go.boundingBox();
  if (!b) throw new Error('bouton principal absent');
  expect(b.width).toBeGreaterThanOrEqual(240);
  expect(b.height).toBeGreaterThanOrEqual(52);
  const ratio = (b.y + b.height / 2) / h;
  expect(ratio, `bouton principal à ${(ratio * 100).toFixed(1)} % de la hauteur`).toBeGreaterThanOrEqual(0.72);
  expect(ratio).toBeLessThanOrEqual(0.79);
  await expect(page.locator('.btn.primary:visible')).toHaveCount(1);
  await targets(page, 'accueil');
  await expect(go).toContainText('Essaimer');
  await readable(page, ['.kicker', '.tagline', '.version', '.btn.cta', '.btn.cta small', '.compteur b', '.compteur span'], MIEL);
  await readable(page, ['.title-more .btn', '.compteur b', '.compteur span'], CIRE);

  // Un seul toucher : on est déjà dans la Prairie.
  await go.tap();
  await expect(page.getByTestId('jeu')).toBeVisible();
  await expect(page.getByTestId('ecran-titre')).toHaveCount(0);

  // La main montre le geste sans voler le toucher : sous elle, c'est le terrain de jeu.
  const hand = page.getByTestId('main-guide');
  await expect(hand).toBeVisible();
  await expect(page.locator('.coach-tip')).toHaveText('Glisse le doigt pour te déplacer');
  expect(await hand.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
  const at = await center(page, 'main-guide');
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, at)).toBe('CANVAS');
  await targets(page, 'en jeu');
  await readable(page, ['.lvl'], MIEL);
  await readable(page, ['.coach-tip', '[data-testid=timer]'], PRE);

  // Premier geste là où la main le montre : la gardienne bouge, la main s'efface, en moins de 10 s.
  const x0 = (await world(page))?.x ?? 0;
  await swipe(cdp, at, 70, 500);
  await expect.poll(async () => (await world(page))?.x ?? 0).toBeGreaterThan(x0 + 20);
  expect(Date.now() - t0, 'premier geste en moins de 10 s').toBeLessThan(10_000);
  await expect(page.getByTestId('guide')).toBeHidden();
  expect((await saved(page)).guide.moved).toBe(true);

  // Première montée de niveau : la main désigne la première carte, les autres s'assombrissent (filtre).
  await expect(page.getByTestId('levelup')).toBeVisible({ timeout: 60_000 });
  await settle(page);
  await expect(page.getByTestId('choix-0')).toHaveClass(/is-guide/);
  await expect(page.getByTestId('choix-1')).toHaveCSS('filter', 'brightness(0.45) saturate(0.6)');
  await expect(page.getByTestId('choix-1')).toHaveCSS('opacity', '1');
  await targets(page, 'montée de niveau');
  const card = await center(page, 'main-guide');
  await page.touchscreen.tap(card.x, card.y);
  await expect(page.getByTestId('levelup')).toBeHidden();
  await expect.poll(async () => (await saved(page)).guide.chose).toBe(true);
  await expect(page.locator('[data-testid=main-guide]:visible')).toHaveCount(0);

  // Abandon : la fin arrive en file, dit ce qui s'est passé et relance en un toucher.
  await page.getByTestId('pause').tap();
  await page.getByTestId('abandonner').tap();
  await expect(page.getByTestId('resultats')).toHaveAttribute('data-fin', 'abandon');
  await expect(page.getByTestId('titre-fin')).toHaveText('Garde levée');
  await expect(page.getByTestId('rejouer')).toHaveText('Recommencer');
  await settle(page);
  await targets(page, 'fin de partie');
  await page.getByTestId('rejouer').tap();
  await expect(page.getByTestId('jeu')).toBeVisible();
  // La main ne revient plus : le joueur sait se déplacer.
  await expect.poll(async () => (await world(page))?.time ?? 0).toBeGreaterThan(0.5);
  await expect(page.locator('[data-testid=main-guide]:visible')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('grille : après une défaite, la cause, la file de 300 ms, ce qui attend le joueur, puis « Revanche »', async ({ page }) => {
  await page.goto('/?graine=11');
  await page.getByTestId('jouer').tap();
  await expect.poll(async () => (await world(page))?.time ?? 0).toBeGreaterThan(1);
  // La gelée noire gagne : on termine la partie sans attendre la horde.
  await page.evaluate(() => {
    const w = (window as unknown as { __kev: { world: { phase: string; player: { hp: number } } } }).__kev.world;
    w.player.hp = 0;
    w.phase = 'dead';
  });
  const res = page.getByTestId('resultats');
  await expect(res).toHaveAttribute('data-fin', 'defaite');
  await expect(page.getByTestId('titre-fin')).toHaveText('La Nuée a eu raison de toi');
  await expect(page.getByTestId('exploit')).toContainText('Tes PV sont tombés à zéro à 00:0');
  await expect(page.getByTestId('suite')).toContainText('Prochain cap : survivre 5 minutes');

  // Une ligne toutes les 300 ms ; ce qui attend le joueur arrive en dernier.
  const ranks = await res.locator('[style*="--i"]').evaluateAll((els) => els.map((e) => Number((e as HTMLElement).style.getPropertyValue('--i'))));
  expect(ranks).toEqual(ranks.map((_, i) => i));
  expect(ranks.length).toBeGreaterThanOrEqual(5);
  const last = res.locator('[style*="--i"]').last();
  await expect(last).toHaveAttribute('data-testid', 'suite');
  expect(parseFloat(await last.evaluate((e) => getComputedStyle(e).animationDelay))).toBeCloseTo((ranks.length - 1) * 0.3, 2);
  await settle(page);
  await readable(page, ['.feat', '.dmg-row span', '.dmg-row small'], CIRE);
  await readable(page, ['.reward', '.stats span', '.stats b'], NOIR);

  // « Revanche » est la grande alvéole de miel, et relance la même terre en un toucher.
  const revanche = page.getByTestId('rejouer');
  await expect(revanche).toHaveText('Revanche');
  await expect(revanche).toHaveClass(/primary/);
  const rb = await revanche.boundingBox();
  expect(rb?.width ?? 0).toBeGreaterThanOrEqual(240);
  expect(rb?.height ?? 0).toBeGreaterThanOrEqual(52);
  await revanche.tap();
  await expect(page.getByTestId('jeu')).toBeVisible();
  await expect.poll(async () => (await world(page))?.time ?? 0).toBeGreaterThan(0.3);
});

test('grille : en mouvement réduit, la fin de partie arrive d’un coup', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByTestId('jouer').tap();
  await page.getByTestId('pause').tap();
  await page.getByTestId('abandonner').tap();
  const delays = await page.getByTestId('resultats').locator('[style*="--i"]').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationDelay));
  expect(new Set(delays)).toEqual(new Set(['0s']));
});
