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
  loup_givre: {
    id: 'loup_givre', name: 'Loup de givre', behavior: 'chase', sprite: 'loup_givre',
    hp: 26, speed: 128, radius: 8, contact: 7, xp: 2, chill: 1.4,
  },
  elementaire_glace: {
    id: 'elementaire_glace', name: 'Élémentaire de glace', behavior: 'ranged', sprite: 'elementaire_glace',
    hp: 38, speed: 44, radius: 9, contact: 0, xp: 3, keep: [170, 230], range: 310,
    shoot: { interval: 2.4, telegraph: 0.6, speed: 230, damage: 9, radius: 6, life: 2.4 },
  },
  diablotin: {
    id: 'diablotin', name: 'Diablotin de lave', behavior: 'chase', sprite: 'diablotin',
    hp: 24, speed: 96, radius: 7, contact: 6, xp: 2, trail: { every: 1.6, radius: 22, delay: 0.8, damage: 9 },
  },
  golem_magma: {
    id: 'golem_magma', name: 'Golem de magma', behavior: 'brute', sprite: 'golem_magma',
    hp: 120, speed: 36, radius: 14, contact: 11, xp: 5,
    slam: { interval: 3, telegraph: 0.8, trigger: 70, reach: 34, radius: 52, half: 60 * DEG, damage: 20 },
    deathBlast: { name: 'éruption', radius: 62, delay: 0.75, damage: 22 },
  },
  spore: {
    id: 'spore', name: 'Spore gonflée', behavior: 'chase', sprite: 'spore',
    hp: 30, speed: 42, radius: 10, contact: 5, xp: 2, deathBlast: { name: 'nuage toxique', radius: 56, delay: 0.85, damage: 12 },
  },
  liane: {
    id: 'liane', name: 'Liane carnivore', behavior: 'ranged', sprite: 'liane',
    hp: 60, speed: 0, radius: 10, contact: 0, xp: 3, keep: [0, 1e9], range: 330,
    shoot: { interval: 2, telegraph: 0.5, speed: 250, damage: 9, radius: 5, life: 2 },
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
BOSSES.reine_givre = {
  id: 'reine_givre', name: 'Reine de givre', behavior: 'boss', sprite: 'reine_givre',
  hp: 1500, speed: 60, radius: 22, contact: 13, xp: 50,
  approachMax: 2.3, approachDist: 210, recover: 1.1, hpPerBoss: 0.6,
  attacks: {
    nova: { telegraph: 0.95, count: 10, r1: 95, r2: 180, radius: 30, damage: 20 },
    spiral: { telegraph: 0.6, duration: 2.6, every: 0.09, arms: 4, speed: 160, damage: 9, radius: 6, life: 3.2, spin: 1.8 },
    rain: { telegraph: 1.0, count: 8, radius: 34, spread: 200, damage: 17 },
  },
};
BOSSES.seigneur_forge = {
  id: 'seigneur_forge', name: 'Seigneur de la forge', behavior: 'boss', sprite: 'seigneur_forge',
  hp: 1900, speed: 56, radius: 26, contact: 17, xp: 55,
  approachMax: 2.2, approachDist: 170, recover: 1.3, hpPerBoss: 0.6,
  attacks: {
    charge: CHARGE,
    quake: { telegraph: 0.85, lines: 3, count: 8, step: 42, radius: 26, damage: 24, spread: 24 * DEG },
    volley: { telegraph: 0.65, count: 11, spread: 80 * DEG, speed: 240, damage: 11, radius: 6, life: 2.4 },
  },
};
BOSSES.mere_racine = {
  id: 'mere_racine', name: 'Mère-racine', behavior: 'boss', sprite: 'mere_racine',
  hp: 2100, speed: 40, radius: 26, contact: 15, xp: 60,
  approachMax: 2.6, approachDist: 230, recover: 1.2, hpPerBoss: 0.6,
  attacks: {
    summon: { telegraph: 0.9, count: 3, type: 'liane', max: 6 },
    quake: { telegraph: 0.9, lines: 5, count: 6, step: 44, radius: 24, damage: 20, spread: 30 * DEG },
    nova: { telegraph: 1.0, count: 8, r1: 100, r2: 190, radius: 32, damage: 18 },
  },
};
export const BOSS_ORDER = ['gardien', 'liche', 'colosse'];
export const BOSS = GARDIEN;
