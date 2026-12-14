import test from 'node:test';
import assert from 'node:assert/strict';
import { summon, rate5 } from '../src/game/systems/Gacha.js';
import { defaultSave, validateSave } from '../src/game/systems/SaveSystem.js';
import { createRng } from '../src/game/systems/mathutil.js';
import { GACHA, featuredHero } from '../src/game/data/meta.js';
import { HEROES } from '../src/game/data/heroes.js';
import { computeStats } from '../src/game/systems/SkillSystem.js';
import { dailyMissions, claimDaily, achievementList, claimAchievement, claimLogin, loginState, isBiomeUnlocked, recordRun, claimableCount } from '../src/game/systems/Progress.js';
import { ArenaScene } from '../src/game/scenes/ArenaScene.js';
import { BALANCE as B } from '../src/game/config/balance.js';
import { waveWeights, bossDef } from '../src/game/systems/DifficultyDirector.js';
import { BIOME_BY_ID } from '../src/game/data/biomes.js';

const rich = () => { const s = defaultSave(); s.crystals = 1e9; return s; };

test('invocation : coût débité, refus sans cristaux suffisants', () => {
  const s = defaultSave();
  assert.equal(s.crystals, GACHA.startCrystals);
  assert.equal(summon(s, 'event', 10, createRng(1)).length, 10);
  assert.equal(s.crystals, GACHA.startCrystals - 1000);
  s.crystals = 50;
  assert.equal(summon(s, 'event', 1, createRng(1)), null);
  assert.equal(s.crystals, 50);
});

test('pitié : 5★ garanti au 70e tirage, 4★ ou mieux tous les 10', () => {
  assert.equal(rate5(GACHA.hardPity - 1), 1);
  assert.ok(rate5(0) === GACHA.rates[5] && rate5(60) > rate5(50));
  const s = rich();
  let since5 = 0, since4 = 0;
  for (const r of summon(s, 'standard', 3000, createRng(9))) {
    since5 = r.stars === 5 ? 0 : since5 + 1;
    since4 = r.stars >= 4 ? 0 : since4 + 1;
    assert.ok(since5 < GACHA.hardPity, '5★ au plus tard au 70e');
    assert.ok(since4 < GACHA.pity4, '4★ au plus tard au 10e');
  }
});

test('taux observés cohérents (5★ ~1,5-3 %, 4★ ~12-20 %)', () => {
  const s = rich(), c = { 3: 0, 4: 0, 5: 0 };
  for (const r of summon(s, 'standard', 20000, createRng(4))) c[r.stars]++;
  assert.ok(c[5] / 20000 > 0.015 && c[5] / 20000 < 0.03, `5★ ${c[5]}`);
  assert.ok(c[4] / 20000 > 0.12 && c[4] / 20000 < 0.2, `4★ ${c[4]}`);
});

test('bannière vedette : un 5★ perdu garantit le héros vedette au suivant', () => {
  const s = rich();
  const date = new Date(2026, 11, 14);
  const feat = featuredHero(date);
  let lostThenWon = false, lost = false;
  for (const r of summon(s, 'event', 4000, createRng(3), date)) {
    if (r.stars !== 5) continue;
    if (lost) { assert.equal(r.id, feat, 'garantie respectée'); lostThenWon = true; lost = false; }
    else if (r.id !== feat) lost = true;
  }
  assert.ok(lostThenWon);
});

test('doublons : Éveil des héros, niveau des reliques, puis conversion en cristaux', () => {
  const s = rich();
  summon(s, 'standard', 6000, createRng(5));
  for (const h of HEROES) if (!h.starter) assert.ok(s.heroes[h.id], h.id);
  assert.ok(Object.values(s.heroes).some((h) => h.awaken === 6));
  assert.ok(Object.values(s.relics).every((l) => l >= 1 && l <= 5));
  assert.equal(s.stats.pulls, 6000);
});

test('sauvegarde v2 : aller-retour et migration d\'une sauvegarde v1', () => {
  const s = rich(); summon(s, 'event', 30, createRng(2));
  s.hero = Object.keys(s.heroes).find((id) => id !== 'veilleur') || 'veilleur';
  const back = validateSave(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.heroes, s.heroes); assert.deepEqual(back.relics, s.relics);
  assert.equal(back.hero, s.hero); assert.deepEqual(back.pity, s.pity);
  const v1 = { v: 1, bestTime: 300, coins: 77, totalRuns: 4, totalKills: 210, favorites: ['orbe_gardien'] };
  const m = validateSave(v1);
  assert.equal(m.v, 2); assert.equal(m.coins, 77); assert.equal(m.bestTime, 300);
  assert.equal(m.crystals, GACHA.startCrystals); assert.equal(m.stats.kills, 210); assert.deepEqual(m.heroes, { veilleur: { awaken: 0 } });
  const bad = validateSave({ v: 2, hero: 'vex', heroes: { vex: { awaken: 99 } }, relics: { nope: 3 }, equipped: ['nope', 'nope'] });
  assert.equal(bad.heroes.vex.awaken, 6); assert.deepEqual(bad.relics, {}); assert.deepEqual(bad.equipped, [null, null]);
});

