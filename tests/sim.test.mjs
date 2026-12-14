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

const R = B.rounds;
/** Joue en tuant tout ce qui apparaît (héros invincible), en choisissant la 1re carte à chaque niveau. */
function playClearing(g, sec, onStep) {
  for (let i = 0; i < Math.round(sec / STEP); i++) {
    if (g.state === 'levelup') g.chooseCard(g.choices[0].id);
    if (g.state !== 'running') break;
    g.update(STEP);
    for (const e of g.enemies.items) if (!e.dead && !e.boss) g.killEnemy(e);
    if (onStep && onStep(g)) break;
  }
}

test('manche : 5 vagues au compte exact, puis un boss ; les obstacles changent entre les vagues', () => {
  const g = make(7);
  g.player.hp = g.player.maxHp = 1e9;
  const sp = g.spawner;
  const planned = sp.plan.map((l) => l.length);
  assert.equal(sp.roundTotal, planned.reduce((a, b) => a + b, 0));
  const seen = [], layouts = [];
  g.on('waveStart', (w) => { seen.push(w); layouts.push(g.obstacles.layout.name); });
  let bossName = null;
  g.on('boss', (b) => { bossName = b.name; });
  playClearing(g, 200, () => !!g.boss);
  assert.deepEqual(seen.map((w) => w.wave), [1, 2, 3, 4, 5]);
  assert.deepEqual(seen.map((w) => w.total), planned, 'effectif annoncé = effectif prévu');
  assert.equal(new Set(layouts).size, 5, `une disposition par vague (${layouts})`);
  assert.equal(sp.roundKilled, sp.roundTotal, 'compteur de manche exact');
  assert.equal(bossName, 'Gardien du Rift');
  assert.ok(g.boss && g.boss.def.id === 'gardien');
  assert.equal(sp.phase, 'boss');
});

test('la vague suivante n\'arrive qu\'une fois la précédente vaincue', () => {
  const g = make(8);
  g.player.hp = g.player.maxHp = 1e9;
  g.attack.update = () => {};
  run(g, R.firstBreak + 0.1);
  assert.equal(g.spawner.phase, 'wave');
  for (let i = 0; i < 40 / STEP; i++) { g.update(STEP); if (g.state === 'levelup') g.chooseCard(g.choices[0].id); }
  const c = g.spawner.counter;
  assert.equal(c.wave, 1, 'toujours la vague 1 tant qu\'il reste des ennemis');
  assert.equal(c.waveSpawned, c.waveTotal);
  assert.equal(c.waveLeft, c.waveTotal - c.waveKilled);
});

test('boss suivants : Liche puis Colosse, avec leurs propres attaques', () => {
  for (const [index, id, needed] of [[1, 'liche', ['spiral', 'summon', 'nova']], [2, 'colosse', ['quake', 'volley', 'charge']]]) {
    const g = make(11 + index);
    g.player.hp = g.player.maxHp = 1e9;
    g.spawner.bossesSpawned = index;
    g.spawner.skipToBoss();
    const attacks = new Set();
    g.on('bossAttack', ({ attack }) => attacks.add(attack));
    for (let i = 0; i < 40 / STEP; i++) { g.update(STEP); if (g.state === 'levelup') g.chooseCard(g.choices[0].id); if (attacks.size >= 3) break; }
    assert.equal(g.boss?.def.id, id);
    for (const a of attacks) assert.ok(needed.includes(a), a);
    assert.ok(attacks.size >= 2, `${id} : ${[...attacks]}`);
  }
});

test('boss vaincu : manche suivante, invocations dissipées, compteur remis à zéro', () => {
  const g = make(9);
  g.player.hp = g.player.maxHp = 1e9;
  g.spawner.skipToBoss();
  run(g, 1 + R.bossDelay + 0.1);
  assert.ok(g.boss);
  g.spawner.spawnExtra('spectre', 100, 100, 'boss');
  g.damageEnemy(g.boss, 1e9, {});
  g.update(STEP);
  if (g.state === 'levelup') g.chooseCard(g.choices[0].id);
  g.update(STEP);
  assert.equal(g.spawner.round, 2);
  assert.equal(g.spawner.roundKilled, 0);
  assert.equal(g.enemies.items.filter((e) => !e.dead).length, 0);
});

test('obstacles : bloquent le héros, les ennemis et les tirs ennemis ; pas les spectres', () => {
  const g = make();
  const o = g.obstacles.list[0];
  Object.assign(g.player, { x: o.x - o.w / 2 - 30, y: o.y });
  g.setMove(1, 0);
  run(g, 1);
  assert.ok(g.player.x + g.player.r <= o.x - o.w / 2 + 0.5, 'le héros ne traverse pas');
  g.setMove(0, 0);
  const e = spawn(g, 'charognard', o.x, o.y); // posé dans le bloc
  g.update(STEP);
  assert.ok(!g.obstacles.hit(e.x, e.y, e.r - 0.5), 'ennemi repoussé hors du bloc');
  const sp = spawn(g, 'spectre', o.x, o.y);
  sp.speed = 0; g.update(STEP);
  assert.ok(g.obstacles.hit(sp.x, sp.y, 0), 'le spectre traverse');
  g.eProj.clear();
  g.fireEnemyShot(o.x - o.w / 2 - 20, o.y, 0, 200, 5, 4, 3, 'x');
  run(g, 0.3);
  assert.equal(g.eProj.length, 0, 'tir arrêté par le bloc');
});

