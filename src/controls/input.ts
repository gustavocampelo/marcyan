import { WORLD, type InputMode } from '../config/game';
import type { Settings } from '../systems/save';
import { RelativeDrag } from './drag';
export class Controls {
  keys = new Set<string>();
  pointers = new Map<number, string>();
  enabled = false;
  touchVisible = false;
  mode: InputMode = 'keyboard';
  drag = new RelativeDrag();
  sensitivity = 1;
  private abort = new AbortController();
  private root: HTMLElement;
  private lastInput: 'touch' | 'keyboard' | null = null;
  constructor(
    private onPause: () => void,
    private onInteract: () => void,
  ) {
    this.root = document.querySelector('#touch')!;
    this.root.innerHTML = `<div class="drag-pad" data-control="move" aria-label="Arraste horizontal: esquerda sobe, direita desce"><span class="drag-track"></span><span class="drag-label">ESQUERDA: SOBE · DIREITA: DESCE</span><span class="drag-auto">DISPARO AUTOMÁTICO</span></div><div class="touch-weapons"><button data-control="missile" aria-label="Mísseis"><img src="${import.meta.env.BASE_URL}ui/missile.png" alt=""><small>MÍSSEIS</small></button><button data-control="laser" aria-label="Laser"><img src="${import.meta.env.BASE_URL}ui/laser.png" alt=""><small>LASER</small></button></div>`;
    const options = { signal: this.abort.signal };
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.enabled && e.pointerType === 'touch') this.lastInput = 'touch';
      },
      options,
    );
    window.addEventListener(
      'keydown',
      (e) => {
        if (!this.enabled) {
          if (!e.metaKey && !e.ctrlKey) this.lastInput = 'keyboard';
          return;
        }
        if (
          [
            'Space',
            'ArrowUp',
            'ArrowDown',
            'ArrowLeft',
            'ArrowRight',
            'KeyQ',
            'KeyE',
            'KeyW',
            'KeyA',
            'KeyS',
            'KeyD',
            'Escape',
            'KeyP',
          ].includes(e.code)
        ) {
          e.preventDefault();
          if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) this.onPause();
          else this.keys.add(e.code);
        }
      },
      options,
    );
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), options);
    this.root.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.enabled || this.mode !== 'touch') return;
        const el = (e.target as HTMLElement).closest<HTMLElement>('[data-control]');
        if (!el) return;
        const action = el.dataset.control!;
        if (action === 'move' && [...this.pointers.values()].includes('move')) return;
        e.preventDefault();
        this.onInteract();
        el.setPointerCapture(e.pointerId);
        this.pointers.set(e.pointerId, action);
        el.classList.add('pressed');
        if (action === 'move') this.drag.begin(e.clientX);
      },
      options,
    );
    this.root.addEventListener(
      'pointermove',
      (e) => {
        if (this.pointers.get(e.pointerId) !== 'move') return;
        e.preventDefault();
        const canvas = document.querySelector('canvas');
        const width = canvas?.getBoundingClientRect().width ?? WORLD.width;
        this.drag.move(e.clientX, WORLD.width / Math.max(1, width), this.sensitivity);
      },
      options,
    );
    const release = (e: PointerEvent) => {
      const action = this.pointers.get(e.pointerId);
      this.pointers.delete(e.pointerId);
      if (action === 'move') this.drag.clear();
      if (action && ![...this.pointers.values()].includes(action))
        this.root.querySelector(`[data-control="${action}"]`)?.classList.remove('pressed');
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      this.root.addEventListener(event, release, options);
  }
  chooseMode(settings: Settings): InputMode {
    if (settings.inputMode !== 'auto') return settings.inputMode;
    if (settings.touch) return 'touch';
    if (this.lastInput) return this.lastInput;
    return navigator.maxTouchPoints > 0 && matchMedia('(any-pointer: coarse)').matches
      ? 'touch'
      : 'keyboard';
  }
  beginMission(mode: InputMode, sensitivity: number) {
    this.mode = mode;
    this.sensitivity = sensitivity;
    this.clear();
  }
  down(action: string, code: string) {
    return this.enabled && (this.keys.has(code) || [...this.pointers.values()].includes(action));
  }
  autoFire() {
    return this.enabled && this.mode === 'touch';
  }
  displacement(dt: number, speed: number) {
    if (!this.enabled) return 0;
    const keyboard =
      Number(
        this.keys.has('KeyS') ||
          this.keys.has('KeyD') ||
          this.keys.has('ArrowDown') ||
          this.keys.has('ArrowRight'),
      ) -
      Number(
        this.keys.has('KeyW') ||
          this.keys.has('KeyA') ||
          this.keys.has('ArrowUp') ||
          this.keys.has('ArrowLeft'),
      );
    return keyboard ? keyboard * speed * dt : this.drag.step(dt, speed);
  }
  clear() {
    for (const [id, action] of this.pointers) {
      const el = this.root.querySelector<HTMLElement>(`[data-control="${action}"]`);
      if (el?.hasPointerCapture(id)) el.releasePointerCapture(id);
    }
    this.keys.clear();
    this.pointers.clear();
    this.drag.clear();
    this.root.querySelectorAll('.pressed').forEach((el) => el.classList.remove('pressed'));
  }
  show(active: boolean, ship: number, _force = false) {
    this.enabled = active;
    this.clear();
    this.touchVisible = active && this.mode === 'touch';
    this.root.classList.toggle('visible', this.touchVisible);
    (this.root.querySelector('[data-control="missile"]') as HTMLElement).hidden = ship < 2;
    (this.root.querySelector('[data-control="laser"]') as HTMLElement).hidden = ship < 3;
    this.root.dataset.ship = String(ship);
  }
  cooldown(action: string, remaining: number) {
    const el = this.root.querySelector(`[data-control="${action}"] small`);
    if (el)
      el.textContent =
        remaining > 0 ? `${remaining.toFixed(1)}s` : action === 'laser' ? 'LASER' : 'MÍSSEIS';
  }
  destroy() {
    this.abort.abort();
  }
}
