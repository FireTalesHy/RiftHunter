import { BALANCE as B } from '../config/balance.js';
import { CARD_BY_ID } from '../data/cards.js';
import { UPGRADE_BY_ID } from '../data/upgrades.js';
import { HERO_BY_ID, AWAKEN_MAX } from '../data/heroes.js';
import { RELIC_BY_ID, RELIC_MAX } from '../data/relics.js';
import { BIOME_BY_ID } from '../data/biomes.js';
import { GACHA } from '../data/meta.js';

export const SAVE_KEY = 'rifthunter.save';
export const SAVE_VERSION = 2;
export const STAT_KEYS = ['kills', 'bosses', 'waves', 'runs', 'pulls', 'elites', 'coins', 'levels', 'maxRound', 'maxLevel', 'fives'];

export function defaultSave() {
  return {
    v: SAVE_VERSION,
    bestTime: 0,
    bestLevel: 1,
    bestScore: 0,
    coins: 0,
    totalRuns: 0,
    totalKills: 0,
    upgrades: {},
    favorites: [...B.cards.defaultFavorites],
    options: { sound: true, reducedFx: false },
    crystals: GACHA.startCrystals,
    hero: 'veilleur',
    heroes: { veilleur: { awaken: 0 } },
    relics: {}, // id -> niveau
    equipped: [null, null],
    pity: { event: { p5: 0, p4: 0, guarantee: false }, standard: { p5: 0, p4: 0 } },
    biome: 'cryptes',
    biomes: { cryptes: { best: 0 } }, // meilleure manche atteinte
    stats: Object.fromEntries(STAT_KEYS.map((k) => [k, 0])),
    daily: { day: '', ids: [], base: {}, claimed: [] },
    achievements: [],
    login: { last: '', step: 0 },
    history: [],
    rank: { level: 1, xp: 0 },
    firstRun: '', // jour de la dernière « première partie du jour »
    tutorial: false,
  };
}

const num = (v, def, min, max) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);

/** Valide des données chargées (n'importe quoi) et renvoie toujours une sauvegarde cohérente. */
export function validateSave(raw) {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || (raw.v !== 1 && raw.v !== SAVE_VERSION)) return d;
  const s = d;
  s.bestTime = num(raw.bestTime, 0, 0, 1e7);
  s.bestLevel = Math.floor(num(raw.bestLevel, 1, 1, 9999));
  s.bestScore = Math.floor(num(raw.bestScore, 0, 0, 1e12));
  s.coins = Math.floor(num(raw.coins, 0, 0, 1e9));
  s.totalRuns = Math.floor(num(raw.totalRuns, 0, 0, 1e9));
  s.totalKills = Math.floor(num(raw.totalKills, 0, 0, 1e12));
  if (raw.upgrades && typeof raw.upgrades === 'object') {
    for (const id of Object.keys(raw.upgrades)) {
      const u = UPGRADE_BY_ID[id];
      if (u) s.upgrades[id] = Math.floor(num(raw.upgrades[id], 0, 0, u.max));
    }
  }
  if (Array.isArray(raw.favorites)) {
    const seen = new Set();
    const favs = [];
    for (const id of raw.favorites) {
      const c = CARD_BY_ID[id];
      if (c && !c.fallback && !seen.has(id) && favs.length < B.cards.favoritesMax) { seen.add(id); favs.push(id); }
    }
    s.favorites = favs;
  }
  if (raw.options && typeof raw.options === 'object') {
    if (typeof raw.options.sound === 'boolean') s.options.sound = raw.options.sound;
    if (typeof raw.options.reducedFx === 'boolean') s.options.reducedFx = raw.options.reducedFx;
  }
  if (raw.v === 1) { // ancienne sauvegarde : on garde tout, on ajoute la méta-progression
    s.stats.runs = s.totalRuns; s.stats.kills = s.totalKills;
    return s;
  }
  s.crystals = Math.floor(num(raw.crystals, 0, 0, 1e9));
  if (raw.heroes && typeof raw.heroes === 'object') {
    for (const id of Object.keys(raw.heroes)) if (HERO_BY_ID[id]) s.heroes[id] = { awaken: Math.floor(num(raw.heroes[id]?.awaken, 0, 0, AWAKEN_MAX)) };
  }
  s.heroes.veilleur ||= { awaken: 0 };
  if (HERO_BY_ID[raw.hero] && s.heroes[raw.hero]) s.hero = raw.hero;
  if (raw.relics && typeof raw.relics === 'object') {
    for (const id of Object.keys(raw.relics)) if (RELIC_BY_ID[id]) s.relics[id] = Math.floor(num(raw.relics[id], 1, 1, RELIC_MAX));
  }
  if (Array.isArray(raw.equipped)) {
    s.equipped = [0, 1].map((i) => (s.relics[raw.equipped[i]] && raw.equipped.indexOf(raw.equipped[i]) === i ? raw.equipped[i] : null));
  }
  for (const b of ['event', 'standard']) {
    const p = raw.pity?.[b];
    if (p) { s.pity[b].p5 = Math.floor(num(p.p5, 0, 0, 1000)); s.pity[b].p4 = Math.floor(num(p.p4, 0, 0, 1000)); }
  }
  s.pity.event.guarantee = !!raw.pity?.event?.guarantee;
  if (raw.biomes && typeof raw.biomes === 'object') {
    for (const id of Object.keys(raw.biomes)) if (BIOME_BY_ID[id]) s.biomes[id] = { best: Math.floor(num(raw.biomes[id]?.best, 0, 0, 999)) };
  }
  if (BIOME_BY_ID[raw.biome] && s.biomes[raw.biome]) s.biome = raw.biome;
  for (const k of STAT_KEYS) s.stats[k] = Math.floor(num(raw.stats?.[k], 0, 0, 1e12));
  if (raw.daily && typeof raw.daily === 'object' && typeof raw.daily.day === 'string') {
    s.daily.day = raw.daily.day;
    s.daily.ids = Array.isArray(raw.daily.ids) ? raw.daily.ids.filter((x) => typeof x === 'string').slice(0, 3) : [];
    for (const k of STAT_KEYS) if (typeof raw.daily.base?.[k] === 'number') s.daily.base[k] = raw.daily.base[k];
    s.daily.claimed = Array.isArray(raw.daily.claimed) ? raw.daily.claimed.filter((x) => typeof x === 'string') : [];
  }
  if (Array.isArray(raw.achievements)) s.achievements = raw.achievements.filter((x) => typeof x === 'string');
  if (raw.login && typeof raw.login.last === 'string') s.login = { last: raw.login.last, step: Math.floor(num(raw.login.step, 0, 0, 6)) };
  if (raw.rank) s.rank = { level: Math.floor(num(raw.rank.level, 1, 1, 999)), xp: Math.floor(num(raw.rank.xp, 0, 0, 1e9)) };
  if (typeof raw.firstRun === 'string') s.firstRun = raw.firstRun;
  s.tutorial = !!raw.tutorial;
  if (Array.isArray(raw.history)) s.history = raw.history.filter((x) => x && typeof x.id === 'string').slice(0, 40);
  return s;
}

export function loadSave(storage = globalThis.localStorage) {
  try {
    const txt = storage?.getItem(SAVE_KEY);
    return validateSave(txt ? JSON.parse(txt) : null);
  } catch {
    return defaultSave();
  }
}

export function persistSave(save, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
