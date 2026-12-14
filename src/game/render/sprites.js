import { PALETTE, SPRITE_DEFS, expandRows } from './spriteDefs.js';
import { createRng } from '../systems/mathutil.js';

export const ART_UNIT = 2; // unités monde par pixel d'art (par défaut)

function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return [c, x];
}

function tinted(src, color) {
  const [c, x] = mk(src.width, src.height);
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

/** Silhouette ambrée de 1 pixel autour du sprite (élites). */
function outlined(src, color) {
  const [c, x] = mk(src.width + 2, src.height + 2);
  const t = tinted(src, color);
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) x.drawImage(t, dx, dy);
  x.drawImage(src, 1, 1);
  return c;
}

export function makeSprite(canvas, unit = ART_UNIT) {
  return {
    canvas, w: canvas.width, h: canvas.height, unit,
    white: tinted(canvas, '#ffffff'),
    ice: tinted(canvas, '#7fd0ff'),
    elite: outlined(canvas, '#ffb347'),
  };
}

export function buildSprites() {
  const out = {};
  for (const [name, def] of Object.entries(SPRITE_DEFS)) {
    const rows = expandRows(def);
    const [c, x] = mk(rows[0].length, rows.length);
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const col = PALETTE[row[i]];
        if (!col) continue;
        x.fillStyle = col;
        x.fillRect(i, j, 1, 1);
      }
    });
    out[name] = makeSprite(c);
  }
  return out;
}

/** Remplace des sprites par des PNG listés dans assets/sprites/manifest.json ({ "player": "player.png" } ou { "player": { "file": "p.png", "unit": 1 } }). */
export async function loadOverrides(sprites, base = './assets/sprites/') {
  let manifest;
  try {
    const r = await fetch(`${base}manifest.json`, { cache: 'no-cache' });
    if (!r.ok) return 0;
    manifest = await r.json();
  } catch { return 0; }
  let n = 0;
  await Promise.all(Object.entries(manifest).map(([name, v]) => new Promise((res) => {
    const file = typeof v === 'string' ? v : v.file;
    const unit = typeof v === 'object' && v.unit ? v.unit : ART_UNIT;
    const img = new Image();
    const nf = typeof v === 'object' && v.frames > 1 ? v.frames : 1;
    img.onload = () => {
      const fw = Math.floor(img.naturalWidth / nf), fh = img.naturalHeight;
      const frames = [];
      for (let i = 0; i < nf; i++) { // bande horizontale d'images d'animation
        const [c, x] = mk(fw, fh);
        x.drawImage(img, i * fw, 0, fw, fh, 0, 0, fw, fh);
        frames.push(makeSprite(c, unit));
      }
      sprites[name] = frames[0];
      if (nf > 1) { frames[0].frames = frames; frames[0].fps = v.fps || 8; }
      n++; res();
    };
    img.onerror = () => res();
    img.src = base + file;
  })));
  return n;
}

/** Dalles du sol HD (64×64 pixels = 64 unités monde) aux couleurs du biome : pavés biseautés, fissures, veines lumineuses. */
export function buildFloorTiles(pal = {}, count = 10) {
  const P = { base: '#15151f', a: '#1b1b2a', b: '#10101a', joint: '#0a0a12', hi: '#22223a', crack: '#07070d', vein: '#2b2e5a', glow: '#6a4ad0', ...pal };
  const rng = createRng(1337);
  const tiles = [];
  for (let t = 0; t < count; t++) {
    const [c, x] = mk(64, 64);
    x.fillStyle = P.base; x.fillRect(0, 0, 64, 64);
    // quatre pavés de 32 px légèrement décalés
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const ox = i * 32, oy = j * 32;
      x.fillStyle = rng() < 0.3 ? P.a : P.base; x.fillRect(ox + 1, oy + 1, 30, 30);
      for (let k = 0; k < 40; k++) { // grain
        x.fillStyle = rng() < 0.5 ? P.a : P.b;
        x.fillRect(ox + 2 + Math.floor(rng() * 28), oy + 2 + Math.floor(rng() * 28), 1 + Math.floor(rng() * 2), 1);
      }
      x.fillStyle = P.hi; x.fillRect(ox + 1, oy + 1, 30, 1); x.fillRect(ox + 1, oy + 1, 1, 30); // biseau éclairé
      x.fillStyle = P.b; x.fillRect(ox + 1, oy + 30, 30, 1); x.fillRect(ox + 30, oy + 1, 1, 30);
      x.fillStyle = P.joint; x.fillRect(ox, oy, 32, 1); x.fillRect(ox, oy, 1, 32);
    }
    if (t === 4 || t === 7) { // fissure (lumineuse selon le biome)
      let cx = 6 + Math.floor(rng() * 52), cy = 2 + Math.floor(rng() * 10);
      for (let i = 0; i < 34; i++) {
        x.fillStyle = P.crack; x.fillRect(cx, cy, 1, 1);
        if (i % 3 === 0) { x.globalAlpha = 0.18; x.fillStyle = P.glow; x.fillRect(cx - 1, cy, 3, 1); x.globalAlpha = 1; }
        cx += Math.floor(rng() * 3) - 1; cy += 1;
        if (cx < 1 || cx > 62 || cy > 62) break;
      }
    }
    if (t === 9) { // rune gravée
      const px = 20 + Math.floor(rng() * 20), py = 20 + Math.floor(rng() * 20);
      x.globalAlpha = 0.8; x.fillStyle = P.vein;
      x.fillRect(px, py, 9, 1); x.fillRect(px + 4, py - 4, 1, 9); x.fillRect(px + 1, py - 3, 1, 1); x.fillRect(px + 7, py + 3, 1, 1);
      x.globalAlpha = 0.25; x.fillStyle = P.glow; x.fillRect(px - 1, py - 5, 11, 11);
      x.globalAlpha = 1;
    }
    tiles.push(c);
  }
  return tiles;
}
