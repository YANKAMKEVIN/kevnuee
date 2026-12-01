/**
 * Premier geste guidé (module pur, sans DOM) : à la toute première partie, une main fantôme montre
 * comment se déplacer, puis, à la première montée de niveau, quelle carte toucher. Une règle à la
 * fois ; chaque étape disparaît une fois faite et ne revient plus (drapeaux dans la sauvegarde).
 */
import type { Phase } from '../sim/state';

export interface GuideFlags {
  /** Le joueur s'est déjà déplacé une fois. */
  moved: boolean;
  /** Le joueur a déjà tranché une montée de niveau. */
  chose: boolean;
}

export type GuideStep = 'deplacer' | 'choisir' | null;

export function freshGuide(): GuideFlags {
  return { moved: false, chose: false };
}

/** Ce que la main désigne selon la phase de la partie (null : rien à montrer). */
export function guideStep(flags: GuideFlags | null, phase: Phase): GuideStep {
  if (!flags) return null;
  if (!flags.moved) return phase === 'play' ? 'deplacer' : null;
  if (!flags.chose && phase === 'levelup') return 'choisir';
  return null;
}

/** Un déplacement compte dès que le joystick ou le clavier pousse franchement. */
export const MOVE_THRESHOLD = 0.2;

/**
 * Avance les drapeaux après une image : vrai si l'un d'eux vient de changer (à sauvegarder).
 * `step` est l'étape montrée juste avant, `push` la longueur du vecteur de déplacement.
 */
export function guideAdvance(flags: GuideFlags | null, step: GuideStep, phase: Phase, push: number): boolean {
  if (!flags) return false;
  if (step === 'deplacer' && push >= MOVE_THRESHOLD) {
    flags.moved = true;
    return true;
  }
  if (step === 'choisir' && phase !== 'levelup') {
    flags.chose = true;
    return true;
  }
  return false;
}

/** Consigne courte affichée près de la main. */
export function guideTip(step: GuideStep, touch: boolean): string {
  if (step === 'deplacer') return touch ? 'Glisse le doigt pour te déplacer' : 'Flèches ou ZQSD pour te déplacer';
  if (step === 'choisir') return touch ? 'Touche la carte éclairée pour la prendre' : 'Clique sur la carte éclairée pour la prendre';
  return '';
}

/** Main fantôme (index pointé vers le haut), dessinée dans une boîte de 64 × 64. */
export const HAND_PATH =
  'M24 30V12a5 5 0 0110 0v14l12.6 3.2A6 6 0 0151 35.6L49 50a8 8 0 01-8 7H30.5a8 8 0 01-6.4-3.2L13.6 39.7a4.4 4.4 0 016.8-5.5L24 38z';
