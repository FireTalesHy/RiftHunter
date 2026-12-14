import { BALANCE as B } from '../config/balance.js';
import { TAU, angleDiff } from './mathutil.js';

export const DAGGER_RADIUS = 46;

/**
 * Armes de corps à corps données par les cartes : elles agissent toutes seules autour du héros,
 * en plus de l'arc (dagues qui tournent, griffes, tourbillon, marteau, faux, nova de lames, estoc, danse des lames).
 */
export class MeleeSystem {
  constructor() { this.reset(); }

  reset() {
    this.angle = 0;
    this.daggers = []; // { x, y, a } positions des dagues tournoyantes (pour le rendu)
    this.t = { claw: 0, spin: 2, hammer: 3, reap: 3, nova: 4, flurry: 0 };
    this.fxGate = 0; // limite les effets d'impact des dagues
    this.shots = 0;
    this.flurries = [];
  }

  /** Dégâts de corps à corps : multiplicateurs, critique, exécution éventuelle. */
  hit(g, e, mult, angle, o = {}) {
    if (e.dead) return;
    const s = g.stats;
    const crit = s.critChance > 0 && g.rng() < s.critChance;
    let dmg = B.player.damage * s.damageMult * s.meleeMult * mult * (crit ? B.player.critMult : 1);
    if (o.execute && !e.boss && e.hp - dmg < e.maxHp * o.execute) {
      dmg = e.hp + 1;
      g.text(e.x, e.y - e.r - 6, 'EXÉCUTION', '#ff5ad1', true);
    }
    g.damageEnemy(e, dmg, { crit, angle, knock: o.knock ?? 0.8, effects: true, source: 'melee', color: o.color });
    if (o.stun && !e.boss && !e.dead) e.stunUntil = g.time + o.stun;
  }

  nearest(g, range) {
    const p = g.player;
    let best = null, bd = range;
    for (const e of g.enemies.items) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y) - e.r;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  inRadius(g, x, y, r) {
    return g.enemies.items.filter((e) => !e.dead && Math.hypot(e.x - x, e.y - y) < r + e.r);
  }

