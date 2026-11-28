import type { Input as SimInput } from '../sim/step';

/** Clavier (ZQSD / WASD / flèches), joystick tactile flottant ou fixe, et manette. */
export class Input {
  private keys = new Set<string>();
  private touchId: number | null = null;
  private ox = 0;
  private oy = 0;
  private tx = 0;
  private ty = 0;
  readonly radius = 56;
  mode: 'flottant' | 'fixe' = 'flottant';
  /** Pilote externe (bot) prioritaire quand défini. */
  override: (() => SimInput) | null = null;
  onPause: (() => void) | null = null;
  private stick: HTMLElement;
  private knob: HTMLElement;
  private surface: HTMLElement;

  constructor(surface: HTMLElement, stick: HTMLElement, knob: HTMLElement) {
    this.surface = surface;
    this.stick = stick;
    this.knob = knob;
    window.addEventListener('keydown', this.down);
    window.addEventListener('keyup', this.up);
    window.addEventListener('blur', () => this.keys.clear());
    surface.addEventListener('pointerdown', this.pdown);
    window.addEventListener('pointermove', this.pmove);
    window.addEventListener('pointerup', this.pup);
    window.addEventListener('pointercancel', this.pup);
  }

  private down = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      this.onPause?.();
      return;
    }
    this.keys.add(e.key.toLowerCase());
  };

  private up = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private pdown = (e: PointerEvent): void => {
    if (this.touchId !== null) return;
    this.touchId = e.pointerId;
    const r = this.surface.getBoundingClientRect();
    if (this.mode === 'fixe') {
      this.ox = r.left + 96;
      this.oy = r.bottom - 120;
    } else {
      this.ox = e.clientX;
      this.oy = e.clientY;
    }
    this.tx = e.clientX;
    this.ty = e.clientY;
    this.showStick();
  };

  private pmove = (e: PointerEvent): void => {
    if (e.pointerId !== this.touchId) return;
    this.tx = e.clientX;
    this.ty = e.clientY;
    this.showStick();
  };

  private pup = (e: PointerEvent): void => {
    if (e.pointerId !== this.touchId) return;
    this.touchId = null;
    this.stick.style.opacity = this.mode === 'fixe' ? '0.5' : '0';
    this.knob.style.transform = 'translate(-50%, -50%)';
  };

  private showStick(): void {
    const [dx, dy] = this.touchVec();
    this.stick.style.left = `${this.ox}px`;
    this.stick.style.top = `${this.oy}px`;
    this.stick.style.opacity = '1';
    this.knob.style.transform = `translate(calc(-50% + ${dx * this.radius}px), calc(-50% + ${dy * this.radius}px))`;
  }

  private touchVec(): [number, number] {
    const dx = this.tx - this.ox;
    const dy = this.ty - this.oy;
    const l = Math.hypot(dx, dy);
    if (l < 4) return [0, 0];
    const m = Math.min(1, l / this.radius);
    return [(dx / l) * m, (dy / l) * m];
  }

  vector(): SimInput {
    if (this.override) return this.override();
    if (this.touchId !== null) {
      const [x, y] = this.touchVec();
      return { x, y };
    }
    let x = 0;
    let y = 0;
    const k = this.keys;
    if (k.has('arrowleft') || k.has('q') || k.has('a')) x -= 1;
    if (k.has('arrowright') || k.has('d')) x += 1;
    if (k.has('arrowup') || k.has('z') || k.has('w')) y -= 1;
    if (k.has('arrowdown') || k.has('s')) y += 1;
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > 0.2) { x = ax; y = ay; }
    }
    const l = Math.hypot(x, y);
    return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }

  setMode(mode: 'flottant' | 'fixe'): void {
    this.mode = mode;
    this.stick.style.opacity = mode === 'fixe' ? '0.5' : '0';
    if (mode === 'fixe') {
      const r = this.surface.getBoundingClientRect();
      this.stick.style.left = `${r.left + 96}px`;
      this.stick.style.top = `${r.bottom - 120}px`;
    }
  }

  reset(): void {
    this.keys.clear();
    this.touchId = null;
  }
}
