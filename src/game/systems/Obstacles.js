import { OBSTACLE_COUNT } from '../data/layouts.js';
import { clamp } from './mathutil.js';

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/** Blocs de pierre rectangulaires qui glissent d'une disposition à l'autre et peuvent bouger pendant la vague. */
export class ObstacleField {
  constructor() {
    this.list = Array.from({ length: OBSTACLE_COUNT }, () => ({ x: 0, y: 0, w: 0, h: 0 }));
    this.reset();
  }

  reset() {
    for (const o of this.list) { o.x = 0; o.y = 0; o.w = 0; o.h = 0; }
    this.layout = null; this.from = null;
    this.t = 0; this.trans = 0; this.transDur = 0;
  }

  /** Passe à une nouvelle disposition en `dur` secondes (0 = immédiat). */
  setLayout(layout, dur = 0) {
    this.from = this.list.map((o) => ({ ...o }));
    this.layout = layout;
    this.t = 0; this.trans = 0; this.transDur = dur;
    this.update(0);
  }

  get shifting() { return this.trans < this.transDur; }
  get moving() { return !!this.layout && (this.layout.moving || this.shifting); }

  update(dt) {
    if (!this.layout) return;
    this.t += dt; this.trans += dt;
    const k = this.transDur > 0 ? ease(Math.min(1, this.trans / this.transDur)) : 1;
    for (let i = 0; i < this.list.length; i++) {
      const o = this.list[i], to = this.layout.at(i, this.t), f = this.from[i];
      o.x = f.x + (to.x - f.x) * k; o.y = f.y + (to.y - f.y) * k;
      o.w = f.w + (to.w - f.w) * k; o.h = f.h + (to.h - f.h) * k;
    }
  }

  /** Premier bloc qui touche le disque (x, y, r), sinon null. */
  hit(x, y, r = 0) {
    for (const o of this.list) {
      if (o.w <= 1 || o.h <= 1) continue;
      if (Math.abs(x - o.x) < o.w / 2 + r && Math.abs(y - o.y) < o.h / 2 + r) return o;
    }
    return null;
  }

  /** Repousse une entité circulaire hors des blocs (glisse le long des bords). */
  resolve(ent, r) {
    for (const o of this.list) {
      if (o.w <= 1 || o.h <= 1) continue;
      const hw = o.w / 2, hh = o.h / 2, dx = ent.x - o.x, dy = ent.y - o.y;
      if (Math.abs(dx) >= hw + r || Math.abs(dy) >= hh + r) continue;
      const nx = dx - clamp(dx, -hw, hw), ny = dy - clamp(dy, -hh, hh);
      const d2 = nx * nx + ny * ny;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2), push = r - d;
        ent.x += (nx / d) * push; ent.y += (ny / d) * push;
      } else { // centre dans le bloc : sortie par le côté le plus proche
        const px = hw + r - Math.abs(dx), py = hh + r - Math.abs(dy);
        if (px < py) ent.x += (dx >= 0 ? 1 : -1) * px; else ent.y += (dy >= 0 ? 1 : -1) * py;
      }
    }
  }

  /** Fait rebondir un projectile sur le bloc `o` : l'axe dépend de la position précédente (px, py). */
  reflect(s, o) {
    const hw = o.w / 2 + s.r;
    if (Math.abs(s.px - o.x) < hw) s.vy = -s.vy; else s.vx = -s.vx;
    s.x = s.px; s.y = s.py;
    s.angle = Math.atan2(s.vy, s.vx);
  }
}
