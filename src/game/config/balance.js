// Tous les réglages d'équilibrage du prototype. Valeurs de départ, pas un équilibrage final.
export const BALANCE = {
  fixedStep: 1 / 60,
  view: { minSide: 300 }, // unités monde visibles sur le petit côté de l'écran
  arena: { size: 1000 }, // carré centré sur (0,0)

  player: {
    hp: 130,
    damage: 18,
    attackInterval: 0.6,
    range: 230, // portée de tir de l'arc (px)
    speed: 220,
    radius: 9,
    idleDelay: 0.2, // immobilité requise avant la première frappe (150-250 ms)
    moveThreshold: 0.08, // seuil d'entrée de déplacement
    windup: 0.1, // temps de bandage de l'arc avant le tir
    swingDuration: 0.22,
    invuln: 0.9,
    pickupRadius: 46,
    knockback: 130,
    arrow: { speed: 560, radius: 5, pierce: 0, spreadDeg: 11, extraDirMult: 0.7 }, // pierce = ennemis traversés en plus du premier
    critMult: 2,
    skill: { cooldown: 6, damageMult: 1.6, speed: 380, range: 260, radius: 13 }, // Onde tranchante (active)
  },

  xp: { base: 4, perLevel: 2.5, quad: 0.22 },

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
    rarityWeights: { commune: 50, rare: 28, epique: 14, maudite: 5, legendaire: 6, mythique: 2 },
    defaultFavorites: ['lame_affutee', 'orbe_gardien', 'souverain_sang', 'tempete_acier'],
    fallbackHealRatio: 0.3,
    fallbackCoins: 25,
  },

  // Manches : 5 vagues au nombre d'ennemis fixe, puis un boss. Les obstacles changent de place entre les vagues.
  rounds: {
    waves: 5,
    firstBreak: 2.5, // avant la toute première vague
    breakTime: 4, // pause entre deux vagues (les obstacles se déplacent)
    moveTime: 2.6, // durée du déplacement des obstacles
    portalDelay: 0.9, // le portail s'ouvre, l'ennemi sort après ce délai
    bossDelay: 1.6,
    base: 7, perWave: 3, perRound: 5, finalBonus: 3, maxWave: 60, // taille d'une vague
  },

  boss: { healRatio: 0.35, coins: 20, minRarity: 'rare' },

  caps: {
    enemies: 70,
    enemiesReduced: 40,
    enemyProjectiles: 120,
    playerProjectiles: 200,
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
