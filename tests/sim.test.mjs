import test from 'node:test';
import assert from 'node:assert/strict';
import { ArenaScene } from '../src/game/scenes/ArenaScene.js';
import { defaultSave } from '../src/game/systems/SaveSystem.js';
import { createRng } from '../src/game/systems/mathutil.js';
import { BALANCE as B } from '../src/game/config/balance.js';

const STEP = B.fixedStep;
function make(seed = 1) {
  const persisted = [];
  const g = new ArenaScene({ rng: createRng(seed), save: defaultSave(), persist: (s) => persisted.push(JSON.stringify(s)) });
  g.start();
  g.persisted = persisted;
  return g;
}
const run = (g, sec) => { for (let i = 0; i < Math.round(sec / STEP) && g.state === 'running'; i++) g.update(STEP); };
function spawn(g, type, x, y, elite = false) {
  const e = g.enemies.get();
  g.initEnemy(e, type, x, y, { hp: 1, dmg: 1, speed: 1 }, elite);
  e.cd = 99;
  return e;
}

test('le héros attaque seulement après immobilisation (150-250 ms) et jamais en mouvement', () => {
  const g = make();
  const e = spawn(g, 'charognard', 40, 0);
  e.speed = 0; // cible statique
  g.setMove(0, 1);
  for (let i = 0; i < 60; i++) { e.x = g.player.x + 40; e.y = g.player.y; g.update(STEP); } // cible toujours à portée
  assert.equal(e.hp, e.maxHp, 'aucune attaque en se déplaçant');
  e.x = g.player.x + 40; e.y = g.player.y;
  g.setMove(0, 0);
  const ex = g.player.x, ey = g.player.y;
  run(g, 0.1);
  assert.equal(e.hp, e.maxHp, "pas avant le délai d'immobilité");
  run(g, 0.6);
  assert.ok(e.hp < e.maxHp, 'attaque après immobilisation');
  assert.equal(g.player.x, ex); assert.equal(g.player.y, ey, 'ne se déplace jamais tout seul');
});

test('reprendre le déplacement annule immédiatement l\'attaque', () => {
  const g = make();
  const e = spawn(g, 'brute', 50, 0);
  e.speed = 0;
  g.setMove(0, 0);
  run(g, 0.25); // tir amorcé mais pas encore lâché (délai 0,2 s + bandage 0,1 s)
  assert.ok(g.attack.swing, 'frappe en préparation');
  g.setMove(1, 0);
  run(g, 0.5);
  assert.equal(e.hp, e.maxHp);
  assert.equal(g.attack.swing, null);
});

test('aucune cible à portée : le héros reste immobile sans attaquer', () => {
  const g = make();
  spawn(g, 'charognard', 300, 0).speed = 0;
  g.setMove(0, 0);
  run(g, 2);
  assert.equal(g.player.x, 0);
  assert.equal(g.attack.strikes, 0);
});

test('une frappe n\'inflige ses dégâts qu\'une fois et respecte la cadence', () => {
  const g = make();
  const e = spawn(g, 'brute', 40, 0);
  e.speed = 0; e.cd = 99; e.hp = e.maxHp = 1000;
  g.setMove(0, 0);
  run(g, 0.5); // 1 seul tir attendu (idle 0.2 + bandage 0.1 puis recharge 0.6)
  assert.equal(g.attack.strikes, 1);
  assert.equal(Math.round(e.maxHp - e.hp), B.player.damage);
  run(g, 0.8);
  assert.equal(g.attack.strikes, 2);
});

const hitCount = (g, es) => es.filter((e) => e.hp < e.maxHp).length;
const row = (g, n, gap = 40) => Array.from({ length: n }, (_, i) => { const e = spawn(g, 'brute', 60 + i * gap, 0); e.speed = 0; e.hp = e.maxHp = 500; return e; });

test('flèche simple : un seul ennemi touché ; Flèches perforantes : traverse les suivants', () => {
  const mk = (rank) => {
    const g = make();
    if (rank) { g.ranks.fleche_perforante = rank; g.recomputeStats(); }
    const es = row(g, 4);
    g.setMove(0, 0);
    run(g, 0.7);
    return hitCount(g, es);
  };
  assert.equal(mk(0), 1);
  assert.equal(mk(1), 2);
  assert.equal(mk(3), 4);
});