test('Flèches enflammées : brûlure dans la durée, le feu se propage à la mort', () => {
  const g = make();
  g.ranks.fleche_enflammee = 2; g.recomputeStats();
  const e = spawn(g, 'brute', 60, 0); e.speed = 0; e.hp = e.maxHp = 2000;
  const n = spawn(g, 'brute', 80, 30); n.speed = 0; n.hp = n.maxHp = 2000;
  g.setMove(0, 0);
  run(g, 0.5);
  assert.ok(g.time < e.burnUntil, 'en feu');
  const hp = e.hp; g.attack.update = () => {};
  run(g, 1.6);
  assert.ok(e.hp < hp, 'dégâts de brûlure');
  g.damageEnemy(e, 1e9, {});
  assert.ok(g.time < n.burnUntil, 'voisin enflammé');
});

test('Flèches électriques : l\'arc saute sur les ennemis proches', () => {
  const g = make();
  g.ranks.fleche_electrique = 2; g.recomputeStats();
  const es = [[60, 0], [100, 40], [140, 70], [400, 400]].map(([x, y]) => { const e = spawn(g, 'brute', x, y); e.speed = 0; e.hp = e.maxHp = 900; return e; });
  g.fireArrow(0, 2, 0, 1);
  run(g, 0.3);
  assert.equal(es.slice(0, 3).filter((e) => e.hp < e.maxHp).length, 3, 'trois touchés (1 + 2 sauts)');
  assert.equal(es[3].hp, es[3].maxHp);
});

test('Flèches rebondissantes : rebondissent sur un bloc au lieu de se briser', () => {
  const g = make();
  const o = g.obstacles.list[0];
  const shoot = (rank) => {
    g.pProj.clear();
    g.ranks.fleche_rebond = rank; g.recomputeStats();
    g.fireArrow(o.x - o.w / 2 - 60, o.y, 0, 1);
    const s = g.pProj.items[0];
    for (let i = 0; i < 20; i++) g.update(STEP);
    return s;
  };
  shoot(0);
  assert.equal(g.pProj.length, 0, 'sans la carte, la flèche se brise');
  const s = shoot(1);
  assert.equal(g.pProj.length, 1);
  assert.ok(s.vx < 0, 'repart dans l\'autre sens');
});

test('Ricochet : la flèche repart vers un autre ennemi', () => {
  const g = make();
  g.ranks.ricochet = 2; g.recomputeStats();
  const a = spawn(g, 'brute', 60, 0), b = spawn(g, 'brute', 60, 120), c = spawn(g, 'brute', -60, 120);
  for (const e of [a, b, c]) { e.speed = 0; e.hp = e.maxHp = 900; }
  g.attack.update = () => {};
  g.fireArrow(0, 2, 0, 1);
  run(g, 1);
  assert.equal([a, b, c].filter((e) => e.hp < e.maxHp).length, 3);
});

test('Flèches explosives : dégâts autour de l\'impact', () => {
  const g = make();
  g.ranks.fleche_explosive = 1; g.recomputeStats();
  const a = spawn(g, 'brute', 80, 0), b = spawn(g, 'brute', 95, 30);
  for (const e of [a, b]) { e.speed = 0; e.hp = e.maxHp = 900; }
  g.attack.update = () => {};
  g.fireArrow(0, 2, 0, 1);
  run(g, 0.4);
  assert.ok(b.hp < b.maxHp, 'voisin touché par l\'explosion');
});

test('Flèches chercheuses : la flèche vire vers une cible hors de sa ligne', () => {
  const g = make();
  g.ranks.fleche_chercheuse = 2; g.recomputeStats();
  const e = spawn(g, 'brute', 140, 70); e.speed = 0; e.hp = e.maxHp = 900;
  g.attack.update = () => {};
  g.fireArrow(0, 0, 0, 1);
  run(g, 0.8);
  assert.ok(e.hp < e.maxHp);
});

