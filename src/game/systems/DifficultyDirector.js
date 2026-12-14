import { BALANCE as B } from '../config/balance.js';
import { UNLOCKS } from '../data/waves.js';
import { BOSSES, BOSS_ORDER } from '../data/enemies.js';

const R = B.rounds;

/** Multiplicateurs appliqués aux ennemis selon la manche et la vague ; croissants. */
export function roundScale(round, wave, biome = null) {
  const m = biome?.mult || 1;
  return {
    hp: (1 + 0.35 * (round - 1) + 0.05 * (wave - 1)) * m,
    dmg: (1 + 0.18 * (round - 1) + 0.02 * (wave - 1)) * (1 + (m - 1) * 0.6),
    speed: Math.min(1.35, 1 + 0.05 * (round - 1)),
  };
}

/** Nombre exact d'ennemis d'une vague. */
export function waveSize(round, wave) {
  return Math.min(R.maxWave, R.base + R.perWave * (wave - 1) + R.perRound * (round - 1) + (wave === R.waves ? R.finalBonus : 0));
}

/** Poids des types disponibles à cette vague. */
export function waveWeights(round, wave, biome = null) {
  const w = {};
  for (const u of UNLOCKS) if (round > u.round || (round === u.round && wave >= u.wave)) w[u.type] = u.weight;
  if (biome?.extra?.length && (round > 1 || wave >= 2)) for (const t of biome.extra) w[t] = 6; // ennemis propres au biome
  return w;
}

/** Nombre d'élites (les vagues 5 en ont toujours au moins une). */
export function eliteCount(round, wave) {
  return Math.max(0, round - 1) + (wave === R.waves ? 1 : 0);
}

/**
 * Composition exacte d'une vague : effectifs par plus forts restes, ordre mélangé, élites désignées.
 * Renvoie [{ type, elite }].
 */
export function composeWave(round, wave, rng, biome = null) {
  const n = waveSize(round, wave), w = waveWeights(round, wave, biome);
  const types = Object.keys(w), total = types.reduce((a, t) => a + w[t], 0);
  const counts = types.map((t) => ({ t, c: Math.floor((n * w[t]) / total), r: ((n * w[t]) / total) % 1 }));
  let left = n - counts.reduce((a, x) => a + x.c, 0);
  [...counts].sort((a, b) => b.r - a.r).forEach((x) => { if (left > 0) { x.c++; left--; } });
  const list = [];
  for (const x of counts) for (let i = 0; i < x.c; i++) list.push({ type: x.t, elite: false });
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  let elites = eliteCount(round, wave);
  for (const e of list) { if (elites <= 0) break; if (e.type !== 'charognard' && e.type !== 'gelee' && e.type !== 'liane') { e.elite = true; elites--; } }
  return list;
}

export function groupSize(round, wave) { return 2 + Math.floor((round - 1) / 2) + (wave >= 4 ? 1 : 0); }
export function spawnGap(round, wave) { return Math.max(0.8, 2.2 - 0.15 * wave - 0.1 * round); }
export function enemyCap(reduced) { return reduced ? B.caps.enemiesReduced : B.caps.enemies; }
/** Boss de la n-ième manche (0 = première) : rotation Gardien, Liche, Colosse. */
export function bossDef(index, biome = null) {
  const order = biome?.bosses || BOSS_ORDER;
  return BOSSES[order[index % order.length]];
}