test('Multiflèche : plusieurs flèches par tir, en éventail', () => {
  const g = make();
  g.ranks.tempete_acier = 2; g.recomputeStats();
  assert.equal(g.stats.arrows, 3);
  const e = spawn(g, 'brute', 60, 0); e.speed = 0; e.hp = e.maxHp = 900;
  g.setMove(0, 0);
  run(g, 0.7);
  const dealt = e.maxHp - e.hp;
  assert.ok(dealt >= 2 * B.player.damage - 1, `au moins deux flèches touchent de près (${dealt})`);
});

test('Tir multidirectionnel : flèches vers l\'arrière et les côtés', () => {
  const count = (rank) => {
    const g = make();
    if (rank) { g.ranks.tous_azimuts = rank; g.recomputeStats(); }
    g.fireVolley(0, 0, 0, 1);
    return g.pProj.items.length;
  };
  assert.equal(count(0), 1);
  assert.equal(count(1), 2);
  assert.equal(count(2), 4);
  assert.equal(count(3), 8);
  const g = make(); g.ranks.tous_azimuts = 1; g.recomputeStats(); g.fireVolley(0, 0, 0, 1);
  assert.ok(g.pProj.items.some((s) => s.vx < 0), 'une flèche part vers l\'arrière');
});

test('Tir rapide augmente la cadence ; Rafale peut doubler la salve', () => {
  const shots = (setup) => {
    const g = make(); setup(g);
    const e = spawn(g, 'brute', 60, 0); e.speed = 0; e.hp = e.maxHp = 1e9;
    g.setMove(0, 0);
    run(g, 3);
    return g.attack.strikes;
  };
  const base = shots(() => {});
  const fast = shots((g) => { g.ranks.frappe_vive = 4; g.recomputeStats(); });
  assert.ok(fast > base * 1.4, `${base} -> ${fast}`);
  const g = make(); g.ranks.rafale = 3; g.recomputeStats(); g.stats.burstChance = 1;
  g.attack.strike(g, 0);
  assert.equal(g.queued.length, 1);
  run(g, 0.2);
  assert.equal(g.queued.length, 0);
});

test('les ennemis poursuivent, touchent et peuvent être éliminés, laissant de l\'expérience', () => {
  const g = make();
  const e = spawn(g, 'charognard', 150, 0);
  e.cd = 0;
  const hp0 = g.player.hp;
  g.setMove(0, 0);
  run(g, 4);
  assert.ok(g.kills >= 1 || g.player.hp < hp0, 'combat engagé');
  run(g, 3);
  assert.ok(g.kills >= 1);
  assert.ok(g.drops.length > 0 || g.xp > 0);
});

test('invulnérabilité après un coup et message de cause de défaite', () => {
  const g = make();
  assert.ok(g.hurtPlayer(10, 'Test'));
  assert.equal(g.hurtPlayer(10, 'Test'), false);
  assert.equal(g.player.hp, B.player.hp - 10);
  assert.equal(g.lastHit, 'Test');
});

test('montée de niveau : pause, trois cartes, un seul choix appliqué', () => {
  const g = make();
  g.addXp(g.xpNeed);
  g.update(STEP);
  assert.equal(g.state, 'levelup');
  assert.equal(g.choices.length, 3);
  const t = g.time;
  run(g, 1);
  assert.equal(g.time, t, 'le temps est figé pendant le choix');
  const id = g.choices[0].id;
  assert.equal(g.chooseCard('inconnue'), false);
  assert.ok(g.chooseCard(id));
  assert.equal(g.state, 'running');
  assert.equal(g.chooseCard(id), false, 'pas de double choix');
  const rank = g.ranks[id] || 0;
  assert.ok(rank === 1 || g.choices === null);
});

test('plusieurs niveaux d\'un coup = plusieurs choix successifs, sans XP perdue', () => {
  const g = make();
  g.addXp(200);
  const lvl = g.level;
  assert.ok(lvl >= 4);
  let n = 0;
  for (let i = 0; i < 20 && (g.state === 'levelup' || g.pending.length || n === 0); i++) {
    g.update(STEP);
    if (g.state === 'levelup') { g.chooseCard(g.choices[0].id); n++; }
  }
  assert.equal(n, lvl - 1);
});

test('Cœur robuste augmente les PV max et soigne', () => {
  const g = make();
  g.player.hp = 50;
  g.addXp(g.xpNeed); g.update(STEP);
  const heart = { id: 'coeur_robuste' };
  g.choices = [{ id: 'coeur_robuste', healOnPick: 15, stats: () => ({}) }];
  g.chooseCard('coeur_robuste');
  assert.equal(g.player.maxHp, B.player.hp + 20);
  assert.ok(g.player.hp >= 50 + 20 + 15 - 1);
});