test('héros et reliques modifient les statistiques', () => {
  const v = computeStats({}, {}, { hero: 'veilleur' });
  assert.equal(v.maxHp, B.player.hp); assert.equal(v.baseDamage, B.player.damage); assert.equal(v.weapon, 'bow');
  const b = computeStats({}, {}, { hero: 'brann', awaken: 2 });
  assert.equal(b.weapon, 'hammer'); assert.ok(b.dmgReduce >= 0.15); assert.equal(b.maxHp, Math.round(230 * 1.16));
  const r = computeStats({}, {}, { hero: 'veilleur', relics: [{ id: 'couronne_gardien', level: 1 }, { id: 'amulette_vie', level: 5 }] });
  assert.equal(r.arrows, 2); assert.equal(r.maxHp, B.player.hp + 40);
});

const sceneWith = (hero, extra = {}) => {
  const save = defaultSave(); save.heroes[hero] = { awaken: 0 }; save.hero = hero; Object.assign(save, extra);
  const g = new ArenaScene({ rng: createRng(1), save, persist: () => {} });
  g.start(); g.attack.update = () => {};
  return g;
};
const dummy = (g, x, y) => { const e = g.enemies.get(); g.initEnemy(e, 'brute', x, y, { hp: 1, dmg: 1, speed: 1 }, false); e.speed = 0; e.cd = 99; e.hp = e.maxHp = 5000; return e; };

test('armes de mêlée : lame (arc devant), faux (large), lance (ligne), marteau (zone)', () => {
  let g = sceneWith('kaelis');
  let es = [dummy(g, 50, 0), dummy(g, 40, 30), dummy(g, -50, 0)];
  g.attackAt(0, 0, 0, 1);
  assert.ok(es[0].hp < 5000 && es[1].hp < 5000 && es[2].hp === 5000, 'lame : devant seulement');
  g = sceneWith('vex');
  es = [dummy(g, 60, 0), dummy(g, 10, 70), dummy(g, -60, 0)];
  g.player.hp = 50; g.attackAt(0, 0, 0, 1);
  assert.ok(es[0].hp < 5000 && es[1].hp < 5000 && es[2].hp === 5000, 'faux : large arc');
  assert.ok(g.player.hp > 50, 'vol de vie');
  g = sceneWith('seraphine');
  es = [dummy(g, 40, 0), dummy(g, 110, 4), dummy(g, 60, 60)];
  g.attackAt(0, 0, 0, 1);
  assert.ok(es[0].hp < 5000 && es[1].hp < 5000 && es[2].hp === 5000, 'lance : toute la ligne');
  g = sceneWith('brann');
  es = [dummy(g, 60, 0), dummy(g, 90, 30), dummy(g, -80, 0)];
  g.attackAt(0, 0, 0, 1);
  assert.ok(es[0].hp < 5000 && es[1].hp < 5000 && es[2].hp === 5000, 'marteau : zone autour de l\'impact');
});

test('Nyra : projectiles magiques à tête chercheuse ; cartes de flèches réservées aux héros à distance', () => {
  const g = sceneWith('nyra');
  g.fireVolley(0, 0, 0, 1);
  const s = g.pProj.items[0];
  assert.ok(s.magic && s.homing > 0);
  const k = sceneWith('kaelis');
  k.addXp(k.xpNeed); k.update(B.fixedStep);
  for (let i = 0; i < 40; i++) { k.choices = null; k.state = 'running'; k.pending.push({ minRarity: 'commune' }); k.flushChoices(); for (const c of k.choices) assert.ok(!c.ranged, c.id); }
});

test('Plume de phénix : résurrection une seule fois', () => {
  const g = sceneWith('veilleur', { relics: { plume_phenix: 1 }, equipped: ['plume_phenix', null] });
  g.recomputeStats();
  g.hurtPlayer(9999, 'x');
  assert.equal(g.state, 'running'); assert.ok(g.player.hp > 0);
  g.player.invuln = 0; g.hurtPlayer(9999, 'x');
  assert.equal(g.state, 'dead');
});

