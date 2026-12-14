const KEYS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
}; // KeyW/A/S/D = WASD en QWERTY et ZQSD en AZERTY (positions physiques)

/** Clavier (ZQSD/WASD/flèches) + joystick virtuel tactile à gauche. */
export class InputSystem {
  constructor({ zone, base, knob, onSkill, onPause, onAnyGesture }) {
    this.zone = zone; this.base = base; this.knob = knob;
    this.onSkill = onSkill; this.onPause = onPause; this.onAnyGesture = onAnyGesture;
    this.down = new Set();
    this.stick = { x: 0, y: 0 };
    this.pointer = null;
    this.radius = 56;
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => { this.down.clear(); this.release(); });
    zone.addEventListener('pointerdown', (e) => this.start(e));
    zone.addEventListener('pointermove', (e) => this.move(e));
    zone.addEventListener('pointerup', (e) => this.end(e));
    zone.addEventListener('pointercancel', (e) => this.end(e));
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  key(e, down) {
    if (e.repeat && down) { if (e.code === 'Space' || e.code === 'Escape') e.preventDefault(); return; }
    if (down) this.onAnyGesture?.();
    const watched = Object.values(KEYS).flat();
    if (watched.includes(e.code)) {
      if (down) this.down.add(e.code); else this.down.delete(e.code);
      e.preventDefault();
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (down) this.onSkill?.();
    } else if (e.code === 'Escape' && down) {
      this.onPause?.();
    }
  }

  start(e) {
    if (this.pointer !== null) return;
    this.onAnyGesture?.();
    this.pointer = e.pointerId;
    this.zone.setPointerCapture?.(e.pointerId);
    this.ox = e.clientX; this.oy = e.clientY;
    this.base.style.left = `${this.ox}px`; this.base.style.top = `${this.oy}px`;
    this.knob.style.transform = 'translate(-50%,-50%)';
    this.base.classList.add('active');
    this.stick.x = 0; this.stick.y = 0;
  }
  move(e) {
    if (e.pointerId !== this.pointer) return;
    let dx = e.clientX - this.ox, dy = e.clientY - this.oy;
    const d = Math.hypot(dx, dy);
    const k = d > this.radius ? this.radius / d : 1;
    dx *= k; dy *= k;
    this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const m = Math.hypot(dx, dy) / this.radius;
    if (m < 0.12) { this.stick.x = 0; this.stick.y = 0; } // zone morte : le héros peut s'immobiliser
    else { this.stick.x = dx / this.radius; this.stick.y = dy / this.radius; }
  }
  end(e) { if (e.pointerId === this.pointer) this.release(); }
  release() {
    this.pointer = null;
    this.stick.x = 0; this.stick.y = 0;
    this.base.classList.remove('active');
  }

  /** Vecteur de déplacement courant (clavier prioritaire s'il est actif). */
  vector() {
    const d = this.down;
    const kx = (KEYS.right.some((c) => d.has(c)) ? 1 : 0) - (KEYS.left.some((c) => d.has(c)) ? 1 : 0);
    const ky = (KEYS.down.some((c) => d.has(c)) ? 1 : 0) - (KEYS.up.some((c) => d.has(c)) ? 1 : 0);
    if (kx || ky) return { x: kx, y: ky };
    return this.stick;
  }

  reset() { this.down.clear(); this.release(); }
}
