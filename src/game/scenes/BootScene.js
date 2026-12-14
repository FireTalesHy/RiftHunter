import { buildSprites, buildFloorTiles, loadOverrides } from '../render/sprites.js';
import { FX_MANIFEST } from '../render/fxManifest.js';

/** Charge les bandes d'effets pixelfx (assets/fx). Un effet manquant est simplement ignoré. */
function loadFx(base = './assets/fx/') {
  const out = {};
  return Promise.all(Object.entries(FX_MANIFEST).map(([name, m]) => new Promise((res) => {
    const img = new Image();
    img.onload = () => { out[name] = img; res(); };
    img.onerror = () => res();
    img.src = base + m.file;
  }))).then(() => out);
}

/** Prépare les ressources graphiques (sprites par code, PNG de remplacement éventuels, dalles du sol). */
export async function boot() {
  const sprites = buildSprites();
  const tiles = buildFloorTiles();
  const fx = await Promise.race([loadFx(), new Promise((r) => setTimeout(() => r({}), 4000))]);
  const decor = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = './assets/decor/decor.png'; });
  const overridden = await Promise.race([loadOverrides(sprites), new Promise((r) => setTimeout(() => r(0), 2500))]);
  return { sprites, tiles, fx, decor, overridden };
}