test('nouveaux ennemis : bombe qui explose, gelée qui se divise (compteur ajusté), chaman qui soigne', () => {
  const g = make();
  const bomb = spawn(g, 'kamikaze', 30, 0); bomb.cd = 0;
  const hp0 = g.player.hp;
  g.attack.update = () => {};
  run(g, 1.2);
  assert.ok(bomb.dead && g.player.hp < hp0, 'explosion qui blesse');

  const g2 = make();
  g2.attack.update = () => {};
  run(g2, R.firstBreak + 0.05);
  const sp = g2.spawner, total = sp.waveTotal;
  const slime = sp.spawnExtra('scindeur', 300, 300, sp.key);
  g2.damageEnemy(slime, 1e9, {});
  assert.equal(sp.waveTotal, total + 3, 'la grosse gelée et ses deux petites sont comptées');
  assert.equal(g2.enemies.items.filter((e) => !e.dead && e.type === 'gelee').length, 2);

  const g3 = make();
  const sham = spawn(g3, 'chaman', 300, 0); sham.cd = 0;
  const hurt = spawn(g3, 'brute', 320, 20); hurt.hp = hurt.maxHp * 0.3; hurt.speed = 0;
  g3.attack.update = () => {};
  g3.update(STEP);
  assert.ok(hurt.hp > hurt.maxHp * 0.3);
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

// ---- corps à corps et raretés spéciales ----
const quiet = (g) => { g.attack.update = () => {}; };
const dummy = (g, type, x, y, hp = 900) => { const e = spawn(g, type, x, y); e.speed = 0; e.hp = e.maxHp = hp; return e; };

test('Dagues tournoyantes : blessent au contact en tournant', () => {
  const g = make(); quiet(g);
  g.ranks.dagues_tournoyantes = 2; g.recomputeStats();
  assert.equal(g.stats.daggers, 3);
  const e = dummy(g, 'brute', 46, 0);
  run(g, 1.5);
  assert.ok(e.hp < e.maxHp);
  assert.equal(g.meleeSys.daggers.length, 3);
});

test('Griffes d\'ombre : lacèrent l\'ennemi trop proche, pas celui au loin', () => {
  const g = make(); quiet(g);
  g.ranks.griffes_ombre = 1; g.recomputeStats();
  const near = dummy(g, 'brute', 40, 0), far = dummy(g, 'brute', 200, 0);
  run(g, 0.2);
  assert.ok(near.hp < near.maxHp); assert.equal(far.hp, far.maxHp);
});

test('Tourbillon d\'acier : frappe tout autour et repousse', () => {
  const g = make(); quiet(g);
  g.ranks.tourbillon = 1; g.recomputeStats();
  const es = [[60, 0], [-60, 0], [0, 60], [0, -60]].map(([x, y]) => dummy(g, 'charognard', x, y));
  g.meleeSys.t.spin = 0;
  run(g, 0.1);
  assert.equal(es.filter((e) => e.hp < e.maxHp).length, 4);
  assert.ok(es[0].kx > 0 && es[1].kx < 0, 'repoussés vers l\'extérieur');
});

test('Marteau sismique : zone, étourdissement et gel d\'impact', () => {
  const g = make(); quiet(g);
  g.ranks.marteau_sismique = 1; g.recomputeStats();
  const a = dummy(g, 'charognard', 120, 0), b = dummy(g, 'charognard', 150, 20);
  g.meleeSys.t.hammer = 0;
  g.update(STEP);
  assert.ok(a.hp < a.maxHp && b.hp < b.maxHp);
  assert.ok(a.stunUntil > g.time);
  assert.ok(g.hitStop > 0);
  const t = g.time; g.update(STEP); assert.equal(g.time, t, 'gel d\'impact : le temps s\'arrête un instant');
});

test('Faux du néant (mythique) : fauche le groupe et exécute les blessés', () => {
  const g = make(); quiet(g);
  g.ranks.faux_neant = 1; g.recomputeStats();
  const group = [[100, 0], [110, 25], [90, -25]].map(([x, y]) => dummy(g, 'brute', x, y, 5000));
  const weak = dummy(g, 'brute', 80, 10, 1000); weak.hp = 150;
  const behind = dummy(g, 'brute', -100, 0, 5000);
  g.meleeSys.t.reap = 0;
  g.update(STEP);
  assert.ok(group.every((e) => e.hp < e.maxHp));
  assert.ok(weak.dead, 'exécuté');
  assert.equal(behind.hp, behind.maxHp, 'derrière : épargné');
});

test('Nova de lames (mythique) : une couronne de dagues perçantes', () => {
  const g = make(); quiet(g);
  g.ranks.nova_lames = 1; g.recomputeStats();
  dummy(g, 'brute', 200, 0);
  g.meleeSys.t.nova = 0;
  g.update(STEP);
  assert.equal(g.pProj.items.filter((s) => s.kind === 'dagger').length, 18);
});

test('Estoc fulgurant : chaque 3e tir transperce toute la ligne', () => {
  const g = make();
  g.ranks.estoc = 1; g.recomputeStats();
  const line = [50, 80, 110].map((x) => dummy(g, 'brute', x, 0));
  for (let i = 0; i < 3; i++) g.meleeSys.onShot(g, 0);
  assert.ok(line.every((e) => e.hp < e.maxHp));
});

test('Cartes maudites : un gros bonus contre un vrai prix', () => {
  const g = make();
  g.ranks.lame_maudite = 2; g.recomputeStats();
  assert.equal(g.player.maxHp, B.player.hp - 24);
  assert.ok(Math.abs(g.stats.meleeMult - 2.2) < 1e-9);
  const g2 = make();
  g2.ranks.pacte_sang = 1; g2.recomputeStats();
  assert.ok(g2.stats.damageMult > 1.29 && g2.stats.dmgReduce < 0);
  g2.hurtPlayer(10, 'x');
  assert.equal(g2.player.hp, B.player.hp - 11, 'dégâts reçus augmentés');
});
