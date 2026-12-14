import { angleDiff } from '../systems/mathutil.js';

let teleCounter = 1;
export const nextTeleId = () => teleCounter++;

export function createHazard() {
  return { kind: 'circle', x: 0, y: 0, angle: 0, r: 0, w: 0, t: 0, delay: 0, damage: 0, source: '', fired: false, fade: 0, owner: null, teleId: 0 };
}

/**
 * Zones de danger télégraphiées. kinds : circle (r), cone (r, w = demi-angle), rect (r = longueur, w = largeur), line (visuel seul).
 * Si `damage` > 0 la zone frappe une fois à `delay`. Si `owner` est fourni, elle suit son propriétaire tant qu'il télégraphie.
 */
export function initHazard(h, o) {
  h.kind = o.kind; h.x = o.x; h.y = o.y; h.angle = o.angle || 0; h.r = o.r || 0; h.w = o.w || 0;
  h.t = 0; h.delay = o.delay || 0; h.damage = o.damage || 0; h.source = o.source || '';
  h.fired = false; h.fade = 0; h.owner = o.owner || null; h.teleId = o.owner ? o.owner.teleId : 0;
}

export function playerInHazard(h, p) {
  const dx = p.x - h.x, dy = p.y - h.y;
  if (h.kind === 'circle') return Math.hypot(dx, dy) < h.r + p.r;
  if (h.kind === 'cone') {
    const d = Math.hypot(dx, dy);
    if (d > h.r + p.r) return false;
    if (d < p.r + 4) return true;
    return Math.abs(angleDiff(Math.atan2(dy, dx), h.angle)) <= h.w + Math.asin(Math.min(1, p.r / d));
  }
  if (h.kind === 'rect') {
    const c = Math.cos(h.angle), s = Math.sin(h.angle);
    const lx = dx * c + dy * s, ly = -dx * s + dy * c;
    return lx > -p.r && lx < h.r + p.r && Math.abs(ly) < h.w / 2 + p.r;
  }
  return false;
}

export function updateHazard(h, g, dt) {
  h.t += dt;
  if (h.owner) {
    const o = h.owner;
    if (o.dead || o.state !== 'tele' || o.teleId !== h.teleId) return false;
    h.x = o.x; h.y = o.y;
  }
  if (h.damage > 0) {
    if (!h.fired && h.t >= h.delay) {
      h.fired = true;
      h.fade = 0.2;
      if (playerInHazard(h, g.player)) g.hurtPlayer(h.damage, h.source);
      g.burst(h.x, h.y, '#ffb347', 4, 60);
      if (h.kind === 'circle' && h.r >= 22 && !h.owner) g.addFx('slam', h.x, h.y + 4, { scale: h.r / 50 });
    }
    if (h.fired) {
      h.fade -= dt;
      if (h.fade <= 0) return false;
    }
  }
  return true;
}
