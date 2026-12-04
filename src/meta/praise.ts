/**
 * Mots de la fin de partie (module pur, sans DOM) : un titre de victoire qui varie, une phrase qui
 * nomme la performance ou la cause de l'échec, ce qui attend le joueur ensuite, et les boutons.
 */
import { formatTime } from '../core/math';
import { ACHIEVEMENTS } from '../data/achievements';
import { enemyDef } from '../data/enemies';
import type { SaveData } from '../save/schema';
import type { World } from '../sim/state';

export type Ending = 'victoire' | 'defaite' | 'abandon';

/** Titres de victoire : ils changent d'une aube à l'autre. */
export const WIN_TITLES = [
  'L’Aube se lève',
  'La Nuée recule',
  'Ruche sauvée',
  'Garde tenue',
  'Vergelune respire',
  'Miel et lumière',
  'Le soleil te salue',
  'Quinze minutes de gloire',
] as const;
export const LOSE_TITLE = 'La Nuée a eu raison de toi';
export const QUIT_TITLE = 'Garde levée';

export function endingOf(w: World, quit: boolean): Ending {
  if (w.phase === 'victory') return 'victoire';
  return quit ? 'abandon' : 'defaite';
}

export function endingTitle(ending: Ending, w: Pick<World, 'seed' | 'kills'>): string {
  if (ending === 'defaite') return LOSE_TITLE;
  if (ending === 'abandon') return QUIT_TITLE;
  // Mélange de la graine et du score : deux aubes voisines ont rarement le même titre.
  const h = Math.imul((w.seed ^ Math.imul(w.kills, 0x9e3779b1)) | 0, 0x85ebca6b) >>> 0;
  return WIN_TITLES[Math.floor((h / 2 ** 32) * WIN_TITLES.length)] ?? WIN_TITLES[0];
}

const plural = (n: number, one: string, many: string): string => `${n.toLocaleString('fr-FR')} ${n > 1 ? many : one}`;

/** Rayon (unités monde) dans lequel on compte la foule qui a submergé le joueur. */
export const CROWD_RADIUS = 160;

/** Pourquoi la partie s'est arrêtée : le boss en vie, sinon la foule autour du joueur. */
export function deathCause(w: World): string {
  const at = formatTime(w.time);
  if (w.bossAlive) return `${enemyDef(w.bossAlive).name} a eu le dernier mot à ${at}.`;
  const p = w.player;
  let near = 0;
  for (const e of w.enemies) if (e.alive && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= CROWD_RADIUS ** 2) near++;
  if (near >= 2) return `Tes PV sont tombés à zéro à ${at}, au milieu de ${plural(near, 'créature', 'créatures')}.`;
  return `Tes PV sont tombés à zéro à ${at}.`;
}

/** Une phrase qui nomme ce que le joueur a fait (ou pourquoi il a perdu). */
export function performanceLine(ending: Ending, w: World, stageName: string): string {
  if (ending === 'abandon') return `Garde quittée à ${formatTime(w.time)} sur ${stageName}.`;
  if (ending === 'defaite') return deathCause(w);
  const bosses = w.bossesKilled.length;
  const evo = w.evolutions.length ? `, ${plural(w.evolutions.length, 'arme évoluée', 'armes évoluées')}` : '';
  return `${stageName} libérée : ${plural(w.kills, 'créature vaincue', 'créatures vaincues')}, ${plural(bosses, 'boss abattu', 'boss abattus')}${evo}, niveau ${w.player.level}.`;
}

/** Les caps à viser, dans l'ordre où un joueur les rencontre. */
const GOALS = ['survive_5', 'survive_10', 'reine', 'bourdon', 'clear_prairie', 'clear_marais', 'clear_serre', 'clear_coeur', 'level_30', 'kills_2000'];

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

/** Ce qui attend le joueur : affiché en dernier. */
export function nextReward(save: SaveData, fresh: string[]): string {
  const unlocked = fresh.map((id) => ACHIEVEMENTS.find((a) => a.id === id)).find((a) => a?.reward.startsWith('Débloque'));
  if (unlocked) return `Débloqué : ${unlocked.reward.replace(/^Débloque /, '')}.`;
  const id = GOALS.find((g) => !save.achievements.includes(g));
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return 'Toutes les terres sont libérées : il reste des succès à cueillir dans le grimoire.';
  const best = Math.max(0, ...Object.values(save.life.bestTime));
  const record = a.id.startsWith('survive') ? ` (record : ${formatTime(best)})` : '';
  const reward = a.reward ? ` · ${a.reward}` : '';
  return `Prochain cap : ${lower(a.desc.replace(/\.$/, ''))}${record}${reward}.`;
}

export interface EndingButtons {
  /** La grande alvéole de miel : relancer (« Revanche » après une défaite) ou rentrer au camp. */
  primary: 'rejouer' | 'retour';
  retry: string;
  camp: string;
}

/** « Revanche » n'a de sens qu'après une défaite ; après une victoire, on rentre fêter au camp. */
export function endingButtons(ending: Ending): EndingButtons {
  if (ending === 'defaite') return { primary: 'rejouer', retry: 'Revanche', camp: 'Rentrer à la ruche' };
  if (ending === 'abandon') return { primary: 'rejouer', retry: 'Recommencer', camp: 'Rentrer à la ruche' };
  return { primary: 'retour', retry: 'Essaimer encore', camp: 'Rentrer à la ruche' };
}
