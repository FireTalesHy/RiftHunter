import { createRng } from '../systems/mathutil.js';
import { DECOR_MANIFEST } from './decorManifest.js';

const STATIC_WEIGHTS = {
  rocks: 10, rubble: 8, bones: 8, skull: 5, grass: 16, grass_dead: 10, mush_cyan: 6, mush_violet: 5,
  crystals: 4, sword: 3, banner: 2, gravestone: 5, puddle: 4, chains: 3,
};

/** Décor de l'arène, purement visuel (aucune collision), généré une fois avec une graine fixe. */
export function buildDecor(half) {
  const rng = createRng(4242);
  const pickStatic = () => {
    let total = 0;
    for (const k in STATIC_WEIGHTS) total += STATIC_WEIGHTS[k];
    let r = rng() * total;
    for (const k in STATIC_WEIGHTS) { r -= STATIC_WEIGHTS[k]; if (r < 0) return k; }
    return 'rocks';
  };
  const rand = (m = 24) => (rng() * 2 - 1) * (half - m);
  const statics = [];
  for (let i = 0; i < 230; i++) {
    const x = rand(), y = rand();
    if (Math.hypot(x, y) < 95) continue; // le cercle runique central reste net
    const k = pickStatic();
    if (!DECOR_MANIFEST[k]) continue;
    statics.push({ k, x, y, flip: rng() < 0.5 });
  }
  statics.sort((a, b) => a.y - b.y);

  const anim = [{ fx: 'rune_circle', x: 0, y: 6, ground: true }];
  const e = half - 60;
  for (const [x, y] of [[-e, -e], [e, -e], [-e, e], [e, e], [0, -e], [0, e], [-e, 0], [e, 0]]) anim.push({ fx: 'brazier', x, y, light: ['#ff9a3a', 95] });
  for (let x = -400; x <= 400; x += 200) anim.push({ fx: 'torch', x, y: -half + 14, light: ['#ffae35', 60] });
  for (let x = -300; x <= 300; x += 300) anim.push({ fx: 'torch', x, y: half - 6, light: ['#ffae35', 60] });
  const add = (fx, n, extra = {}) => {
    for (let i = 0; i < n; i++) {
      const x = rand(60), y = rand(60);
      if (Math.hypot(x, y) < 150) { i--; continue; }
      anim.push({ fx, x, y, ...extra });
    }
  };
  add('candle', 14, { light: ['#ffcf6a', 28] });
  add('spirit_flame', 5, { light: ['#5fd8ff', 50] });
  add('shadow_flame', 3, { light: ['#a060ff', 44] });
  add('toxic', 4, { ground: true, light: ['#a8e04a', 46] });
  add('necro', 2, { light: ['#80ff70', 50] });
  add('ice_crystal', 6, { light: ['#7cf0ee', 34] });
  for (const a of anim) a.ph = rng() * 10;

  const flies = Array.from({ length: 70 }, () => ({ x: rand(), y: rand(), ph: rng() * 100, sp: 0.2 + rng() * 0.4, c: rng() < 0.7 ? '#e8ff7a' : '#7cf0ee' }));
  const lights = [];
  for (const a of anim) if (a.light) lights.push({ x: a.x, y: a.y - 6, color: a.light[0], r: a.light[1], ph: a.ph });
  for (const s of statics) {
    const m = DECOR_MANIFEST[s.k];
    if (m.glow) lights.push({ x: s.x, y: s.y - m.h / 2, color: m.glow, r: 26, ph: s.x * 0.1 });
  }
  return { statics, anim, flies, lights };
}
