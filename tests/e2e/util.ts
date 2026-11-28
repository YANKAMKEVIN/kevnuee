import type { Page } from '@playwright/test';
import { SHOP } from '../../src/data/shop';
import { encode } from '../../src/save/save';
import { defaultSave, SAVE_KEY, type SaveData } from '../../src/save/schema';

export interface WorldView {
  time: number;
  phase: string;
  kills: number;
  level: number;
  x: number;
  y: number;
  enemies: number;
}

/** Lit l'état de la partie en cours exposé par le jeu (window.__kev). */
export function world(page: Page): Promise<WorldView | null> {
  return page.evaluate(() => {
    const app = (window as unknown as { __kev: { world: { time: number; phase: string; kills: number; enemies: unknown[]; player: { level: number; x: number; y: number } } | null } }).__kev;
    const w = app.world;
    return w ? { time: w.time, phase: w.phase, kills: w.kills, level: w.player.level, x: w.player.x, y: w.player.y, enemies: w.enemies.length } : null;
  });
}

export function saved(page: Page): Promise<SaveData> {
  return page.evaluate(() => (window as unknown as { __kev: { data: SaveData } }).__kev.data);
}

/** Prépare une progression (ex. boutique au maximum) avant de charger le jeu. */
export async function seedSave(page: Page, patch: Partial<SaveData>): Promise<void> {
  const data = { ...defaultSave(), ...patch };
  await page.goto('/');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [SAVE_KEY, encode(data)] as const);
}

export function fullShop(): Record<string, number> {
  return Object.fromEntries(SHOP.filter((s) => s.id !== 'malediction').map((s) => [s.id, s.maxRank]));
}
