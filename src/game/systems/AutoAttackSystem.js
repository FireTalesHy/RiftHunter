import { BALANCE as B } from '../config/balance.js';
import { angleDiff } from './mathutil.js';

const DEG = Math.PI / 180;

/** Ennemis touchés par une frappe : le plus proche d'abord, dans l'arc, jusqu'à `max` cibles. */
export function collectTargets(g, x, y, angle, range, halfRad, max, primary = null) {
  const list = [];
  for (const e of g.enemies.items) {
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y;
    const d = Math.hypot(dx, dy);
    if (d - e.r > range) continue;
    if (e !== primary && Math.abs(angleDiff(Math.atan2(dy, dx), angle)) > halfRad + Math.asin(Math.min(1, e.r / Math.max(d, e.r)))) continue;
    list.push({ e, d });
  }
  list.sort((a, b) => (a.e === primary ? -1 : b.e === primary ? 1 : a.d - b.d));
  return list.slice(0, max).map((o) => o.e);
}

export class AutoAttackSystem {
  constructor() { this.reset(); }
  reset() {
    this.idle = 0;
    this.cooldown = 0;
    this.swing = null; // { t, angle, done }
    this.strikes = 0;
  }

  /** Cible la plus proche dans la portée de mêlée ; à égalité, la plus proche de l'orientation actuelle. */
  findTarget(g) {
    const p = g.player;
    const range = B.player.range * g.stats.rangeMult;
    let best = null, bestD = Infinity, bestA = Infinity;
    for (const e of g.enemies.items) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y;
      const d = Math.hypot(dx, dy) - e.r;
      if (d > range) continue;
      const a = Math.abs(angleDiff(Math.atan2(dy, dx), p.facing));
      if (d < bestD - 1 || (Math.abs(d - bestD) <= 1 && a < bestA)) { best = e; bestD = d; bestA = a; }
    }
    return best;
  }

  /** moveMag : intensité de l'entrée de déplacement (0..1). */
  update(g, dt, moveMag) {
    const P = B.player;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (moveMag > P.moveThreshold) { // le déplacement annule immédiatement toute attaque en cours
      this.idle = 0;
      this.swing = null;
      return;
    }
    this.idle += dt;
    if (this.swing) {
      this.swing.t += dt;
      if (!this.swing.done && this.swing.t >= P.windup) {
        this.swing.done = true;
        this.cooldown = P.attackInterval / g.stats.atkSpeedMult;
        this.strike(g, this.swing.angle);
      }
      if (this.swing.t >= P.swingDuration) this.swing = null;
      return;
    }
    if (this.idle >= P.idleDelay && this.cooldown <= 0) {
      const target = this.findTarget(g);
      if (target) { // si aucune cible : on reste immobile, jamais de déplacement automatique
        const p = g.player;
        p.facing = Math.atan2(target.y - p.y, target.x - p.x);
        this.swing = { t: 0, angle: p.facing, done: false };
        g.emit('swing', { angle: p.facing });
      }
    }
  }

  /** Résout une frappe : dégâts appliqués une seule fois par cible. */
  strike(g, angle) {
    const p = g.player, s = g.stats;
    const range = B.player.range * s.rangeMult;
    const halfRad = (s.maxTargets > 1 ? s.arcHalfDeg : B.player.baseArcHalfDeg) * DEG;
    this.strikes++;
    const primary = this.findTarget(g);
    const targets = collectTargets(g, p.x, p.y, angle, range, halfRad, s.maxTargets, primary);
    g.addSlash(p.x, p.y, angle, range, halfRad, '#bfe9ff');
    g.hitTargets(targets, angle, 1, true);
    if (s.waveEvery > 0 && this.strikes % s.waveEvery === 0) g.fireWave(angle, s.waveDmg);
    if (s.echoEvery > 0 && this.strikes % s.echoEvery === 0) g.addEcho(p.x, p.y, angle);
  }
}
