import { BALANCE as B } from '../config/balance.js';

const D = B.director;

/** 0: 0-2 min, 1: 2-5, 2: 5-8, 3: 8-12, 4: 12 et plus. */
export function phaseAt(t) {
  return t < 120 ? 0 : t < 300 ? 1 : t < 480 ? 2 : t < 720 ? 3 : 4;
}

/** Multiplicateurs appliqués aux ennemis ; croissants et continus. */
export function enemyScale(t) {
  const m = t / 60;
  const late = Math.max(0, m - 12);
  return {
    hp: 1 + 0.04 * m + 0.08 * late,
    dmg: 1 + 0.02 * m + 0.04 * late,
    speed: Math.min(1.4, 1 + 0.006 * m + 0.02 * late),
  };
}

export function spawnInterval(t) {
  return Math.max(D.minInterval, D.baseInterval - D.intervalDecayPerMin * (t / 60));
}

export function groupSize(t) {
  return 1 + Math.floor(t / 60 / D.groupEveryMin);
}

export function enemyWeights(t) {
  switch (phaseAt(t)) {
    case 0: return { charognard: 100, brute: t > 75 ? 8 : 0 };
    case 1: return { charognard: 50, traqueur: 25, arbaletrier: 20, brute: 8 };
    case 2: return { charognard: 30, traqueur: 22, arbaletrier: 20, brute: 12, sorcier: 16 };
    default: return { charognard: 24, traqueur: 20, arbaletrier: 18, brute: 14, sorcier: 24 };
  }
}

export function pickEnemyType(t, rng) {
  const w = enemyWeights(t);
  let total = 0;
  for (const k in w) total += w[k];
  let r = rng() * total;
  for (const k in w) {
    r -= w[k];
    if (r < 0 && w[k] > 0) return k;
  }
  return 'charognard';
}

export function eliteChance(t) {
  const p = phaseAt(t);
  return p < 2 ? 0 : p === 2 ? 0.06 : p === 3 ? 0.1 : 0.14;
}

export function enemyCap(reduced) {
  return reduced ? B.caps.enemiesReduced : B.caps.enemies;
}

export function bossTime(index) {
  return D.firstBossAt + index * D.bossInterval;
}
