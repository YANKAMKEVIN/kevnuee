import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../../src/data/achievements';
import { ENEMIES, ENEMY_INDEX } from '../../src/data/enemies';
import { HEROES } from '../../src/data/heroes';
import { PASSIVES } from '../../src/data/passives';
import { SHOP, shopCost } from '../../src/data/shop';
import { RUN_LENGTH, STAGES } from '../../src/data/stages';
import { ALL_WEAPONS, BASE_WEAPONS, EVOLVED_WEAPONS, MAX_WEAPON_LEVEL, weaponDef, weaponParams } from '../../src/data/weapons';

describe('données du jeu', () => {
  it('chaque arme de base a 7 paliers décrits et une évolution valide', () => {
    expect(BASE_WEAPONS).toHaveLength(12);
    for (const w of BASE_WEAPONS) {
      expect(w.levels, w.id).toHaveLength(MAX_WEAPON_LEVEL - 1);
      expect(w.levelText, w.id).toHaveLength(MAX_WEAPON_LEVEL - 1);
      expect(w.evolution, w.id).toBeDefined();
      expect(PASSIVES.some((p) => p.id === w.evolution?.passive), w.id).toBe(true);
      expect(weaponDef(w.evolution?.into ?? '').evolved).toBe(true);
    }
  });

  it('chaque évolution correspond à une seule arme et un passif distinct', () => {
    expect(EVOLVED_WEAPONS).toHaveLength(12);
    const partners = BASE_WEAPONS.map((w) => w.evolution?.passive);
    expect(new Set(partners).size).toBe(12);
    const ids = ALL_WEAPONS.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('les paramètres d’arme se cumulent niveau après niveau', () => {
    for (const w of BASE_WEAPONS) {
      const l1 = weaponParams(w.id, 1);
      const l8 = weaponParams(w.id, 8);
      expect(l8.dmg, w.id).toBeGreaterThanOrEqual(l1.dmg);
      if (w.pattern !== 'aura') expect(l8.cooldown, w.id).toBeGreaterThan(0);
      expect(l8.amount, w.id).toBeGreaterThanOrEqual(l1.amount);
      expect(weaponParams(w.id, 99)).toEqual(l8);
    }
    expect(weaponParams('dard', 2).amount).toBe(weaponParams('dard', 1).amount + 1);
  });

  it('les vagues couvrent les 15 minutes avec des ennemis connus', () => {
    for (const s of STAGES) {
      expect(s.waves, s.id).toHaveLength(15);
      for (const wave of s.waves) for (const [id] of wave.roster) expect(ENEMY_INDEX.has(id), `${s.id}:${id}`).toBe(true);
      for (const ev of s.events) expect(ENEMY_INDEX.has(ev.enemy)).toBe(true);
      const bosses = s.events.filter((e) => e.kind === 'boss');
      expect(bosses.map((b) => b.enemy)).toEqual(['reine', 'bourdon', 'mere']);
      expect(bosses[2]?.t).toBe(RUN_LENGTH);
      const ts = s.events.map((e) => e.t);
      expect([...ts].sort((a, b) => a - b)).toEqual(ts);
    }
  });

  it('les terres deviennent plus dures et plus généreuses', () => {
    for (let i = 1; i < STAGES.length; i++) {
      const a = STAGES[i - 1];
      const b = STAGES[i];
      expect(b?.hpMul).toBeGreaterThan(a?.hpMul ?? 0);
      expect(b?.goldMul).toBeGreaterThan(a?.goldMul ?? 0);
    }
  });

  it('les déblocages renvoient à des succès existants', () => {
    const ach = new Set(ACHIEVEMENTS.map((a) => a.id));
    for (const h of HEROES) {
      expect(BASE_WEAPONS.some((w) => w.id === h.weapon), h.id).toBe(true);
      if (h.unlock) expect(ach.has(h.unlock), h.id).toBe(true);
    }
    for (const s of STAGES) if (s.unlock) expect(ach.has(s.unlock)).toBe(true);
    for (const w of BASE_WEAPONS) if (w.unlock) expect(ach.has(w.unlock)).toBe(true);
    expect(ach.size).toBe(ACHIEVEMENTS.length);
  });

  it('deux héros jouables dès le départ, une seule terre ouverte', () => {
    expect(HEROES.filter((h) => !h.unlock)).toHaveLength(2);
    expect(STAGES.filter((s) => !s.unlock)).toHaveLength(1);
  });

  it('le coût de la boutique croît avec le rang et le total acheté', () => {
    for (const item of SHOP) {
      expect(shopCost(item, 1, 0)).toBeGreaterThan(shopCost(item, 0, 0));
      expect(shopCost(item, 0, 10)).toBeGreaterThan(shopCost(item, 0, 0));
    }
  });

  it('les ennemis ont des statistiques cohérentes', () => {
    for (const e of ENEMIES) {
      expect(e.hp).toBeGreaterThan(0);
      expect(e.radius).toBeGreaterThan(0);
      expect(e.lore.length).toBeGreaterThan(10);
    }
    expect(ENEMIES.filter((e) => e.boss)).toHaveLength(3);
  });
});
