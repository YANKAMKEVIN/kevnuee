import { weaponDef, weaponParams } from '../data/weapons';
import type { WeaponParams } from '../data/types';
import type { OwnedWeapon, Player } from './state';

/** Paramètres effectifs d'une arme une fois les statistiques du joueur appliquées. */
export function effective(p: Player, w: OwnedWeapon): WeaponParams {
  const base = weaponParams(w.id, w.level);
  const def = weaponDef(w.id);
  const s = p.stats;
  const angular = def.pattern === 'orbit' || def.pattern === 'beam';
  return {
    dmg: base.dmg * s.might,
    cooldown: Math.max(0.05, base.cooldown * s.cooldown),
    amount: def.pattern === 'aura' ? 1 : Math.max(1, Math.round(base.amount + s.amount)),
    area: base.area * s.area,
    speed: angular ? base.speed * (1 + (s.projSpeed - 1) * 0.5) : base.speed * s.projSpeed,
    pierce: base.pierce,
    duration: base.duration * s.duration,
    knockback: base.knockback,
    hitEvery: Math.max(0.12, base.hitEvery),
    slow: base.slow,
  };
}
