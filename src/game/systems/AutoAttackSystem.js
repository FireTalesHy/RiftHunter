import { BALANCE as B } from '../config/balance.js';
import { angleDiff } from './mathutil.js';

export class AutoAttackSystem {
  constructor() { this.reset(); }
  reset() {
    this.idle = 0;
    this.cooldown = 0;
    this.swing = null; // { t, angle, done } : tir en préparation (arc bandé)
    this.strikes = 0;
  }

  /** Cible la plus proche dans la portée de l'arc ; à égalité, la plus proche de l'orientation actuelle. */
  findTarget(g) {
    const p = g.player;
    const range = g.stats.baseRange * g.stats.rangeMult;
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
    if (moveMag > P.moveThreshold) { // le déplacement annule immédiatement tout tir en préparation
      this.idle = 0;
      this.swing = null;
      return;
    }
    this.idle += dt;
    if (this.swing) {
      this.swing.t += dt;
      if (!this.swing.done && this.swing.t >= P.windup) {
        this.swing.done = true;
        this.cooldown = g.stats.interval / g.stats.atkSpeedMult;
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

  /** Lâche la salve : flèches en éventail, directions bonus, trait d'énergie, écho, rafale. */
  strike(g, angle) {
    const p = g.player, s = g.stats;
    this.strikes++;
    g.attackAt(p.x, p.y, angle, 1);
    g.meleeSys.onShot(g, angle);
    if (s.waveEvery > 0 && this.strikes % s.waveEvery === 0) g.fireWave(angle, s.waveDmg);
    if (s.echoEvery > 0 && this.strikes % s.echoEvery === 0) g.addEcho(p.x, p.y, angle);
    if (s.burstChance > 0 && g.rng() < s.burstChance) g.queued.push({ t: 0.12, angle });
  }
}
