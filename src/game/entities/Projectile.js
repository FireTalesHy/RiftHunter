import { angleDiff } from '../systems/mathutil.js';
import { BALANCE as B } from '../config/balance.js';

export function createEnemyShot() {
  return { x: 0, y: 0, vx: 0, vy: 0, r: 4, damage: 1, life: 1, source: '', color: '#ffb347' };
}
export function createPlayerShot() {
  return { x: 0, y: 0, vx: 0, vy: 0, r: 12, damage: 1, left: 0, angle: 0, hit: [], kind: 'wave', pierce: 99, mult: 1 };
}

export function updateEnemyShots(g, dt) {
  const p = g.player;
  const half = g.arenaHalf;
  g.eProj.sweep((s) => {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.life <= 0 || Math.abs(s.x) > half || Math.abs(s.y) > half) return false;
    for (const o of g.orbs) {
      if (Math.hypot(s.x - o.x, s.y - o.y) < s.r + o.r) { g.burst(s.x, s.y, '#5fd8ff', 4, 50); return false; }
    }
    if (p.invuln <= 0 && Math.hypot(s.x - p.x, s.y - p.y) < s.r + p.r) {
      g.hurtPlayer(s.damage, s.source);
      return false;
    }
    return true;
  });
}

export function updatePlayerShots(g, dt) {
  const half = g.arenaHalf;
  const stats = g.stats;
  g.pProj.sweep((s) => {
    const step = Math.hypot(s.vx, s.vy) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.left -= step;
    if (s.left <= 0 || Math.abs(s.x) > half || Math.abs(s.y) > half) return false;
    for (const e of g.enemies.items) {
      if (e.dead || s.hit.includes(e.id)) continue;
      if (Math.hypot(e.x - s.x, e.y - s.y) < s.r + e.r) {
        s.hit.push(e.id);
        if (s.kind === 'arrow') {
          const crit = stats.critChance > 0 && g.rng() < stats.critChance;
          g.damageEnemy(e, s.damage * (crit ? B.player.critMult : 1), { crit, angle: s.angle, knock: 0.45, effects: true, source: 'arrow' });
          if (s.hit.length > s.pierce) { g.burst(s.x, s.y, '#e8d8b0', 3, 50); return false; }
        } else {
          g.damageEnemy(e, s.damage, { angle: s.angle, knock: 0.6, effects: true, source: 'wave' });
        }
      }
    }
    return true;
  });
}

export { angleDiff };
