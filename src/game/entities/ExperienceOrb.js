import { BALANCE as B } from '../config/balance.js';

export function createDrop() {
  return { kind: 'xp', x: 0, y: 0, value: 1, vx: 0, vy: 0, magnet: false, age: 0 };
}

/** Fait apparaître une récompense au sol. Au-delà du plafond, l'expérience est fusionnée dans une orbe existante. */
export function spawnDrop(g, kind, x, y, value) {
  const d = g.drops.get();
  if (!d) {
    if (kind === 'xp') {
      const items = g.drops.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'xp') { items[i].value += value; return; }
      }
    }
    return;
  }
  const a = g.rng() * Math.PI * 2;
  d.kind = kind; d.x = x; d.y = y; d.value = value;
  d.vx = Math.cos(a) * 55; d.vy = Math.sin(a) * 55;
  d.magnet = false; d.age = 0;
}

export function updateDrops(g, dt) {
  const p = g.player;
  const pr = g.stats.pickupRadius;
  g.drops.sweep((d) => {
    d.age += dt;
    const dx = p.x - d.x, dy = p.y - d.y;
    const dist = Math.hypot(dx, dy) || 1e-6;
    if (!d.magnet && dist < pr && d.age > 0.15) d.magnet = true;
    if (d.magnet) {
      const sp = B.loot.magnetSpeed * (1 + Math.max(0, 1 - dist / pr));
      d.x += (dx / dist) * sp * dt; d.y += (dy / dist) * sp * dt;
    } else {
      d.x += d.vx * dt; d.y += d.vy * dt;
      const k = Math.exp(-6 * dt); d.vx *= k; d.vy *= k;
    }
    if (dist < p.r + 6) {
      if (d.kind === 'xp') g.addXp(d.value);
      else if (d.kind === 'coin') { g.addCoin(d.value); g.addFx('collect', d.x, d.y + 4); }
      else if (d.kind === 'heart') { g.heal(d.value, true); g.addFx('heal', g.player.x, g.player.y + 12, { essential: true }); }
      g.emit(d.kind === 'xp' ? 'gem' : d.kind === 'coin' ? 'coin' : 'heal', {});
      return false;
    }
    return true;
  });
}
