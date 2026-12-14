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
    if (!SPRITE_DEFS[name]) return res();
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

/** Dalles du sol (32x32 pixels d'art), quelques variantes fissurées / runiques. */
export function buildFloorTiles(count = 6) {
  const rng = createRng(1337);
  const tiles = [];
  for (let t = 0; t < count; t++) {
    const [c, x] = mk(32, 32);
    x.fillStyle = '#15151f'; x.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 70; i++) { // grain de pierre
      x.fillStyle = rng() < 0.5 ? '#191927' : '#11111a';
      x.fillRect(Math.floor(rng() * 32), Math.floor(rng() * 32), 1 + Math.floor(rng() * 3), 1);
    }
    x.fillStyle = '#0b0b12'; // joints
    x.fillRect(0, 0, 32, 1); x.fillRect(0, 0, 1, 32);
    x.fillStyle = '#1d1d2e'; x.fillRect(1, 1, 31, 1); x.fillRect(1, 1, 1, 31);
    if (t >= 2) { // fissures
      let cx = 4 + Math.floor(rng() * 24), cy = 2 + Math.floor(rng() * 6);
      x.fillStyle = '#08080e';
      for (let i = 0; i < 18; i++) {
        x.fillRect(cx, cy, 1, 1);
        cx += Math.floor(rng() * 3) - 1; cy += 1;
        if (cx < 1 || cx > 30 || cy > 30) break;
      }
    }
    if (t >= 4) { // rune froide
      x.fillStyle = '#2b2e5a';
      const px = 10 + Math.floor(rng() * 6), py = 10 + Math.floor(rng() * 6);
      x.fillRect(px, py, 1, 7); x.fillRect(px - 2, py + 3, 5, 1); x.fillRect(px + 1, py + 1, 2, 1);
      x.fillStyle = '#3c4180'; x.fillRect(px, py + 3, 1, 1);
    }
    tiles.push(c);
  }
  return tiles;
}
