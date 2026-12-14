import { angleDiff } from '../systems/mathutil.js';
import { BALANCE as B } from '../config/balance.js';

export function createEnemyShot() {
  return { x: 0, y: 0, vx: 0, vy: 0, r: 4, damage: 1, life: 1, source: '', color: '#ffb347' };
}
export function createPlayerShot() {
  return { x: 0, y: 0, vx: 0, vy: 0, r: 12, damage: 1, left: 0, angle: 0, hit: [], kind: 'wave', pierce: 99, px: 0, py: 0, bounces: 0, rico: 0, homing: 0, fire: false, volt: false, explode: false };
}

export function updateEnemyShots(g, dt) {
  const p = g.player;
  const half = g.arenaHalf;
  g.eProj.sweep((s) => {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.life <= 0 || Math.abs(s.x) > half || Math.abs(s.y) > half) return false;
    if (g.obstacles.hit(s.x, s.y, s.r)) { g.burst(s.x, s.y, '#ffb347', 3, 40); return false; }
    for (const o of g.orbs) {
      if (Math.hypot(s.x - o.x, s.y - o.y) < s.r + o.r) { g.burst(s.x, s.y, '#5fd8ff', 4, 50); return false; }
    }
    if (p.invuln <= 0 && Math.hypot(s.x - p.x, s.y - p.y) < s.r + p.r) {
      if (g.hurtPlayer(s.damage, s.source) && s.chill) g.chill(s.chill);
      return false;
    }
    return true;
  });
}

/** Cible la plus proche non encore touchée, dans un rayon donné. */
function nearestOther(g, x, y, range, hit) {
  let best = null, bd = range;
  for (const e of g.enemies.items) {
    if (e.dead || hit.includes(e.id)) continue;
    const d = Math.hypot(e.x - x, e.y - y) - e.r;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/** Impact d'une flèche : dégâts, effets élémentaires, puis ricochet, perforation ou fin. Renvoie false si la flèche disparaît. */
function arrowHit(g, s, e) {
  const st = g.stats;
  const crit = st.critChance > 0 && g.rng() < st.critChance;
  const dmg = s.damage * (crit ? B.player.critMult : 1);
  g.damageEnemy(e, dmg, { crit, angle: s.angle, knock: 0.45, effects: true, source: 'arrow' });
  if (crit) g.addFx('crit', e.x, e.y + 6, { angle: s.angle });
  else if (g.time - (g.lastHitFx || 0) > 0.04) { g.lastHitFx = g.time; g.addFx('hit', e.x - Math.cos(s.angle) * e.r, e.y - Math.sin(s.angle) * e.r, { angle: s.angle }); }
  if (s.volt) g.chainLightning(e, s.damage * st.chainDmg, st.chain);
  if (s.explode) g.explode(e.x, e.y, st.explodeR, s.damage * st.explodeDmg, e);
  if (s.rico > 0) {
    const t = nearestOther(g, e.x, e.y, 230, s.hit);
    if (t) {
      s.rico--;
      const a = Math.atan2(t.y - e.y, t.x - e.x), v = Math.hypot(s.vx, s.vy);
      s.x = e.x + Math.cos(a) * (e.r + 2); s.y = e.y + Math.sin(a) * (e.r + 2);
      s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.angle = a;
      s.left = Math.max(s.left, 260);
      g.addFx('rico', e.x, e.y + 4, { angle: a });
      return 'rico';
    }
  }
  if (s.pierce > 0) { s.pierce--; return true; }
  g.burst(s.x, s.y, '#e8d8b0', 3, 50);
  return false;
}

export function updatePlayerShots(g, dt) {
  const half = g.arenaHalf;
  g.pProj.sweep((s) => {
    const arrow = s.kind === 'arrow';
    s.px = s.x; s.py = s.y;
    if (arrow && s.homing > 0) { // tête chercheuse : vire progressivement vers la cible la plus proche
      const t = nearestOther(g, s.x, s.y, 220, s.hit);
      if (t) {
        const want = Math.atan2(t.y - s.y, t.x - s.x);
        const turn = Math.max(-s.homing * dt, Math.min(s.homing * dt, angleDiff(want, s.angle)));
        const v = Math.hypot(s.vx, s.vy);
        s.angle += turn; s.vx = Math.cos(s.angle) * v; s.vy = Math.sin(s.angle) * v;
      }
    }
    const step = Math.hypot(s.vx, s.vy) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.left -= step;
    if (s.left <= 0) return false;
    // murs de l'arène
    if (Math.abs(s.x) > half || Math.abs(s.y) > half) {
      if (!arrow || s.bounces <= 0) return false;
      if (Math.abs(s.x) > half) s.vx = -s.vx;
      if (Math.abs(s.y) > half) s.vy = -s.vy;
      s.x = s.px; s.y = s.py; s.angle = Math.atan2(s.vy, s.vx);
      s.bounces--; s.hit.length = 0; s.left = Math.max(s.left, 200);
      g.addFx('bounce', s.x, s.y + 4, { angle: s.angle + Math.PI });
      return true;
    }
    // obstacles
    const o = g.obstacles.hit(s.x, s.y, s.r * 0.6);
    if (o) {
      if (!arrow || s.bounces <= 0) { g.burst(s.x, s.y, '#bdb6cc', 4, 60); return false; }
      const inAngle = s.angle;
      g.obstacles.reflect(s, o);
      s.bounces--; s.hit.length = 0; s.left = Math.max(s.left, 200);
      g.addFx('bounce', s.x, s.y + 4, { angle: inAngle });
      return true;
    }
    for (const e of g.enemies.items) {
      if (e.dead || s.hit.includes(e.id)) continue;
      if (Math.hypot(e.x - s.x, e.y - s.y) < s.r + e.r) {
        s.hit.push(e.id);
        if (arrow) {
          const r = arrowHit(g, s, e);
          if (!r) return false;
          if (r === 'rico') break; // nouvelle trajectoire : on reprend à l'image suivante
        } else if (s.kind === 'dagger') {
          g.damageEnemy(e, s.damage, { angle: s.angle, knock: 0.5, effects: true, source: 'melee', color: '#ffe066' });
        } else {
          g.damageEnemy(e, s.damage, { angle: s.angle, knock: 0.6, effects: true, source: 'wave' });
        }
      }
    }
    return true;
  });
}

export { angleDiff };
