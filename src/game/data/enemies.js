// Ennemis du prototype. Les valeurs sont multipliées par DifficultyDirector.enemyScale().
const DEG = Math.PI / 180;

export const ENEMIES = {
  charognard: {
    id: 'charognard', name: 'Charognard', behavior: 'chase', sprite: 'charognard',
    hp: 30, speed: 62, radius: 9, contact: 8, xp: 1,
  },
  traqueur: {
    id: 'traqueur', name: 'Traqueur', behavior: 'chase', sprite: 'traqueur',
    hp: 16, speed: 135, radius: 7, contact: 6, xp: 1,
  },
  arbaletrier: {
    id: 'arbaletrier', name: 'Arbalétrier', behavior: 'ranged', sprite: 'arbaletrier',
    hp: 24, speed: 56, radius: 8, contact: 0, xp: 2,
    keep: [150, 210], range: 300,
    shoot: { interval: 2.6, telegraph: 0.6, speed: 270, damage: 10, radius: 5, life: 2.2 },
  },
  brute: {
    id: 'brute', name: 'Brute', behavior: 'brute', sprite: 'brute',
    hp: 110, speed: 38, radius: 14, contact: 10, xp: 4,
    slam: { interval: 2.8, telegraph: 0.8, trigger: 70, reach: 34, radius: 50, half: 60 * DEG, damage: 20 },
  },
  sorcier: {
    id: 'sorcier', name: 'Sorcier fendu', behavior: 'caster', sprite: 'sorcier',
    hp: 42, speed: 46, radius: 9, contact: 0, xp: 3,
    keep: [160, 220], range: 320,
    cast: { interval: 3.4, telegraph: 0.7, count: 5, spread: 60 * DEG, speed: 170, damage: 7, radius: 5, life: 2.6 },
  },
};

export const BOSS = {
  id: 'gardien', name: 'Gardien du Rift', behavior: 'boss', sprite: 'gardien',
  hp: 1400, speed: 68, radius: 24, contact: 14, xp: 40,
  approachMax: 2.2, approachDist: 170, recover: 1.3, hpPerBoss: 0.6,
  attacks: {
    charge: { telegraph: 0.9, len: 380, width: 46, dashSpeed: 560, dashTime: 0.55, damage: 28 },
    sweep: { telegraph: 1.0, radius: 120, half: 90 * DEG, damage: 24 },
    rain: { telegraph: 1.1, count: 7, radius: 36, spread: 190, damage: 16 },
  },
};

export const ENEMY_IDS = Object.keys(ENEMIES);
