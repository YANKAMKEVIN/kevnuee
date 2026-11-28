/** Petits utilitaires DOM typés. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}

export function $(sel: string, root: ParentNode = document): HTMLElement {
  const e = root.querySelector(sel);
  if (!(e instanceof HTMLElement)) throw new Error(`élément introuvable : ${sel}`);
  return e;
}

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

export function button(label: string, cls: string, onClick: () => void, testId?: string): HTMLButtonElement {
  const b = el('button', `btn ${cls}`, label);
  b.type = 'button';
  if (testId) b.dataset.testid = testId;
  b.addEventListener('click', onClick);
  return b;
}

/** URL d'une illustration peinte ; la couche CSS de repli s'affiche si elle manque. */
export function art(id: string): string {
  return `./assets/${id}.webp`;
}

export function fmt(n: number): string {
  return Math.floor(n).toLocaleString('fr-FR');
}
