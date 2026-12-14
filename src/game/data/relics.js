// Reliques : objets passifs à équiper (2 emplacements). Niveau 1 à 5 (les doublons montent le niveau).
const pct = (v) => `${Math.round(v * 100)} %`;
const k = (l) => 1 + 0.25 * (l - 1);
export const RELIC_MAX = 5;

export const RELICS = [
  // 3★
  { id: 'anneau_force', name: 'Anneau de force', stars: 3, icon: '💍', stats: (l) => ({ dmgAdd: 0.08 * k(l) }), desc: (l) => `+${pct(0.08 * k(l))} de dégâts` },
  { id: 'amulette_vie', name: 'Amulette de vie', stars: 3, icon: '📿', stats: (l) => ({ hpAdd: Math.round(20 * k(l)) }), desc: (l) => `+${Math.round(20 * k(l))} PV max` },
  { id: 'bottes_vent', name: 'Bottes du vent', stars: 3, icon: '🥾', stats: (l) => ({ speedAdd: 0.08 * k(l) }), desc: (l) => `+${pct(0.08 * k(l))} de vitesse` },
  { id: 'lentille', name: 'Lentille du chasseur', stars: 3, icon: '🔍', stats: (l) => ({ rangeAdd: 0.1 * k(l) }), desc: (l) => `+${pct(0.1 * k(l))} de portée` },
  { id: 'sablier', name: 'Sablier fêlé', stars: 3, icon: '⏳', stats: (l) => ({ atkAdd: 0.08 * k(l) }), desc: (l) => `+${pct(0.08 * k(l))} de cadence` },
  // 4★
  { id: 'oeil_faucon', name: 'Œil du faucon', stars: 4, icon: '🦅', stats: (l) => ({ critAdd: 0.12 * k(l) }), desc: (l) => `+${pct(0.12 * k(l))} de coups critiques` },
  { id: 'coeur_braise', name: 'Cœur de braise', stars: 4, icon: '🔥', stats: (l) => ({ burnDps: 0.2 * k(l) }), desc: (l) => `Tes coups brûlent (${pct(0.2 * k(l))} des dégâts par seconde)` },
  { id: 'pierre_tonnerre', name: 'Pierre-tonnerre', stars: 4, icon: '⚡', stats: (l) => ({ chain: l >= 3 ? 2 : 1, chainDmg: 0.4 * k(l) }), desc: (l) => `Tes coups lancent un arc électrique (${l >= 3 ? 2 : 1} saut${l >= 3 ? 's' : ''})` },
  { id: 'calice', name: 'Calice sanglant', stars: 4, icon: '🍷', stats: (l) => ({ killHeal: 1 * k(l), healCap: 5 }), desc: (l) => `Chaque élimination rend ${(1 * k(l)).toFixed(1).replace('.', ',')} PV` },
  { id: 'talisman_or', name: 'Talisman doré', stars: 4, icon: '🪬', stats: (l) => ({ crystalAdd: 0.25 * k(l), coinAdd: 0.25 * k(l) }), desc: (l) => `+${pct(0.25 * k(l))} de cristaux et de pièces` },
  // 5★
  { id: 'couronne_gardien', name: 'Couronne du Gardien', stars: 5, icon: '👑', stats: (l) => ({ arrowsAdd: 1, dmgAdd: 0.1 * k(l) }), desc: (l) => `+1 projectile ou cible par attaque, +${pct(0.1 * k(l))} de dégâts` },
  { id: 'plume_phenix', name: 'Plume de phénix', stars: 5, icon: '🪶', stats: (l) => ({ revive: 1, hpAdd: Math.round(15 * k(l)) }), desc: (l) => `Ressuscite une fois par partie (50 % PV), +${Math.round(15 * k(l))} PV` },
  { id: 'oeil_neant', name: 'Œil du néant', stars: 5, icon: '👁️', stats: (l) => ({ dmgAdd: 0.25 * k(l), critAdd: 0.1 }), desc: (l) => `+${pct(0.25 * k(l))} de dégâts et +10 % de critiques` },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
