// Cartes d'amélioration : données pures. `stats(rang)` renvoie les bonus cumulés à ce rang.
export const RARITIES = {
  commune: { label: 'Commune', color: '#9aa3b5', order: 0 },
  rare: { label: 'Rare', color: '#4aa3ff', order: 1 },
  epique: { label: 'Épique', color: '#b45cff', order: 2 },
  legendaire: { label: 'Légendaire', color: '#ffc94a', order: 3 },
};

const pct = (v) => `${Math.round(v * 100)} %`;
const ORB_COUNT = [0, 1, 2, 2, 3];

export const CARDS = [
  {
    id: 'lame_affutee', name: 'Pointes affûtées', family: 'Offensive', rarity: 'commune', icon: '🏹',
    baseWeight: 1, maxRank: 5, minLevel: 1, unlock: { type: 'default' },
    stats: (r) => ({ dmgAdd: 0.15 * r }),
    desc: (r) => `+15 % dégâts des flèches (total +${pct(0.15 * r)})`,
  },
  {
    id: 'frappe_vive', name: 'Tir rapide', family: 'Offensive', rarity: 'commune', icon: '⚡',
    baseWeight: 1.4, maxRank: 6, minLevel: 1, unlock: { type: 'default' },
    stats: (r) => ({ atkAdd: 0.15 * r }),
    desc: (r) => `+15 % cadence de tir (total +${pct(0.15 * r)})`,
  },
  {
    id: 'lame_longue', name: 'Arc long', family: 'Offensive', rarity: 'commune', icon: '📏',
    baseWeight: 1, maxRank: 3, minLevel: 1, unlock: { type: 'default' },
    stats: (r) => ({ rangeAdd: 0.2 * r }),
    desc: (r) => `+20 % portée de tir (total +${pct(0.2 * r)})`,
  },
  {
    id: 'tempete_acier', name: 'Multiflèche', family: 'Offensive', rarity: 'epique', icon: '🎯',
    baseWeight: 1, maxRank: 4, minLevel: 2, unlock: { type: 'default' },
    stats: (r) => ({ arrowsAdd: r }),
    desc: (r) => `Chaque tir lance ${1 + r} flèches en éventail`,
  },
  {
    id: 'fleche_perforante', name: 'Flèches perforantes', family: 'Offensive', rarity: 'rare', icon: '📌',
    baseWeight: 1.2, maxRank: 4, minLevel: 1, unlock: { type: 'default' },
    stats: (r) => ({ pierceAdd: r }),
    desc: (r) => `Les flèches transpercent ${r} ennemi${r > 1 ? 's' : ''} de plus`,
  },
  {
    id: 'tous_azimuts', name: 'Tir multidirectionnel', family: 'Offensive', rarity: 'epique', icon: '✴️',
    baseWeight: 1, maxRank: 3, minLevel: 3, unlock: { type: 'default' },
    stats: (r) => ({ dirsExtra: [0, 1, 3, 7][r] }),
    desc: (r) => ['', 'Une flèche part aussi vers l\'arrière', 'Flèches dans 4 directions (avant, arrière, côtés)', 'Flèches dans 8 directions'][r],
  },
  {
    id: 'rafale', name: 'Rafale', family: 'Offensive', rarity: 'rare', icon: '💨',
    baseWeight: 1, maxRank: 3, minLevel: 2, unlock: { type: 'default' },
    stats: (r) => ({ burstChance: 0.2 * r }),
    desc: (r) => `${pct(0.2 * r)} de chance de tirer une seconde salve aussitôt`,
  },
  {
    id: 'onde_tranchante', name: "Trait d'énergie", family: 'Offensive', rarity: 'rare', icon: '🌊',
    baseWeight: 1, maxRank: 3, minLevel: 2, unlock: { type: 'default' },
    stats: (r) => ({ waveEvery: 3, waveDmg: 0.55 + 0.25 * r }),
    desc: (r) => `Chaque 3e tir lance un trait d'énergie perforant (${pct(0.55 + 0.25 * r)} des dégâts)`,
  },
  {
    id: 'frappe_critique', name: 'Tir critique', family: 'Offensive', rarity: 'rare', icon: '💥',
    baseWeight: 1, maxRank: 4, minLevel: 2, unlock: { type: 'default' },
    stats: (r) => ({ critAdd: 0.12 * r }),
    desc: (r) => `${pct(0.12 * r)} de chance de coup critique (x2)`,
  },
  {
    id: 'saignement', name: 'Saignement', family: 'Effet', rarity: 'rare', icon: '🩸',
    baseWeight: 1, maxRank: 3, minLevel: 2, unlock: { type: 'bestTime', value: 90 },
    stats: (r) => ({ bleedDps: 0.35 * r }),
    desc: (r) => `Les flèches infligent ${pct(0.35 * r)} des dégâts par seconde pendant 3 s`,
  },
  {
    id: 'gel_runique', name: 'Gel runique', family: 'Effet', rarity: 'rare', icon: '❄️',
    baseWeight: 1, maxRank: 3, minLevel: 2, unlock: { type: 'default' },
    stats: (r) => ({ slowChance: 0.2 + 0.1 * r, slowAmt: 0.35 + 0.05 * r }),
    desc: (r) => `${pct(0.2 + 0.1 * r)} de chance de ralentir la cible de ${pct(0.35 + 0.05 * r)}`,
  },
  {
    id: 'peau_de_fer', name: 'Peau de fer', family: 'Défensive', rarity: 'commune', icon: '🛡️',
    baseWeight: 1, maxRank: 5, minLevel: 1, unlock: { type: 'default' },
    stats: (r) => ({ reduceAdd: 0.08 * r }),
    desc: (r) => `-8 % dégâts reçus (total -${pct(0.08 * r)})`,
  },
  {
    id: 'coeur_robuste', name: 'Cœur robuste', family: 'Défensive', rarity: 'commune', icon: '❤️',
    baseWeight: 1, maxRank: 5, minLevel: 1, unlock: { type: 'default' }, healOnPick: 15,
    stats: (r) => ({ hpAdd: 20 * r }),
    desc: (r) => `+20 PV max et soin léger (total +${20 * r} PV)`,
  },
  {
    id: 'pas_du_spectre', name: 'Pas du spectre', family: 'Mobilité', rarity: 'commune', icon: '👣',
    baseWeight: 1, maxRank: 4, minLevel: 1, unlock: { type: 'default' },
    stats: (r) => ({ speedAdd: 0.07 * r }),
    desc: (r) => `+7 % vitesse de déplacement (total +${pct(0.07 * r)})`,
  },
  {
    id: 'orbe_gardien', name: 'Orbe gardien', family: 'Magique / contrôle', rarity: 'rare', icon: '🔮',
    baseWeight: 1, maxRank: 4, minLevel: 1, unlock: { type: 'default' },
    stats: (r) => ({ orbCount: ORB_COUNT[r], orbDmg: 10 * (1 + 0.25 * (r - 1)), orbSpeed: 2.2 + 0.3 * r }),
    desc: (r) => `${ORB_COUNT[r]} orbe(s) tournent autour du héros, ${Math.round(10 * (1 + 0.25 * (r - 1)))} dégâts au contact`,
  },
  {
    id: 'echo_spectral', name: 'Écho spectral', family: 'Invocation', rarity: 'epique', icon: '👻',
    baseWeight: 1, maxRank: 3, minLevel: 4, unlock: { type: 'bestTime', value: 150 },
    stats: (r) => ({ echoEvery: 6 - r }),
    desc: (r) => `Un tir sur ${6 - r} est répété par une ombre`,
  },
  {
    id: 'aimant_essence', name: "Aimant à essence", family: 'Utilitaire', rarity: 'commune', icon: '🧲',
    baseWeight: 1, maxRank: 4, minLevel: 1, unlock: { type: 'default' },
    stats: (r) => ({ pickupAdd: 0.35 * r }),
    desc: (r) => `+35 % rayon de ramassage (total +${pct(0.35 * r)})`,
  },
  {
    id: 'souverain_sang', name: 'Souverain du sang', family: 'Légendaire / survie', rarity: 'legendaire', icon: '👑',
    baseWeight: 1, maxRank: 3, minLevel: 4, unlock: { type: 'default' },
    stats: (r) => ({ killHeal: 0.8 + 0.4 * (r - 1), healCap: 5 }),
    desc: (r) => `Chaque élimination rend ${(0.8 + 0.4 * (r - 1)).toFixed(1)} PV (plafond 5 PV/s)`,
  },
  // Cartes de réserve : proposées seulement si le tirage manque de cartes éligibles.
  {
    id: 'reserve_soin', name: 'Souffle de vie', family: 'Réserve', rarity: 'commune', icon: '💚', fallback: true,
    baseWeight: 0, maxRank: 1, minLevel: 1, unlock: { type: 'default' }, instant: { healRatio: 0.3 },
    stats: () => ({}),
    desc: () => 'Soigne 30 % des PV max',
  },
  {
    id: 'reserve_or', name: "Butin d'âmes", family: 'Réserve', rarity: 'commune', icon: '🪙', fallback: true,
    baseWeight: 0, maxRank: 1, minLevel: 1, unlock: { type: 'default' }, instant: { coins: 25 },
    stats: () => ({}),
    desc: () => '+25 pièces',
  },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const COLLECTION = CARDS.filter((c) => !c.fallback);

export function isUnlocked(card, save) {
  const u = card.unlock || { type: 'default' };
  if (u.type === 'bestTime') return (save?.bestTime || 0) >= u.value;
  return true;
}

export function unlockText(card) {
  const u = card.unlock || { type: 'default' };
  if (u.type === 'bestTime') return `Survivre ${Math.round(u.value / 60 * 10) / 10} min pour débloquer`;
  return '';
}
