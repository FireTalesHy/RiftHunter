// Héros jouables. base : statistiques de départ ; passive.stats : bonus ajoutés comme une carte.
// weapon : bow (arc), staff (projectiles magiques), blade (lame en arc), hammer (zone), spear (ligne), scythe (large arc).
export const HEROES = [
  {
    id: 'veilleur', name: 'Le Veilleur', title: 'Archer du Rift', stars: 3, element: 'Rift', color: '#5fd8ff', weapon: 'bow', sprite: 'player',
    base: { hp: 130, damage: 18, interval: 0.6, range: 230, speed: 220 }, starter: true,
    passive: { text: 'Tireur polyvalent : profite de toutes les cartes de flèches.', stats: {} },
  },
  {
    id: 'kaelis', name: 'Kaëlis', title: "Lame de l'aube", stars: 4, element: 'Lumière', color: '#ffe066', weapon: 'blade', sprite: 'kaelis',
    base: { hp: 175, damage: 26, interval: 0.5, range: 74, speed: 235 },
    passive: { text: 'Chaque élimination rend 2 PV (5 PV/s max).', stats: { killHeal: 2, healCap: 5 } },
  },
  {
    id: 'nyra', name: 'Nyra', title: 'Mage du Rift', stars: 4, element: 'Arcane', color: '#c684ff', weapon: 'staff', sprite: 'nyra',
    base: { hp: 115, damage: 17, interval: 0.55, range: 260, speed: 212 },
    passive: { text: 'Ses projectiles traquent les ennemis.', stats: { homing: 2.6 } },
  },
  {
    id: 'brann', name: 'Brann', title: 'Garde-Fer', stars: 4, element: 'Terre', color: '#ffb347', weapon: 'hammer', sprite: 'brann',
    base: { hp: 230, damage: 32, interval: 0.95, range: 84, speed: 200 },
    passive: { text: 'Peau de pierre : −15 % de dégâts reçus.', stats: { reduceAdd: 0.15 } },
  },
  {
    id: 'seraphine', name: 'Séraphine', title: 'Lance céleste', stars: 5, element: 'Sacré', color: '#fff3a6', weapon: 'spear', sprite: 'seraphine',
    base: { hp: 165, damage: 31, interval: 0.55, range: 125, speed: 232 },
    passive: { text: '+20 % de chances de coup critique.', stats: { critAdd: 0.2 } },
  },
  {
    id: 'vex', name: 'Vex', title: 'Faucheuse du néant', stars: 5, element: 'Ombre', color: '#ff5ad1', weapon: 'scythe', sprite: 'vex',
    base: { hp: 155, damage: 34, interval: 0.75, range: 98, speed: 226 },
    passive: { text: 'Vol de vie : chaque ennemi fauché rend 1 PV.', stats: { lifesteal: 1 } },
  },
];
export const HERO_BY_ID = Object.fromEntries(HEROES.map((h) => [h.id, h]));
export const WEAPON_LABEL = { bow: 'Arc', staff: 'Bâton', blade: 'Lame', hammer: 'Marteau', spear: 'Lance', scythe: 'Faux' };
export const RANGED = new Set(['bow', 'staff']);
export const AWAKEN_MAX = 6;
/** Bonus d'Éveil (doublons) : +8 % dégâts et +8 % PV par niveau. */
export const awakenStats = (lvl) => ({ dmgAdd: 0.08 * lvl, hpPct: 0.08 * lvl });
