import { guideTip, HAND_PATH, type GuideStep } from '../meta/guide';
import { el } from './dom';

const SVG = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${HAND_PATH}"/></svg>`;

/**
 * Main fantôme du premier geste. Elle ne prend aucun toucher (`pointer-events: none`) : le doigt
 * posé dessus atteint le jeu ou la carte qu'elle désigne. Le DOM n'est touché qu'au changement d'étape.
 */
export class Coach {
  private overlay: HTMLElement;
  private tip: HTMLElement;
  private shown: GuideStep = null;
  private touch: boolean;

  constructor(parent: HTMLElement) {
    this.overlay = el('div', 'coach hidden');
    this.overlay.dataset.testid = 'guide';
    this.overlay.innerHTML = `<div class="coach-hand" data-testid="main-guide">${SVG}</div>`;
    this.tip = el('p', 'coach-tip');
    this.tip.setAttribute('role', 'status');
    this.overlay.appendChild(this.tip);
    parent.appendChild(this.overlay);
    this.touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  }

  get step(): GuideStep {
    return this.shown;
  }

  /** Montre l'étape demandée ; `modal` contient la fenêtre de montée de niveau pour l'étape « choisir ». */
  show(step: GuideStep, modal: HTMLElement): void {
    if (step === this.shown) return;
    this.shown = step;
    this.overlay.classList.toggle('hidden', step !== 'deplacer');
    this.tip.textContent = step === 'deplacer' ? guideTip(step, this.touch) : '';
    if (step === 'choisir') this.markChoice(modal);
  }

  /** Éclaire la première carte, assombrit les autres (par filtre : l'entrée animée garde l'opacité). */
  private markChoice(modal: HTMLElement): void {
    const panel = modal.querySelector<HTMLElement>('[data-testid=levelup]');
    const target = modal.querySelector<HTMLElement>('[data-testid=choix-0]');
    if (!panel || !target) return;
    panel.classList.add('guiding');
    for (const c of panel.querySelectorAll<HTMLElement>('.choice')) c.classList.toggle('is-dim', c !== target);
    target.classList.add('is-guide');
    const hand = el('span', 'coach-hand in-card', SVG);
    hand.dataset.testid = 'main-guide';
    target.appendChild(hand);
    const sub = panel.querySelector('.sub');
    if (sub) {
      sub.textContent = guideTip('choisir', this.touch);
      sub.classList.add('coach-line');
    }
  }

  /** La fenêtre a été reconstruite (relance) : l'étape sera remontrée à l'image suivante. */
  invalidate(): void {
    if (this.shown === 'choisir') this.shown = null;
  }
}
