// Méta-progression : bannières d'invocation, missions quotidiennes, succès, connexion.
export const CURRENCY = { crystal: '💎', coin: '🪙' };

export const GACHA = {
  cost: 100, // cristaux par tirage (×10 = 1000)
  startCrystals: 1600,
  rates: { 5: 0.015, 4: 0.12 }, // le reste en 3★
  softPity: 55, softStep: 0.06, hardPity: 70, // 5★ garanti au 70e tirage
  pity4: 10, // 4★ ou mieux tous les 10 tirages
  heroShare: 0.5, // part des héros parmi les 4★ et 5★ (le reste : reliques)
  featuredShare: 0.5, // sur la bannière vedette, part du héros vedette parmi les 5★ (garanti au suivant sinon)
  dupeCrystals: { 3: 15, 4: 60, 5: 250 }, // doublon au-delà du maximum
};

/** Bannières. La vedette change chaque semaine (héros 5★) et chaque jour (4★ mis en avant). */
export const BANNERS = {
  event: { id: 'event', name: 'Appel du Rift', kind: 'Vedette', desc: '50 % de chances que le 5★ soit le héros vedette, garanti au suivant sinon.' },
  standard: { id: 'standard', name: 'Échos éternels', kind: 'Permanente', desc: 'Tous les héros et toutes les reliques.' },
};
export const FEATURED_5 = ['seraphine', 'vex'];
export const FEATURED_4 = ['kaelis', 'nyra', 'brann'];

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const weekIndex = (d = new Date()) => Math.floor(d.getTime() / (7 * 86400000));
export const featuredHero = (d = new Date()) => FEATURED_5[weekIndex(d) % FEATURED_5.length];
export const featuredFour = (d = new Date()) => FEATURED_4[Math.floor(d.getTime() / 86400000) % FEATURED_4.length];

/** Missions quotidiennes : 3 tirées chaque jour. stat = compteur suivi. */
export const DAILY_POOL = [
  { id: 'd_kills', stat: 'kills', goal: 150, text: 'Élimine 150 ennemis', reward: 60 },
  { id: 'd_waves', stat: 'waves', goal: 8, text: 'Termine 8 vagues', reward: 60 },
  { id: 'd_boss', stat: 'bosses', goal: 1, text: 'Vaincs un boss', reward: 80 },
  { id: 'd_runs', stat: 'runs', goal: 3, text: 'Joue 3 parties', reward: 50 },
  { id: 'd_pull', stat: 'pulls', goal: 1, text: 'Fais une invocation', reward: 40 },
  { id: 'd_elite', stat: 'elites', goal: 5, text: 'Élimine 5 élites', reward: 60 },
  { id: 'd_coins', stat: 'coins', goal: 80, text: 'Ramasse 80 pièces', reward: 50 },
  { id: 'd_level', stat: 'levels', goal: 15, text: 'Monte 15 niveaux', reward: 50 },
];

/** Succès : compteurs à vie (save.stats). */
export const ACHIEVEMENTS = [
  { id: 'a_k100', stat: 'kills', goal: 100, text: 'Premier sang : 100 éliminations', reward: 50 },
  { id: 'a_k1000', stat: 'kills', goal: 1000, text: 'Chasseur : 1 000 éliminations', reward: 150 },
  { id: 'a_k5000', stat: 'kills', goal: 5000, text: 'Fléau du Rift : 5 000 éliminations', reward: 400 },
  { id: 'a_b1', stat: 'bosses', goal: 1, text: 'Tueur de géant : un boss vaincu', reward: 100 },
  { id: 'a_b10', stat: 'bosses', goal: 10, text: 'Régicide : 10 boss vaincus', reward: 250 },
  { id: 'a_b50', stat: 'bosses', goal: 50, text: 'Légende : 50 boss vaincus', reward: 600 },
  { id: 'a_w25', stat: 'waves', goal: 25, text: 'Endurant : 25 vagues terminées', reward: 80 },
  { id: 'a_w200', stat: 'waves', goal: 200, text: 'Inébranlable : 200 vagues terminées', reward: 300 },
  { id: 'a_r10', stat: 'runs', goal: 10, text: 'Habitué : 10 parties', reward: 60 },
  { id: 'a_r50', stat: 'runs', goal: 50, text: 'Vétéran : 50 parties', reward: 200 },
  { id: 'a_p10', stat: 'pulls', goal: 10, text: 'Invocateur : 10 invocations', reward: 100 },
  { id: 'a_p100', stat: 'pulls', goal: 100, text: 'Grand invocateur : 100 invocations', reward: 400 },
  { id: 'a_e50', stat: 'elites', goal: 50, text: 'Chasseur d\'élites : 50 élites', reward: 150 },
  { id: 'a_round3', stat: 'maxRound', goal: 3, text: 'Atteindre la manche 3', reward: 150 },
  { id: 'a_round5', stat: 'maxRound', goal: 5, text: 'Atteindre la manche 5', reward: 400 },
  { id: 'a_lvl25', stat: 'maxLevel', goal: 25, text: 'Niveau 25 en une partie', reward: 150 },
  { id: 'a_heroes3', stat: 'heroes', goal: 3, text: 'Recruter 3 héros', reward: 150 },
  { id: 'a_heroes6', stat: 'heroes', goal: 6, text: 'Recruter tous les héros', reward: 800 },
  { id: 'a_five', stat: 'fives', goal: 1, text: 'Obtenir un 5★', reward: 200 },
  { id: 'a_biomes', stat: 'biomes', goal: 4, text: 'Débloquer les 4 biomes', reward: 500 },
];

/** Récompenses de connexion (cycle de 7 jours). */
export const LOGIN_REWARDS = [100, 150, 200, 250, 300, 400, 1000];
