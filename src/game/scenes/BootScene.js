import { buildSprites, buildFloorTiles, loadOverrides } from '../render/sprites.js';

/** Prépare les ressources graphiques (sprites par code, PNG de remplacement éventuels, dalles du sol). */
export async function boot() {
  const sprites = buildSprites();
  const tiles = buildFloorTiles();
  const overridden = await Promise.race([loadOverrides(sprites), new Promise((r) => setTimeout(() => r(0), 2500))]);
  return { sprites, tiles, overridden };
}