test('Souverain du sang : soin à l\'élimination, plafonné par seconde', () => {
  const g = make();
  g.ranks.souverain_sang = 3; g.recomputeStats();
  g.player.hp = 10;
  for (let i = 0; i < 20; i++) { const e = spawn(g, 'charognard', 500, 500); g.damageEnemy(e, 9999, {}); }
  assert.ok(g.player.hp <= 10 + g.stats.healCap + 1e-9, `soin plafonné (${g.player.hp})`);
  assert.ok(g.player.hp > 10);
});

test('mort : un seul écran de résultat, récompenses créditées une seule fois', () => {
  const g = make();
  g.coins = 30; g.kills = 12;
  g.time = 125;
  g.hurtPlayer(9999, 'Brute — attaque de zone');
  assert.equal(g.state, 'dead');
  const coins1 = g.save.coins;
  const r = g.result;
  assert.equal(r.cause, 'Brute — attaque de zone');
  assert.equal(r.bonus, Math.floor(125 / 60 * B.rewards.coinsPerMinute));
  assert.equal(coins1, 30 + r.bonus);
  g.endRun('death'); g.endRun('death');
  assert.equal(g.save.coins, coins1, 'pas de double récompense');
  assert.equal(g.save.totalRuns, 1);
  assert.equal(g.save.bestTime, 125);
  assert.ok(g.persisted.length >= 1);
});

test('récompense de boss : pièces mises à l\'abri sans double comptage à la fin', () => {
  const g = make();
  g.coins = 10;
  g.time = 300;
  const boss = g.enemies.get();
  g.initBoss(boss, 200, 0, { hp: 1, dmg: 1, speed: 1 }, 0);
  g.boss = boss;
  g.damageEnemy(boss, 1e9, {});
  assert.equal(g.bossKills, 1);
  assert.equal(g.save.coins, 10, 'pièces ramassées créditées à la récompense');
  g.update(STEP);
  assert.equal(g.state, 'levelup');
  assert.ok(g.choices.every((c) => c.rarity !== 'commune' || c.fallback));
  g.chooseCard(g.choices[0].id);
  g.hurtPlayer(9999, 'x');
  assert.equal(g.save.coins, 10 + Math.floor(300 / 60 * B.rewards.coinsPerMinute) + B.rewards.coinsPerBoss);
});

test('le premier boss arrive à 4 min 30 et utilise au moins deux attaques distinctes', () => {
  const g = make(11);
  g.player.hp = g.player.maxHp = 1e9; // survie garantie pour le test
  g.time = 269;
  const attacks = new Set();
  g.on('bossAttack', (d) => attacks.add(d.attack));
  g.on('levelup', () => {});
  for (let i = 0; i < Math.round(60 / STEP) && g.state !== 'dead'; i++) {
    g.setMove(0, 0);
    g.update(STEP);
    if (g.state === 'levelup') g.chooseCard(g.choices[0].id);
  }
  assert.ok(g.boss || g.bossKills > 0, 'boss apparu');
  assert.ok(attacks.size >= 2, `attaques vues : ${[...attacks]}`);
});

test('plafond d\'ennemis respecté et pause fige la simulation', () => {
  const g = make(3);
  g.player.hp = g.player.maxHp = 1e9;
  g.time = 600;
  for (let i = 0; i < 20 / STEP; i++) { g.update(STEP); if (g.state === 'levelup') g.chooseCard(g.choices[0].id); }
  assert.ok(g.enemies.length <= B.caps.enemies + 1);
  g.pause();
  const t = g.time;
  for (let i = 0; i < 100; i++) g.update(STEP);
  assert.equal(g.time, t);
  g.resume();
  g.update(STEP);
  assert.ok(g.time > t);
});

test('abandon crédite une seule fois et ne déclenche pas l\'écran de défaite', () => {
  const g = make();
  g.coins = 5; g.time = 10;
  g.abandon();
  assert.equal(g.state, 'ended');
  g.abandon();
  assert.equal(g.save.coins, 5 + 0);
});

test('relancer une partie remet tout à zéro sans recharger', () => {
  const g = make();
  g.addXp(50); g.coins = 9; g.kills = 4; g.time = 99; g.hurtPlayer(9999, 'x');
  g.start();
  assert.equal(g.state, 'running');
  assert.equal(g.level, 1); assert.equal(g.kills, 0); assert.equal(g.time, 0);
  assert.equal(g.player.hp, B.player.hp);
  assert.deepEqual(g.ranks, {});
});