  /** Appelé à chaque tir de l'arc (estoc, danse des lames). */
  onShot(g, angle) {
    const s = g.stats, p = g.player;
    this.shots++;
    if (s.thrustEvery > 0 && this.shots % s.thrustEvery === 0) {
      const len = s.thrustLen;
      for (const e of g.enemies.items) {
        if (e.dead) continue;
        const dx = e.x - p.x, dy = e.y - p.y;
        const along = dx * Math.cos(angle) + dy * Math.sin(angle);
        const side = Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle));
        if (along > -e.r && along < len + e.r && side < 14 + e.r) this.hit(g, e, s.thrustDmg, angle, { knock: 1.4, color: '#ffe066' });
      }
      g.addFx('thrust', p.x, p.y - 2, { angle });
      g.emit('thrust', {});
    }
    if (s.flurryDmg > 0 && this.t.flurry <= 0) {
      const e = this.nearest(g, 110);
      if (e) {
        this.t.flurry = 1.1;
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        g.addFx('flurry', p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 14, { angle: a });
        this.flurries.push({ e, n: 5, t: 0, a });
        g.emit('flurry', {});
      }
    }
  }

  update(g, dt) {
    const s = g.stats, p = g.player;
    for (const k in this.t) this.t[k] -= dt;
    this.fxGate -= dt;

    // dagues tournoyantes
    const n = s.daggers;
    this.angle += dt * (3.6 + n * 0.25);
    this.daggers.length = 0;
    for (let i = 0; i < n; i++) {
      const a = this.angle + (i * TAU) / n;
      const d = { x: p.x + Math.cos(a) * DAGGER_RADIUS, y: p.y + Math.sin(a) * DAGGER_RADIUS, a };
      this.daggers.push(d);
      for (const e of g.enemies.items) {
        if (e.dead || g.time < e.dagHit) continue;
        if (Math.hypot(e.x - d.x, e.y - d.y) < e.r + 7) {
          e.dagHit = g.time + 0.35;
          this.hit(g, e, s.daggerDmg, a + Math.PI / 2, { knock: 0.5 });
          if (this.fxGate <= 0) { this.fxGate = 0.07; g.addFx('dagger_hit', e.x, e.y, { angle: a + Math.PI / 2 }); }
        }
      }
    }

    // griffes d'ombre : lacèrent ce qui s'approche
    if (s.clawDmg > 0 && this.t.claw <= 0) {
      const e = this.nearest(g, s.clawRange);
      if (e) {
        this.t.claw = s.clawCd;
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        this.hit(g, e, s.clawDmg, a, { knock: 1, color: '#c684ff' });
        g.addFx('claw', e.x - Math.cos(a) * 10, e.y - Math.sin(a) * 10, { angle: a });
        g.emit('claw', {});
      }
    }

    // tourbillon d'acier
    if (s.spinDmg > 0 && this.t.spin <= 0) {
      const targets = this.inRadius(g, p.x, p.y, s.spinR);
      if (targets.length) {
        this.t.spin = s.spinEvery;
        for (const e of targets) this.hit(g, e, s.spinDmg, Math.atan2(e.y - p.y, e.x - p.x), { knock: 1.6 });
        g.addFx('spin', p.x, p.y, { scale: s.spinR / 80, scaleY: 1.9 });
        g.addRing(p.x, p.y, s.spinR, '#9bdcff');
        g.shake(4);
        g.emit('spin', {});
      } else this.t.spin = 0.3;
    }

    // marteau sismique
    if (s.hammerDmg > 0 && this.t.hammer <= 0) {
      const t = this.nearest(g, 170);
      if (t) {
        this.t.hammer = s.hammerEvery;
        for (const e of this.inRadius(g, t.x, t.y, s.hammerR)) this.hit(g, e, s.hammerDmg, Math.atan2(e.y - t.y, e.x - t.x), { knock: 2, stun: 0.9, color: '#ffb347' });
        g.addFx('hammer', t.x, t.y, { scale: s.hammerR / 80 });
        g.addRing(t.x, t.y, s.hammerR, '#ffb347');
        g.shake(8); g.hitStop = Math.max(g.hitStop, 0.06);
        g.emit('hammer', {});
      } else this.t.hammer = 0.4;
    }

    // faux du néant : vise la direction la plus peuplée
    if (s.reapDmg > 0 && this.t.reap <= 0) {
      let bestA = 0, bestN = 0;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * TAU;
        let c = 0;
        for (const e of g.enemies.items) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < s.reapR + e.r && Math.abs(angleDiff(Math.atan2(e.y - p.y, e.x - p.x), a)) < s.reapHalf) c++;
        }
        if (c > bestN) { bestN = c; bestA = a; }
      }
      if (bestN > 0) {
        this.t.reap = s.reapEvery;
        for (const e of g.enemies.items) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < s.reapR + e.r && Math.abs(angleDiff(Math.atan2(e.y - p.y, e.x - p.x), bestA)) < s.reapHalf) {
            this.hit(g, e, s.reapDmg, Math.atan2(e.y - p.y, e.x - p.x), { knock: 1.8, execute: 0.2, color: '#ff5ad1' });
          }
        }
        g.addFx('reap', p.x, p.y, { angle: bestA, scale: s.reapR / 140 });
        g.shake(10); g.hitStop = Math.max(g.hitStop, 0.09); g.screenFlash('#ff5ad1', 0.25);
        g.emit('reap', {});
      } else this.t.reap = 0.3;
    }

    // nova de lames : une couronne de dagues projetées tout autour
    if (s.novaCount > 0 && this.t.nova <= 0 && this.nearest(g, 260)) {
      this.t.nova = s.novaEvery;
      const off = g.rng() * TAU;
      for (let i = 0; i < s.novaCount; i++) g.fireDagger(p.x, p.y, off + (i * TAU) / s.novaCount, s.novaDmg);
      g.addFx('mythic', p.x, p.y, { scale: 0.9 });
      g.shake(5); g.screenFlash('#ffe066', 0.18);
      g.emit('nova', {});
    }

    // danse des lames : 5 coups rapides sur la cible
    for (let i = this.flurries.length - 1; i >= 0; i--) {
      const f = this.flurries[i];
      f.t -= dt;
      if (f.t > 0) continue;
      if (f.e.dead || f.n <= 0) { this.flurries.splice(i, 1); continue; }
      f.t = 0.07; f.n--;
      this.hit(g, f.e, s.flurryDmg, f.a + (g.rng() - 0.5), { knock: 0.25 });
    }
  }
}
