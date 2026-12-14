import { DAILY_POOL, ACHIEVEMENTS, LOGIN_REWARDS, dayKey } from '../data/meta.js';
import { BIOMES } from '../data/biomes.js';
import { createRng } from './mathutil.js';

/** Valeur d'un compteur (certains sont dérivés de la collection). */
export function statValue(save, stat) {
  if (stat === 'heroes') return Object.keys(save.heroes).length;
  if (stat === 'biomes') return BIOMES.filter((b) => isBiomeUnlocked(save, b.id)).length;
  return save.stats[stat] || 0;
}

export function isBiomeUnlocked(save, id) {
  const b = BIOMES.find((x) => x.id === id);
  if (!b) return false;
  if (!b.unlock) return true;
  return (save.biomes[b.unlock]?.best || 0) >= 2; // 1er boss du biome précédent vaincu
}

/** Tire les 3 missions du jour (déterministe pour une date) et fige la base des compteurs. */
export function ensureDaily(save, date = new Date()) {
  const day = dayKey(date);
  if (save.daily.day === day && save.daily.ids.length) return save.daily;
  const rng = createRng([...day].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
  const pool = [...DAILY_POOL];
  const ids = [];
  while (ids.length < 3 && pool.length) ids.push(pool.splice(Math.floor(rng() * pool.length), 1)[0].id);
  save.daily = { day, ids, base: { ...save.stats }, claimed: [] };
  return save.daily;
}

export function dailyMissions(save, date = new Date()) {
  ensureDaily(save, date);
  return save.daily.ids.map((id) => {
    const m = DAILY_POOL.find((x) => x.id === id);
    const progress = Math.min(m.goal, (save.stats[m.stat] || 0) - (save.daily.base[m.stat] || 0));
    return { ...m, progress, done: progress >= m.goal, claimed: save.daily.claimed.includes(id) };
  });
}

export function achievementList(save) {
  return ACHIEVEMENTS.map((a) => {
    const v = statValue(save, a.stat);
    return { ...a, progress: Math.min(a.goal, v), done: v >= a.goal, claimed: save.achievements.includes(a.id) };
  });
}

export function claimDaily(save, id, date = new Date()) {
  const m = dailyMissions(save, date).find((x) => x.id === id);
  if (!m || !m.done || m.claimed) return 0;
  save.daily.claimed.push(id); save.crystals += m.reward;
  return m.reward;
}

export function claimAchievement(save, id) {
  const a = achievementList(save).find((x) => x.id === id);
  if (!a || !a.done || a.claimed) return 0;
  save.achievements.push(id); save.crystals += a.reward;
  return a.reward;
}

/** Connexion du jour : une récompense par jour, cycle de 7. */
export function loginState(save, date = new Date()) {
  const day = dayKey(date);
  return { canClaim: save.login.last !== day, step: save.login.step, rewards: LOGIN_REWARDS };
}
export function claimLogin(save, date = new Date()) {
  const day = dayKey(date);
  if (save.login.last === day) return 0;
  const amount = LOGIN_REWARDS[save.login.step];
  save.crystals += amount;
  save.login = { last: day, step: (save.login.step + 1) % LOGIN_REWARDS.length };
  return amount;
}

/** Nombre de récompenses disponibles (pastille du menu). */
export function claimableCount(save, date = new Date()) {
  return dailyMissions(save, date).filter((m) => m.done && !m.claimed).length
    + achievementList(save).filter((a) => a.done && !a.claimed).length
    + (loginState(save, date).canClaim ? 1 : 0);
}

/** Fin de partie : cumule les compteurs à vie et la meilleure manche du biome. */
export function recordRun(save, r, biome) {
  const st = save.stats;
  st.kills += r.kills; st.bosses += r.bossKills; st.waves += r.wavesCleared || 0; st.runs += 1;
  st.elites += r.elites || 0; st.coins += r.coins || 0; st.levels += Math.max(0, r.level - 1);
  st.maxRound = Math.max(st.maxRound, r.round || 0); st.maxLevel = Math.max(st.maxLevel, r.level);
  const reached = (r.round || 1) + (r.roundCleared ? 1 : 0);
  save.biomes[biome] ||= { best: 0 };
  save.biomes[biome].best = Math.max(save.biomes[biome].best, r.bossKills > 0 ? Math.max(2, reached) : r.round || 1);
}

/** Rang de chasseur (compte) : XP gagnée à chaque partie, chaque rang rapporte des cristaux. */
export const RANK = {
  xpFor: (lvl) => Math.round(120 * Math.pow(1.18, lvl - 1)),
  reward: (lvl) => (lvl % 5 === 0 ? 300 : 100),
};
export const runXp = (r) => r.kills + (r.wavesCleared || 0) * 15 + r.bossKills * 80 + Math.floor((r.time || 0) / 10);

/** Ajoute de l'XP de rang ; renvoie l'état avant / après et les rangs gagnés (cristaux crédités). */
export function addRankXp(save, xp) {
  const from = { ...save.rank };
  save.rank.xp += xp;
  const ups = [];
  while (save.rank.xp >= RANK.xpFor(save.rank.level)) {
    save.rank.xp -= RANK.xpFor(save.rank.level);
    save.rank.level++;
    const reward = RANK.reward(save.rank.level);
    save.crystals += reward;
    ups.push({ level: save.rank.level, reward });
  }
  return { from, to: { ...save.rank }, ups, xp };
}

/** Bonus de la première partie du jour (cristaux ×2). */
export const firstRunAvailable = (save, date = new Date()) => save.firstRun !== dayKey(date);

/** Temps restant avant minuit (nouvelles missions, connexion). */
export function untilMidnight(date = new Date()) {
  const m = new Date(date); m.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((m - date) / 1000));
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`;
}
