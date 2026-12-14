// Ennemis. Les valeurs sont multipliées par DifficultyDirector.roundScale().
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
  kamikaze: {
    id: 'kamikaze', name: 'Bombe rampante', behavior: 'bomber', sprite: 'kamikaze',
    hp: 14, speed: 100, radius: 7, contact: 0, xp: 1,
    fuse: { trigger: 46, telegraph: 0.7, radius: 58, damage: 18 },
  },
  chargeur: {
    id: 'chargeur', name: 'Chargeur cornu', behavior: 'charger', sprite: 'chargeur',
    hp: 46, speed: 50, radius: 10, contact: 8, xp: 3,
    dash: { trigger: 230, telegraph: 0.75, len: 270, width: 24, speed: 430, time: 0.6, damage: 16, interval: 3.4 },
  },
  scindeur: {
    id: 'scindeur', name: 'Gelée scindeuse', behavior: 'chase', sprite: 'scindeur',
    hp: 40, speed: 44, radius: 11, contact: 8, xp: 2, split: { type: 'gelee', count: 2 },
  },
  gelee: {
    id: 'gelee', name: 'Gelée', behavior: 'chase', sprite: 'gelee',
    hp: 12, speed: 82, radius: 6, contact: 5, xp: 1,
  },
  chaman: {
    id: 'chaman', name: "Chaman d'os", behavior: 'healer', sprite: 'chaman',
    hp: 34, speed: 48, radius: 8, contact: 0, xp: 3, keep: [170, 240],
    heal: { interval: 3.6, radius: 120, ratio: 0.25 },
  },
  spectre: {
    id: 'spectre', name: 'Spectre', behavior: 'chase', sprite: 'spectre', ghost: true,
    hp: 24, speed: 86, radius: 8, contact: 7, xp: 2,
  },
};

const GARDIEN = {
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

const CHARGE = GARDIEN.attacks.charge;

export const BOSSES = {
  gardien: GARDIEN,
  liche: {
    id: 'liche', name: 'Liche du Rift', behavior: 'boss', sprite: 'liche',
    hp: 1250, speed: 58, radius: 20, contact: 12, xp: 45,
    approachMax: 2.4, approachDist: 230, recover: 1.1, hpPerBoss: 0.6,
    attacks: {
      spiral: { telegraph: 0.6, duration: 2.4, every: 0.1, arms: 3, speed: 150, damage: 9, radius: 5, life: 3.2, spin: 2.2 },
      summon: { telegraph: 0.8, count: 4, type: 'spectre', max: 8 },
      nova: { telegraph: 1.0, count: 9, r1: 90, r2: 170, radius: 30, damage: 18 },
    },
  },
  colosse: {
    id: 'colosse', name: 'Colosse de pierre', behavior: 'boss', sprite: 'colosse',
    hp: 1700, speed: 52, radius: 26, contact: 16, xp: 50,
    approachMax: 2.2, approachDist: 160, recover: 1.4, hpPerBoss: 0.6,
    attacks: {
      quake: { telegraph: 0.9, lines: 3, count: 7, step: 44, radius: 24, damage: 22, spread: 28 * DEG },
      volley: { telegraph: 0.7, count: 9, spread: 70 * DEG, speed: 230, damage: 10, radius: 6, life: 2.4 },
      charge: CHARGE,
    },
  },
};
export const BOSS_ORDER = ['gardien', 'liche', 'colosse'];
export const BOSS = GARDIEN;
