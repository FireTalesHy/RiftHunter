// Améliorations permanentes (achetées avec les pièces). Volontairement modestes.
export const UPGRADES = [
  { id: 'vigueur', name: 'Vigueur', icon: '❤️', max: 8, desc: '+6 PV max par rang', cost: (r) => Math.round(40 * 1.5 ** r), stats: (r) => ({ hpAdd: 6 * r }) },
  { id: 'puissance', name: 'Puissance', icon: '🗡️', max: 10, desc: "+3 % dégâts par rang", cost: (r) => Math.round(50 * 1.5 ** r), stats: (r) => ({ dmgAdd: 0.03 * r }) },
  { id: 'agilite', name: 'Agilité', icon: '👣', max: 6, desc: '+2 % vitesse par rang', cost: (r) => Math.round(60 * 1.55 ** r), stats: (r) => ({ speedAdd: 0.02 * r }) },
  { id: 'erudition', name: 'Érudition', icon: '📖', max: 6, desc: "+6 % expérience par rang", cost: (r) => Math.round(60 * 1.55 ** r), stats: (r) => ({ xpAdd: 0.06 * r }) },
  { id: 'fortune', name: 'Fortune', icon: '🪙', max: 6, desc: '+10 % pièces par rang', cost: (r) => Math.round(70 * 1.6 ** r), stats: (r) => ({ coinAdd: 0.1 * r }) },
];
export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
