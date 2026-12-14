// Tous les réglages d'équilibrage du prototype. Valeurs de départ, pas un équilibrage final.
export const BALANCE = {
  fixedStep: 1 / 60,
  view: { minSide: 420 }, // unités monde visibles sur le petit côté de l'écran
  arena: { size: 1800 }, // carré centré sur (0,0)

  player: {
    hp: 100,
    damage: 18,
    attackInterval: 0.75,
    range: 62, // portée de mêlée (px)
    speed: 220,
    radius: 9,
    idleDelay: 0.2, // immobilité requise avant la première frappe (150-250 ms)
    moveThreshold: 0.08, // seuil d'entrée de déplacement
    windup: 0.08,
    swingDuration: 0.22,
    invuln: 0.7,
    pickupRadius: 46,
    knockback: 130,
    baseArcHalfDeg: 32,
    critMult: 2,
    skill: { cooldown: 6, damageMult: 1.6, speed: 380, range: 260, radius: 13 }, // Onde tranchante (active)
  },

  xp: { base: 6, perLevel: 5, quad: 0.35 },

  loot: {
    coinChance: 0.12,
    heartChance: 0.025,
    heartHeal: 14,
    eliteCoins: 3,
    magnetSpeed: 340,
  },

  cards: {
    choices: 3,
    favoriteShare: 0.6, // part des tirages pris dans les favorites éligibles
    favoritesMax: 5,
    rarityWeights: { commune: 50, rare: 28, epique: 14, legendaire: 6 },
    defaultFavorites: ['lame_affutee', 'orbe_gardien', 'souverain_sang', 'tempete_acier'],
    fallbackHealRatio: 0.3,
    fallbackCoins: 25,
  },

  director: {
    baseInterval: 1.5,
    intervalDecayPerMin: 0.1,
    minInterval: 0.45,
    groupEveryMin: 6,
    firstBossAt: 270, // 4 min 30
    bossInterval: 270,
  },

  boss: { healRatio: 0.35, coins: 20, minRarity: 'rare' },

  caps: {
    enemies: 70,
    enemiesReduced: 40,
    enemyProjectiles: 120,
    playerProjectiles: 40,
    particles: 260,
    particlesReduced: 50,
    texts: 40,
    drops: 240,
    hazards: 60,
    slashes: 12,
  },

  rewards: { coinsPerMinute: 4, coinsPerBoss: 25 },
  score: { perSecond: 10, perKill: 5, perBoss: 500, perLevel: 100 },
};

export function xpForLevel(level) {
  const { base, perLevel, quad } = BALANCE.xp;
  const n = level - 1;
  return Math.round(base + perLevel * n + quad * n * n);
}
