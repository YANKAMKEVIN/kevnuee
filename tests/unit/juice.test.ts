// La ruche qui récompense : montée de niveau mise en scène, nombres qui sautent, éclats de miel, vibrations.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cardTone, honeyDrops, introDelay, LEVELUP_INTRO, levelWave, numberPop, numberStyle, vibeFor } from '../../src/render/juice';
import { sanitize } from '../../src/save/save';
import { defaultSave } from '../../src/save/schema';

describe('montée de niveau mise en scène', () => {
  it('les cartes s’ouvrent après 0,6 s de mise en scène, tout de suite en mouvement réduit ou pour le pilote', () => {
    expect(introDelay(false, false)).toBe(LEVELUP_INTRO);
    expect(LEVELUP_INTRO).toBeGreaterThanOrEqual(0.4);
    expect(LEVELUP_INTRO).toBeLessThanOrEqual(0.8);
    expect(introDelay(true, false)).toBe(0);
    expect(introDelay(false, true)).toBe(0);
  });

  it('l’onde s’élargit en ralentissant, s’efface, et la colonne de lumière monte puis s’éteint', () => {
    const a = levelWave(0)!;
    const b = levelWave(0.2)!;
    const c = levelWave(0.6)!;
    expect(b.r).toBeGreaterThan(a.r);
    expect(c.r).toBeGreaterThan(b.r);
    // Ralentit : la seconde moitié couvre moins de terrain que la première.
    expect(c.r - b.r).toBeLessThan(b.r - a.r + 120);
    expect(levelWave(0.85)!.r - levelWave(0.65)!.r).toBeLessThan(levelWave(0.25)!.r - levelWave(0.05)!.r);
    expect(c.alpha).toBeLessThan(a.alpha);
    expect(levelWave(0.12)!.pillar).toBeCloseTo(1);
    expect(levelWave(0.05)!.pillar).toBeLessThan(1);
    expect(levelWave(0.8)!.pillar).toBe(0);
    expect(a.flash).toBeGreaterThan(0);
    expect(levelWave(0.5)!.flash).toBe(0);
    expect(levelWave(0.9)).toBeNull();
    expect(levelWave(-0.1)).toBeNull();
    // L'onde couvre la horde proche (plus de 200 unités du monde).
    expect(levelWave(0.89)!.r).toBeGreaterThan(200);
  });
});

describe('nombres de dégâts', () => {
  it('un coup plus fort s’écrit plus gros ; le critique est orange et porte un « ! »', () => {
    const small = numberStyle(8, false);
    const mid = numberStyle(30, false);
    const big = numberStyle(80, false);
    const crit = numberStyle(80, true);
    expect(mid.size).toBeGreaterThan(small.size);
    expect(big.size).toBeGreaterThan(mid.size);
    expect(crit.size).toBeGreaterThan(big.size);
    expect(crit.text).toBe('80!');
    expect(big.text).toBe('80');
    expect(numberStyle(7.6, false).text).toBe('8');
    expect(new Set([small.color, big.color, crit.color]).size).toBe(3);
    // Lisible sur téléphone : jamais sous 13 unités.
    expect(small.size).toBeGreaterThanOrEqual(13);
  });

  it('le nombre jaillit (dépasse 1,25) puis se pose à 1', () => {
    expect(numberPop(0)).toBeCloseTo(0, 5);
    let peak = 0;
    for (let a = 0; a < 0.16; a += 0.005) peak = Math.max(peak, numberPop(a));
    expect(peak).toBeGreaterThan(1.25);
    expect(peak).toBeLessThan(1.6);
    expect(numberPop(0.16)).toBe(1);
    expect(numberPop(0.5)).toBe(1);
  });
});

describe('éclats de miel', () => {
  it('un boss éclate bien plus qu’une élite, une élite plus qu’un ennemi ordinaire', () => {
    expect(honeyDrops('boss')).toBeGreaterThan(honeyDrops('elite'));
    expect(honeyDrops('elite')).toBeGreaterThan(honeyDrops('normal'));
    expect(honeyDrops('normal')).toBeGreaterThanOrEqual(5);
  });
});

describe('cartes de montée de niveau', () => {
  it('nouvelle arme, nouveau talent, montée de niveau et bonus ont chacun leur teinte', () => {
    expect(cardTone('weapon', 1)).toBe('arme');
    expect(cardTone('weapon', 3)).toBe('niveau');
    expect(cardTone('passive', 1)).toBe('talent');
    expect(cardTone('passive', 2)).toBe('niveau');
    expect(cardTone('gold', 1)).toBe('bonus');
    expect(cardTone('heal', 1)).toBe('bonus');
  });

  it('la teinte ne porte jamais l’information seule : l’étiquette « Nouvelle arme » / « Nouveau talent » reste', () => {
    const src = readFileSync('src/ui/overlays.ts', 'utf8');
    expect(src).toMatch(/tone-\$\{cardTone/);
    expect(src).toMatch(/class="tag/);
  });
});

describe('vibrations', () => {
  it('chaque grand moment a son motif, plus long pour un boss vaincu que pour une montée de niveau', () => {
    const total = (p: number[]) => p.reduce((a, b) => a + b, 0);
    expect(total(vibeFor('bossDown'))).toBeGreaterThan(total(vibeFor('evolve')));
    expect(total(vibeFor('evolve'))).toBeGreaterThan(total(vibeFor('levelup')));
    expect(vibeFor('levelup').length).toBeGreaterThan(1);
    expect(vibeFor('hurt')).toEqual([35]);
  });

  it('réglage « Vibrations » : actif par défaut, conservé, et une vieille sauvegarde le reçoit', () => {
    expect(defaultSave().settings.vibrations).toBe(true);
    expect(sanitize({ settings: { vibrations: false } }).settings.vibrations).toBe(false);
    expect(sanitize({ settings: { music: 0.3 } }).settings.vibrations).toBe(true);
    expect(sanitize({ settings: { vibrations: 'oui' } }).settings.vibrations).toBe(true);
  });

  it('jamais de vibration pour le pilote automatique ni quand le réglage est coupé', () => {
    const src = readFileSync('src/game/session.ts', 'utf8');
    expect(src).toMatch(/if \(this\.opts\.bot \|\| !this\.opts\.settings\.vibrations\) return;/);
  });
});
