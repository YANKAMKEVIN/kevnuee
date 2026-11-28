import type { PassiveDef } from './types';

export const PASSIVES: PassiveDef[] = [
  { id: 'gelee', name: 'Gelée royale', desc: '+10 % dégâts', color: '#ffd166', maxLevel: 5, perLevel: { might: 0.1 } },
  { id: 'rayonnement', name: 'Rayonnement', desc: '+10 % zone', color: '#ffe08a', maxLevel: 5, perLevel: { area: 0.1 } },
  { id: 'ailes', name: 'Ailes de soie', desc: '+10 % vitesse', color: '#bde0fe', maxLevel: 5, perLevel: { speed: 0.1 } },
  { id: 'cire_dure', name: 'Cire durcie', desc: '+1 armure', color: '#e9a15a', maxLevel: 5, perLevel: { armor: 1 } },
  { id: 'nectar', name: 'Nectar', desc: '+20 PV max', color: '#ff8fab', maxLevel: 5, perLevel: { maxHp: 20 } },
  { id: 'sablier', name: 'Sablier de miel', desc: '-8 % recharge', color: '#f4a261', maxLevel: 5, perLevel: { cooldown: -0.08 } },
  { id: 'aimant', name: 'Aimant de cuivre', desc: '+30 % rayon de ramassage', color: '#e76f51', maxLevel: 5, perLevel: { magnet: 18 } },
  { id: 'trefle', name: 'Trèfle doré', desc: '+10 % chance', color: '#95d5b2', maxLevel: 5, perLevel: { luck: 0.1 } },
  { id: 'bourdon', name: 'Bourdonnement', desc: '+10 % durée et vitesse des tirs', color: '#cdb4db', maxLevel: 5, perLevel: { duration: 0.1, projSpeed: 0.1 } },
  { id: 'tambour', name: 'Ruche-mère', desc: '+1 projectile', color: '#ffc8a2', maxLevel: 2, perLevel: { amount: 1 } },
  { id: 'rosee', name: 'Rosée', desc: '+0,3 PV par seconde', color: '#a8dadc', maxLevel: 5, perLevel: { regen: 0.3 } },
  { id: 'couronne', name: 'Couronne de cire', desc: "+8 % d'expérience", color: '#ffe5a0', maxLevel: 5, perLevel: { growth: 0.08 } },
];

const BY_ID = new Map(PASSIVES.map((p) => [p.id, p]));

export function passiveDef(id: string): PassiveDef {
  const p = BY_ID.get(id);
  if (!p) throw new Error(`passif inconnu : ${id}`);
  return p;
}
