import { BALANCE as B } from '../config/balance.js';
import { CARD_BY_ID } from '../data/cards.js';
import { UPGRADE_BY_ID } from '../data/upgrades.js';

export const SAVE_KEY = 'rifthunter.save';
export const SAVE_VERSION = 1;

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
  };
}

const num = (v, def, min, max) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);

/** Valide des données chargées (n'importe quoi) et renvoie toujours une sauvegarde cohérente. */
export function validateSave(raw) {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v !== SAVE_VERSION) return d;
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
