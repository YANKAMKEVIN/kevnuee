import { describe, expect, it } from 'vitest';
import { ENEMY_INDEX } from '../../src/data/enemies';
import { BASE_WEAPONS, EVOLVED_WEAPONS, weaponParams } from '../../src/data/weapons';
import { spawnEnemyAt } from '../../src/sim/spawn';
import { step } from '../../src/sim/step';
import { effective } from '../../src/sim/params';
import { newWorld } from './helpers';

/** Place une grappe d'ennemis immobiles autour du joueur et vérifie que l'arme les blesse. */
function damageDealt(id: string, level = 1, evolved = false): number {
  const w = newWorld({ seed: 3 });
  w.player.weapons = [{ id, level, cd: 0, active: 0, angle: 0, evolved, damage: 0, kills: 0 }];
  w.player.stats.maxHp = 1e9;
  w.player.hp = 1e9;
  const larva = ENEMY_INDEX.get('larve') ?? 0;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    for (const d of [45, 75, 120]) {
      const e = spawnEnemyAt(w, larva, Math.cos(a) * d, Math.sin(a) * d);
      e.speed = 0;
      e.hp = e.maxHp = 1e6;
    }
  }
  // Pas d'autres ennemis : on fige le temps du directeur hors des vagues.
  w.time = 2000;
  for (let i = 0; i < 60 * 6; i++) step(w, { x: 0, y: 0 });
  return w.player.weapons[0]?.damage ?? 0;
}

describe('armes', () => {
  for (const def of BASE_WEAPONS) {
    it(`${def.name} blesse les ennemis, et plus fort au niveau 8`, () => {
      const d1 = damageDealt(def.id, 1);
      const d8 = damageDealt(def.id, 8);
      expect(d1).toBeGreaterThan(0);
      expect(d8).toBeGreaterThan(d1);
    });
  }

  it('chaque évolution surpasse son arme de base au niveau 8', () => {
    for (const evo of EVOLVED_WEAPONS) {
      const base = BASE_WEAPONS.find((b) => b.evolution?.into === evo.id);
      if (!base) throw new Error(evo.id);
      expect(damageDealt(evo.id, 1, true), evo.id).toBeGreaterThan(damageDealt(base.id, 8) * 0.9);
    }
  });

  it('les statistiques du joueur s’appliquent aux armes', () => {
    const w = newWorld({ shopRanks: { puissance: 5, zone: 2, quantite: 1, recharge: 2 } });
    const ow = w.player.weapons[0];
    if (!ow) throw new Error('arme');
    const p = effective(w.player, ow);
    const base = weaponParams('essaim', 1);
    expect(p.dmg).toBeCloseTo(base.dmg * 1.25);
    expect(p.amount).toBe(base.amount + 1);
    expect(p.area).toBeCloseTo(base.area * 1.2);
    expect(p.cooldown).toBeCloseTo(base.cooldown * 0.95);
  });
});
