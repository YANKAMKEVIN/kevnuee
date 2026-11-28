import type { StatKey } from './types';

export interface ShopItem {
  id: string;
  name: string;
  desc: string;
  stat: StatKey;
  perRank: number;
  maxRank: number;
  baseCost: number;
}

/** Améliorations permanentes achetées avec le miel (or) récolté. */
export const SHOP: ShopItem[] = [
  { id: 'puissance', name: 'Puissance', desc: '+5 % dégâts par rang', stat: 'might', perRank: 0.05, maxRank: 5, baseCost: 200 },
  { id: 'armure', name: 'Armure', desc: '+1 armure par rang', stat: 'armor', perRank: 1, maxRank: 3, baseCost: 600 },
  { id: 'vitalite', name: 'Vitalité', desc: '+10 PV max par rang', stat: 'maxHp', perRank: 10, maxRank: 3, baseCost: 200 },
  { id: 'recuperation', name: 'Récupération', desc: '+0,1 PV/s par rang', stat: 'regen', perRank: 0.1, maxRank: 5, baseCost: 200 },
  { id: 'recharge', name: 'Recharge', desc: '-2,5 % recharge par rang', stat: 'cooldown', perRank: -0.025, maxRank: 2, baseCost: 900 },
  { id: 'zone', name: 'Zone', desc: '+5 % zone par rang', stat: 'area', perRank: 0.05, maxRank: 2, baseCost: 300 },
  { id: 'vitesse', name: 'Vitesse', desc: '+5 % vitesse par rang', stat: 'speed', perRank: 0.05, maxRank: 2, baseCost: 300 },
  { id: 'duree', name: 'Durée', desc: '+15 % durée par rang', stat: 'duration', perRank: 0.15, maxRank: 2, baseCost: 300 },
  { id: 'quantite', name: 'Quantité', desc: '+1 projectile', stat: 'amount', perRank: 1, maxRank: 1, baseCost: 5000 },
  { id: 'aimant', name: 'Aimant', desc: '+25 % rayon de ramassage par rang', stat: 'magnet', perRank: 15, maxRank: 2, baseCost: 300 },
  { id: 'chance', name: 'Chance', desc: '+10 % chance par rang', stat: 'luck', perRank: 0.1, maxRank: 3, baseCost: 600 },
  { id: 'croissance', name: 'Croissance', desc: "+3 % d'expérience par rang", stat: 'growth', perRank: 0.03, maxRank: 5, baseCost: 900 },
  { id: 'avidite', name: 'Avidité', desc: '+10 % miel par rang', stat: 'greed', perRank: 0.1, maxRank: 5, baseCost: 200 },
  { id: 'resurrection', name: 'Résurrection', desc: 'Revivre une fois par partie', stat: 'revives', perRank: 1, maxRank: 1, baseCost: 10000 },
  { id: 'relances', name: 'Relances', desc: '+2 relances de choix par partie', stat: 'rerolls', perRank: 2, maxRank: 3, baseCost: 500 },
  { id: 'bannir', name: 'Bannissement', desc: '+1 bannissement par partie', stat: 'banishes', perRank: 1, maxRank: 3, baseCost: 500 },
  { id: 'passer', name: 'Passer', desc: '+1 choix à passer par partie', stat: 'skips', perRank: 1, maxRank: 2, baseCost: 300 },
  { id: 'malediction', name: 'Malédiction', desc: '+10 % ennemis et PV ennemis (plus de miel)', stat: 'curse', perRank: 0.1, maxRank: 5, baseCost: 1000 },
];

/** Le coût augmente avec le rang visé et avec le nombre total de rangs déjà achetés. */
export function shopCost(item: ShopItem, currentRank: number, totalRanks: number): number {
  return Math.round(item.baseCost * (1 + currentRank) * (1 + totalRanks * 0.1));
}
