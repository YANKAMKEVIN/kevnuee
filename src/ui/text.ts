import { passiveDef } from '../data/passives';
import { weaponDef } from '../data/weapons';
import type { Choice } from '../sim/state';

export interface ChoiceText {
  icon: 'weapon' | 'passive' | null;
  id: string;
  name: string;
  tag: string;
  desc: string;
}

export function choiceText(c: Choice): ChoiceText {
  if (c.kind === 'weapon') {
    const d = weaponDef(c.id);
    return { icon: 'weapon', id: c.id, name: d.name, tag: c.level === 1 ? 'Nouvelle arme' : `Niveau ${c.level}`, desc: c.level === 1 ? d.desc : (d.levelText[c.level - 2] ?? '') };
  }
  if (c.kind === 'passive') {
    const d = passiveDef(c.id);
    return { icon: 'passive', id: c.id, name: d.name, tag: c.level === 1 ? 'Nouveau talent' : `Niveau ${c.level}`, desc: d.desc };
  }
  if (c.kind === 'gold') return { icon: null, id: 'gold', name: 'Pot de miel', tag: 'Bonus', desc: `+${c.amount} miel` };
  return { icon: null, id: 'heal', name: 'Gelée fraîche', tag: 'Bonus', desc: `Rend ${c.amount} PV` };
}

/** Indice de l'évolution, affiché sur la carte d'arme. */
export function evolutionHint(id: string): string {
  const d = weaponDef(id);
  if (!d.evolution) return '';
  return `Évolue avec ${passiveDef(d.evolution.passive).name}`;
}