test('fin de partie : cristaux gagnés, compteurs et record du biome', () => {
  const g = sceneWith('veilleur');
  g.wavesCleared = 4; g.bossKills = 1; g.kills = 100; g.spawner.round = 2;
  const before = g.save.crystals;
  g.hurtPlayer(9999, 'x');
  assert.ok(g.result.firstBonus, 'bonus de la première partie du jour');
  assert.equal(g.result.crystals, (4 * 5 + 40 + 5) * 2);
  const rankGain = g.result.rank.ups.reduce((a, u) => a + u.reward, 0);
  assert.equal(g.save.crystals, before + g.result.crystals + rankGain);
  assert.ok(g.result.rank.xp > 0);
  assert.equal(g.save.stats.bosses, 1); assert.equal(g.save.stats.waves, 4); assert.equal(g.save.stats.runs, 1);
  assert.ok(isBiomeUnlocked(g.save, 'glacier'), 'le 1er boss vaincu débloque le biome suivant');
  assert.ok(!isBiomeUnlocked(g.save, 'forge'));
  g.start(); g.wavesCleared = 4; g.bossKills = 1; g.kills = 100; g.hurtPlayer(9999, 'x');
  assert.ok(!g.result.firstBonus); assert.equal(g.result.crystals, 4 * 5 + 40 + 5);
});

test('rang de chasseur : paliers et récompenses', async () => {
  const { addRankXp, RANK } = await import('../src/game/systems/Progress.js');
  const s = defaultSave(); const c0 = s.crystals;
  const r = addRankXp(s, RANK.xpFor(1) + RANK.xpFor(2) + 5);
  assert.equal(s.rank.level, 3); assert.equal(s.rank.xp, 5); assert.equal(r.ups.length, 2);
  assert.equal(s.crystals, c0 + 200);
});

test('biomes : ennemis propres, boss propres, difficulté', () => {
  const gl = BIOME_BY_ID.glacier;
  assert.ok(waveWeights(1, 2, gl).loup_givre > 0 && !waveWeights(1, 2, BIOME_BY_ID.cryptes).loup_givre);
  assert.equal(bossDef(0, gl).id, 'reine_givre'); assert.equal(bossDef(0, BIOME_BY_ID.forge).id, 'seigneur_forge'); assert.equal(bossDef(0, BIOME_BY_ID.jardin).id, 'mere_racine');
  const g = sceneWith('veilleur', { biome: 'glacier', biomes: { cryptes: { best: 2 }, glacier: { best: 0 } } });
  assert.equal(g.biome.id, 'glacier');
  const e = g.spawner.spawnEnemy('loup_givre', 20, 0, false, 'x');
  assert.ok(e.maxHp > 26 * 1.2, 'PV multipliés par la difficulté du biome');
  e.ccd = 0; g.player.invuln = 0;
  e.x = g.player.x + 5; g.update(B.fixedStep);
  assert.ok(g.player.chillUntil > g.time, 'le loup de givre ralentit');
});

test('missions quotidiennes, succès et connexion', () => {
  const s = defaultSave(), d = new Date(2026, 11, 14);
  const ms = dailyMissions(s, d);
  assert.equal(ms.length, 3);
  assert.deepEqual(dailyMissions(s, d).map((m) => m.id), ms.map((m) => m.id), 'stables sur la journée');
  for (const k of Object.keys(s.stats)) s.stats[k] += 1000;
  const c0 = s.crystals;
  for (const m of ms) assert.ok(claimDaily(s, m.id, d) > 0);
  assert.equal(claimDaily(s, ms[0].id, d), 0, 'pas deux fois');
  assert.ok(s.crystals > c0);
  const a = achievementList(s).find((x) => x.done);
  assert.ok(claimAchievement(s, a.id) > 0); assert.equal(claimAchievement(s, a.id), 0);
  assert.ok(loginState(s, d).canClaim); assert.equal(claimLogin(s, d), 100); assert.equal(claimLogin(s, d), 0);
  assert.equal(claimLogin(s, new Date(2026, 11, 15)), 150);
  assert.ok(claimableCount(s, d) >= 0);
  const r = { kills: 5, bossKills: 0, wavesCleared: 1, elites: 0, coins: 3, level: 4, round: 1 };
  const k0 = s.stats.kills; recordRun(s, r, 'cryptes'); assert.equal(s.stats.kills, k0 + 5);
});
