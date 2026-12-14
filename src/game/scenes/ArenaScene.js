import { BALANCE as B, xpForLevel } from '../config/balance.js';
import { CARD_BY_ID } from '../data/cards.js';
import { Pool } from '../systems/pool.js';
import { TAU, clamp } from '../systems/mathutil.js';
import { computeStats, drawChoices } from '../systems/SkillSystem.js';
import { AutoAttackSystem } from '../systems/AutoAttackSystem.js';
import { EnemySpawner } from '../systems/EnemySpawner.js';
import { createPlayer } from '../entities/Player.js';
import { createEnemy, initEnemy, updateEnemy } from '../entities/Enemy.js';
import { initBoss } from '../entities/Boss.js';
import { createHazard, initHazard, updateHazard } from '../entities/Hazard.js';
import { createEnemyShot, createPlayerShot, updateEnemyShots, updatePlayerShots } from '../entities/Projectile.js';
import { createDrop, spawnDrop, updateDrops } from '../entities/ExperienceOrb.js';
import { ObstacleField } from '../systems/Obstacles.js';
import { MeleeSystem } from '../systems/MeleeSystem.js';
import { FX_MANIFEST } from '../render/fxManifest.js';
import { BIOME_BY_ID } from '../data/biomes.js';
import { recordRun, addRankXp, runXp, firstRunAvailable } from '../systems/Progress.js';
import { dayKey } from '../data/meta.js';
import { angleDiff } from '../systems/mathutil.js';

const DEG = Math.PI / 180;
const ORB_RADIUS = 54;

/**
 * Simulation du combat. Aucune dépendance au DOM : le rendu, l'audio et l'interface s'abonnent aux événements.
 * États : ready, running, levelup, paused, dead, ended.
 */
export class ArenaScene {
  constructor({ rng = Math.random, save, persist = () => {} } = {}) {
    this.rng = rng;
    this.save = save;
    this.persist = persist;
    this.listeners = {};
    this.state = 'ready';
    this.arenaHalf = B.arena.size / 2;
    this.viewW = 420; this.viewH = 740; this.viewRadius = 380;

    this.enemies = new Pool(createEnemy, B.caps.enemies + 12);
    this.eProj = new Pool(createEnemyShot, B.caps.enemyProjectiles);
    this.pProj = new Pool(createPlayerShot, B.caps.playerProjectiles);
    this.hazards = new Pool(createHazard, B.caps.hazards);
    this.drops = new Pool(createDrop, B.caps.drops);
    this.particles = new Pool(() => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, color: '#fff', size: 2 }), B.caps.particles);
    this.texts = new Pool(() => ({ x: 0, y: 0, text: '', life: 0, color: '#fff', big: false }), B.caps.texts);
    this.slashes = new Pool(() => ({ x: 0, y: 0, angle: 0, range: 0, half: 0, t: 0, dur: 0.18, color: '#fff' }), B.caps.slashes);
    this.attack = new AutoAttackSystem();
    this.obstacles = new ObstacleField();
    this.meleeSys = new MeleeSystem();
    this.reset();
  }

  // ---- événements -------------------------------------------------------
  on(name, fn) { (this.listeners[name] ||= []).push(fn); }
  emit(name, data) { const l = this.listeners[name]; if (l) for (const fn of l) fn(data); }

  get reduced() { return !!this.save.options.reducedFx; }

  // ---- cycle de vie -----------------------------------------------------
  reset() {
    this.time = 0; this.level = 1; this.xp = 0; this.xpNeed = xpForLevel(1);
    this.kills = 0; this.bossKills = 0; this.coins = 0; this.coinsBanked = 0;
    this.ranks = {};
    this.biome = BIOME_BY_ID[this.save.biome] || BIOME_BY_ID.cryptes;
    this.stats = computeStats(this.ranks, this.save.upgrades, this.loadout());
    this.wavesCleared = 0; this.elitesKilled = 0; this.revived = false;
    this.player = createPlayer(this.stats);
    for (const p of [this.enemies, this.eProj, this.pProj, this.hazards, this.drops, this.particles, this.texts, this.slashes]) p.clear();
    this.orbs = [];
    this.echoes = [];
    this.queued = []; // salves différées (Rafale)
    this.fx = []; // effets pixelfx en cours { name, x, y, t, life, angle, scale }
    this.bolts = []; // arcs électriques
    this.rings = []; // ondes (soins, explosions)
    this.hitStop = 0; // gel d'impact (coups lourds)
    this.flashFx = null; // éclair plein écran { color, t, dur }
    this.pending = [];
    this.choices = null; this.choiceMeta = null;
    this.ended = false; this.result = null; this.lastHit = null;
    this.boss = null;
    this.input = { x: 0, y: 0 };
    this.moveMag = 0;
    this.skillCd = 0; this.skillQueued = false;
    this.attack.reset();
    this.meleeSys.reset();
    this.obstacles.reset();
    this.spawner = new EnemySpawner(this);
    this.cam = { x: 0, y: 0, shake: 0 };
  }

  start() {
    this.reset();
    this.state = 'running';
    this.emit('start', {});
  }

  /** Retour au repos (menu) : efface la scène de la partie précédente. */
  toReady() { this.reset(); this.state = 'ready'; }

  pause() { if (this.state === 'running') { this.state = 'paused'; this.emit('pause', {}); } }
  resume() { if (this.state === 'paused') { this.state = 'running'; this.emit('resume', {}); } }

  setMove(x, y) { this.input.x = x; this.input.y = y; }
  useSkill() { if (this.state === 'running') this.skillQueued = true; }

  /** Héros choisi, son Éveil et les reliques équipées (depuis la sauvegarde). */
  loadout() {
    const sv = this.save, hero = sv.hero || 'veilleur';
    return {
      hero, awaken: sv.heroes?.[hero]?.awaken || 0,
      relics: (sv.equipped || []).filter((id) => id && sv.relics?.[id]).map((id) => ({ id, level: sv.relics[id] })),
    };
  }

  // ---- usines utilisées par les entités / systèmes ----------------------
  initEnemy(e, type, x, y, scale, elite) { initEnemy(e, type, x, y, scale, elite); }
  initBoss(e, x, y, scale, index, def) { initBoss(e, x, y, scale, index, def); }

  addHazard(o) {
    const h = this.hazards.get();
    if (h) initHazard(h, o);
    return h;
  }

  fireEnemyShot(x, y, angle, speed, damage, r, life, source) {
    const s = this.eProj.get();
    if (!s) return;
    s.x = x; s.y = y; s.vx = Math.cos(angle) * speed; s.vy = Math.sin(angle) * speed;
    s.damage = damage; s.r = r; s.life = life; s.source = source; s.color = '#ffb347';
    s.chill = /glace|givre/i.test(source) ? 1.1 : 0;
    s.style = /glace|givre/i.test(source) ? 'eice' : /forge|Liane/.test(source) ? 'efire' : /Sorcier/.test(source) ? 'eorb' : /Liche/.test(source) ? 'egreen' : /Colosse/.test(source) ? 'rock' : /carreau/.test(source) ? 'bolt' : 'ball';
  }

  fireWave(angle, dmgMult, speed = 360, range = 220, r = 12) {
    const s = this.pProj.get();
    if (!s) return;
    const p = this.player;
    s.x = p.x; s.y = p.y; s.vx = Math.cos(angle) * speed; s.vy = Math.sin(angle) * speed;
    s.r = r; s.left = range; s.angle = angle; s.hit.length = 0;
    s.kind = 'wave'; s.pierce = 99;
    s.damage = this.stats.baseDamage * this.stats.damageMult * dmgMult;
    this.emit('wave', {});
  }

  fireArrow(x, y, angle, dmgMult) {
    const s = this.pProj.get();
    if (!s) return;
    const A = B.player.arrow, st = this.stats;
    s.x = x + Math.cos(angle) * 8; s.y = y - 2 + Math.sin(angle) * 8;
    s.vx = Math.cos(angle) * A.speed; s.vy = Math.sin(angle) * A.speed;
    s.r = A.radius; s.left = st.baseRange * st.rangeMult + 70; s.angle = angle; s.hit.length = 0;
    s.kind = 'arrow'; s.pierce = st.pierce;
    s.px = s.x; s.py = s.y;
    s.bounces = st.bounces; s.rico = st.ricochets; s.homing = st.homing;
    s.fire = st.burnDps > 0; s.volt = st.chain > 0; s.explode = st.explodeR > 0;
    s.damage = st.baseDamage * st.damageMult * dmgMult;
    s.magic = st.weapon === 'staff';
  }

  /** Attaque de l'arme du héros depuis (x, y) : salve de projectiles ou coup de mêlée. */
  attackAt(x, y, angle, mult = 1) {
    if (this.stats.ranged) this.fireVolley(x, y, angle, mult);
    else this.weaponStrike(x, y, angle, mult);
  }

  /** Coup de l'arme de mêlée (lame, marteau, lance, faux). */
  weaponStrike(x, y, angle, mult = 1) {
    const st = this.stats, w = st.weapon, R = st.baseRange * st.rangeMult, extra = Math.max(0, st.arrows - 1);
    const live = this.enemies.items.filter((e) => !e.dead);
    const inCone = (half) => live.filter((e) => {
      const d = Math.hypot(e.x - x, e.y - y);
      return d < R + e.r && (d < e.r + 6 || Math.abs(angleDiff(Math.atan2(e.y - y, e.x - x), angle)) < half + Math.asin(Math.min(1, e.r / Math.max(d, e.r))));
    }).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    let targets = [];
    if (w === 'blade') {
      targets = inCone(1.15).slice(0, 3 + extra * 2);
      this.addSlash(x, y, angle, R, 1.15, '#ffe066');
      this.addFx('dagger_hit', x + Math.cos(angle) * R * 0.55, y + Math.sin(angle) * R * 0.55, { angle, scale: R / 30 });
    } else if (w === 'scythe') {
      targets = inCone(1.4);
      this.addSlash(x, y, angle, R, 1.4, '#ff5ad1');
      this.addFx('reap', x, y, { angle, scale: R / 150 });
    } else if (w === 'spear') {
      targets = live.filter((e) => {
        const dx = e.x - x, dy = e.y - y, along = dx * Math.cos(angle) + dy * Math.sin(angle);
        return along > -e.r && along < R + e.r && Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle)) < 10 + e.r + extra * 8;
      });
      this.addFx('thrust', x, y - 2, { angle, scale: R / 140 });
    } else if (w === 'hammer') {
      const near = inCone(0.9)[0];
      const cx = near ? near.x : x + Math.cos(angle) * R * 0.7, cy = near ? near.y : y + Math.sin(angle) * R * 0.7;
      const AR = 54 + extra * 14;
      targets = live.filter((e) => Math.hypot(e.x - cx, e.y - cy) < AR + e.r);
      this.addFx('hammer', cx, cy, { scale: AR / 80 });
      this.addRing(cx, cy, AR, '#ffb347');
      this.shake(4);
    }
    for (const e of targets) this.weaponHit(e, mult, Math.atan2(e.y - y, e.x - x) || angle, w === 'hammer' ? 1.6 : 1);
    this.emit(w === 'hammer' ? 'hammer' : 'shoot', {});
  }

  /** Impact d'une arme de mêlée : critique, effets élémentaires, vol de vie. */
  weaponHit(e, mult, angle, knock = 1) {
    if (e.dead) return;
    const st = this.stats;
    const crit = st.critChance > 0 && this.rng() < st.critChance;
    const dmg = st.baseDamage * st.damageMult * st.meleeMult * mult * (crit ? B.player.critMult : 1);
    this.damageEnemy(e, dmg, { crit, angle, knock, effects: true, source: 'arrow', color: '#ffe9a8' });
    if (crit) this.addFx('crit', e.x, e.y + 6, { angle });
    if (st.chain > 0) this.chainLightning(e, dmg * Math.max(0.4, st.chainDmg), st.chain);
    if (st.explodeR > 0) this.explode(e.x, e.y, st.explodeR, dmg * st.explodeDmg, e);
    if (st.lifesteal > 0) this.heal(st.lifesteal, false);
  }

  /** Une salve complète : éventail de flèches vers `angle`, plus les flèches des directions bonus. */
  fireVolley(x, y, angle, dmgMult) {
    const st = this.stats, A = B.player.arrow;
    const n = st.arrows, spread = (A.spreadDeg * Math.PI) / 180;
    for (let i = 0; i < n; i++) this.fireArrow(x, y, angle + (i - (n - 1) / 2) * spread, dmgMult);
    const extra = st.dirsExtra;
    if (extra > 0) {
      const slots = extra >= 7 ? 8 : extra >= 3 ? 4 : 2; // 2 = avant/arrière, 4 = croix, 8 = étoile
      for (let k = 1; k < slots; k++) this.fireArrow(x, y, angle + (k * TAU) / slots, dmgMult * A.extraDirMult);
    }
    this.emit('shoot', {});
  }

  addSlash(x, y, angle, range, half, color) {
    const s = this.slashes.get();
    if (!s) return;
    s.x = x; s.y = y; s.angle = angle; s.range = range; s.half = half; s.t = 0; s.color = color;
  }

  /** Effet visuel pixelfx (voir render/fxManifest.js). Les effets secondaires sont coupés en mode allégé. */
  addFx(name, x, y, o = {}) {
    const m = FX_MANIFEST[name];
    if (!m || (this.reduced && !o.essential)) return;
    if (this.fx.length >= 120) this.fx.shift();
    this.fx.push({ name, x, y, t: 0, life: m.n / m.fps, angle: o.angle || 0, scale: o.scale || 1, scaleY: o.scaleY || 1 });
  }

  /** Ralentit le héros (givre). */
  chill(sec) { this.player.chillUntil = Math.max(this.player.chillUntil || 0, this.time + sec); }

  shake(v) { if (!this.reduced) this.cam.shake = Math.max(this.cam.shake, v); }
  screenFlash(color, dur) { if (!this.reduced) this.flashFx = { color, t: 0, dur }; }

  /** Dague projetée (Nova de lames) : perce, tourne sur elle-même. */
  fireDagger(x, y, angle, dmgMult) {
    const s = this.pProj.get();
    if (!s) return;
    s.x = x; s.y = y; s.vx = Math.cos(angle) * 420; s.vy = Math.sin(angle) * 420;
    s.r = 7; s.left = 300; s.angle = angle; s.hit.length = 0;
    s.kind = 'dagger'; s.pierce = 99;
    s.damage = this.stats.baseDamage * this.stats.damageMult * this.stats.meleeMult * dmgMult;
  }

  addBolt(points) { if (this.bolts.length < 30) this.bolts.push({ pts: points, t: 0, seed: Math.floor(this.rng() * 1000) }); }
  addRing(x, y, r, color) { if (this.rings.length < 30) this.rings.push({ x, y, r, color, t: 0, dur: 0.35 }); }

  /** Arc électrique qui saute d'ennemi en ennemi depuis `from`. */
  chainLightning(from, dmg, jumps) {
    const done = [from.id], pts = [[from.x, from.y]];
    let cur = from;
    for (let j = 0; j < jumps; j++) {
      let best = null, bd = 120;
      for (const e of this.enemies.items) {
        if (e.dead || done.includes(e.id)) continue;
        const d = Math.hypot(e.x - cur.x, e.y - cur.y);
        if (d < bd) { bd = d; best = e; }
      }
      if (!best) break;
      done.push(best.id); pts.push([best.x, best.y]);
      this.damageEnemy(best, dmg, { angle: Math.atan2(best.y - cur.y, best.x - cur.x), knock: 0.2, source: 'zap' });
      this.addFx('zap', best.x, best.y);
      cur = best;
    }
    if (pts.length > 1) { this.addBolt(pts); this.emit('zap', {}); }
  }

  /** Explosion de zone (flèches explosives). */
  explode(x, y, r, dmg, exclude = null) {
    for (const e of this.enemies.items) {
      if (e.dead || e === exclude) continue;
      if (Math.hypot(e.x - x, e.y - y) < r + e.r) this.damageEnemy(e, dmg, { angle: Math.atan2(e.y - y, e.x - x), knock: 0.7, source: 'boom' });
    }
    this.addFx('boom', x, y + 8, { scale: r / 55 });
    this.emit('boom', {});
  }

  addEcho(x, y, angle) { this.echoes.push({ t: 0.3, x, y, angle }); }

  burst(x, y, color, n, speed = 80) {
    const count = this.reduced ? Math.ceil(n * 0.3) : n;
    for (let i = 0; i < count; i++) {
      const q = this.particles.get();
      if (!q) return;
      const a = this.rng() * TAU, v = speed * (0.4 + this.rng() * 0.8);
      q.x = x; q.y = y; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v;
      q.max = q.life = 0.25 + this.rng() * 0.3; q.color = color; q.size = 1 + Math.floor(this.rng() * 2);
    }
  }

  text(x, y, str, color = '#fff', big = false) {
    const t = this.texts.get();
    if (!t) return;
    t.x = x + (this.rng() - 0.5) * 8; t.y = y - 10; t.text = str; t.color = color; t.big = big; t.life = 0.7;
  }

  // ---- dégâts, soins ----------------------------------------------------
  hitTargets(targets, angle, mult, knock) {
    const s = this.stats;
    for (const e of targets) {
      const crit = s.critChance > 0 && this.rng() < s.critChance;
      const dmg = s.baseDamage * s.damageMult * mult * (crit ? B.player.critMult : 1);
      this.damageEnemy(e, dmg, { crit, angle: Math.atan2(e.y - this.player.y, e.x - this.player.x) || angle, knock: knock ? 1 : 0.5, effects: true, source: 'arrow' });
    }
  }

  damageEnemy(e, amount, opts = {}) {
    if (e.dead) return;
    const s = this.stats;
    e.hp -= amount;
    e.flash = 0.1;
    if (!opts.dot) {
      this.text(e.x, e.y - e.r, String(Math.max(1, Math.round(amount))), opts.crit ? '#ffd84a' : opts.color || '#ffffff', !!opts.crit || amount >= 60);
      this.burst(e.x, e.y, opts.crit ? '#ffd84a' : '#ffffff', opts.crit ? 6 : 3, 90);
    }
    if (opts.knock) {
      const k = (B.player.knockback * opts.knock * (e.boss ? 0.08 : 1)) / (e.elite ? 1.6 : 1);
      e.kx += Math.cos(opts.angle || 0) * k;
      e.ky += Math.sin(opts.angle || 0) * k;
    }
    if (opts.effects) {
      if (s.slowChance > 0 && this.rng() < s.slowChance) {
        e.slowUntil = this.time + 2;
        e.slowAmt = e.boss ? Math.min(s.slowAmt, 0.3) : s.slowAmt;
      }
      if (s.burnDps > 0 && opts.source === 'arrow') {
        e.burnUntil = this.time + 3;
        e.burnDps = Math.max(e.burnDps, s.baseDamage * s.damageMult * s.burnDps);
      }
      if (s.bleedDps > 0) {
        e.bleedUntil = this.time + 3;
        e.bleedDps = s.baseDamage * s.damageMult * s.bleedDps;
      }
    }
    if (!opts.dot) this.emit('hit', { crit: !!opts.crit });
    if (e.hp <= 0) this.killEnemy(e);
  }

  killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    this.kills++;
    this.spawner.onKill(e);
    if (e.elite) this.elitesKilled++;
    if (e.def.deathBlast) { const d = e.def.deathBlast; this.addHazard({ kind: 'circle', x: e.x, y: e.y, r: d.radius, delay: d.delay, damage: d.damage * e.dmgMult, source: `${e.def.name} — ${d.name}` }); }
    if (e.def.split && !e.exploded) { // la gelée se divise
      this.addFx('poof', e.x, e.y + 8);
      for (let i = 0; i < e.def.split.count; i++) {
        const a = this.rng() * TAU;
        const c = this.spawner.spawnExtra(e.def.split.type, e.x + Math.cos(a) * 10, e.y + Math.sin(a) * 10, e.tag);
        if (c) { c.kx = Math.cos(a) * 160; c.ky = Math.sin(a) * 160; }
      }
    }
    if (this.time < e.burnUntil && this.stats.burnDps > 0) { // le feu se propage aux voisins
      for (const o of this.enemies.items) {
        if (o.dead || o === e || Math.hypot(o.x - e.x, o.y - e.y) > 55) continue;
        o.burnUntil = this.time + 3; o.burnDps = Math.max(o.burnDps, e.burnDps);
      }
    }
    if (e.boss) { this.addFx('boss_out', e.x, e.y, { essential: true }); this.cam.shake = this.reduced ? 0 : 10; }
    else if (!e.def.split && !e.exploded) this.addFx('death', e.x, e.y + e.r * 0.6, { scale: Math.max(0.7, e.r / 9) });
    spawnDrop(this, 'xp', e.x, e.y, e.xp);
    const L = B.loot;
    if (e.boss) {
      this.boss = null;
      this.bossKills++;
      this.bossReward(e);
    } else if (e.elite) {
      for (let i = 0; i < L.eliteCoins; i++) spawnDrop(this, 'coin', e.x, e.y, 1);
    } else if (this.rng() < L.coinChance) {
      spawnDrop(this, 'coin', e.x, e.y, 1);
    }
    if (!e.boss && this.rng() < L.heartChance) spawnDrop(this, 'heart', e.x, e.y, L.heartHeal);
    this.healFromKill();
    this.burst(e.x, e.y, e.boss ? '#ffb347' : '#8a6bd6', e.boss ? 30 : 8, e.boss ? 160 : 100);
    this.emit('kill', { boss: e.boss });
  }

  healFromKill() {
    const s = this.stats, p = this.player;
    if (s.killHeal <= 0) return;
    if (this.time - p.healWindow >= 1) { p.healWindow = this.time; p.healInWindow = 0; }
    const amt = Math.min(s.killHeal, s.healCap - p.healInWindow);
    if (amt > 0) { p.healInWindow += amt; this.heal(amt, false); }
  }

  bossReward(e) {
    const p = this.player;
    this.heal(p.maxHp * B.boss.healRatio, true);
    for (let i = 0; i < B.boss.coins; i++) spawnDrop(this, 'coin', e.x, e.y, 1);
    this.pending.push({ minRarity: B.boss.minRarity, boss: true });
    this.emit('bossDown', {});
    // Récompense reçue : on met à l'abri les pièces déjà ramassées (jamais deux fois).
    this.bank();
    this.persist(this.save);
  }

  heal(amount, show = true) {
    const p = this.player;
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + amount);
    if (show && p.hp - before >= 1) this.text(p.x, p.y - 12, `+${Math.round(p.hp - before)}`, '#6fe08a', false);
  }

  hurtPlayer(amount, source) {
    const p = this.player;
    if (this.state !== 'running' || this.ended || p.invuln > 0) return false;
    const dmg = Math.max(1, Math.round(amount * (1 - this.stats.dmgReduce)));
    p.hp -= dmg;
    p.invuln = B.player.invuln;
    p.flash = 0.15;
    this.addFx('hurt', p.x, p.y - 4, { essential: true });
    this.lastHit = source;
    this.cam.shake = this.reduced ? 0 : Math.max(this.cam.shake, 6);
    this.text(p.x, p.y - 14, `-${dmg}`, '#ff5a5a', true);
    this.burst(p.x, p.y, '#ff5a5a', 8, 110);
    this.emit('hurt', { dmg, source });
    if (p.hp <= 0 && this.stats.revive > 0 && !this.revived) { // Plume de phénix
      this.revived = true; p.hp = Math.round(p.maxHp * 0.5); p.invuln = 2;
      this.addFx('mythic', p.x, p.y + 6, { essential: true }); this.screenFlash('#ffb347', 0.5);
      this.text(p.x, p.y - 24, 'RÉSURRECTION', '#ffb347', true);
      this.emit('revive', {});
    }
    if (p.hp <= 0) { p.hp = 0; this.endRun('death'); }
    return true;
  }

  addXp(v) {
    this.xp += v * this.stats.xpMult;
    let up = false;
    while (this.xp >= this.xpNeed) {
      this.xp -= this.xpNeed;
      this.level++; up = true;
      this.xpNeed = xpForLevel(this.level);
      this.pending.push({ minRarity: 'commune', boss: false });
    }
    if (up && this.player) this.addFx('level_up', this.player.x, this.player.y + 12, { essential: true });
  }

  addCoin(v) { this.coins += v * this.stats.coinMult; }

  // ---- cartes -----------------------------------------------------------
  flushChoices() {
    if (this.state !== 'running' || !this.pending.length) return;
    const meta = this.pending.shift();
    this.choiceMeta = meta;
    this.choices = drawChoices(
      { ranks: this.ranks, level: this.level, save: this.save, favorites: this.save.favorites, weapon: this.stats.weapon },
      this.rng,
      { minRarity: meta.minRarity },
    );
    this.state = 'levelup';
    this.emit('levelup', { choices: this.choices, meta });
    if (this.choices.some((c) => c.rarity === 'mythique')) this.emit('mythicCard', {});
    else if (this.choices.some((c) => c.rarity === 'maudite')) this.emit('cursedCard', {});
  }

  recomputeStats() {
    const next = computeStats(this.ranks, this.save.upgrades, this.loadout());
    const p = this.player;
    const diff = next.maxHp - p.maxHp;
    p.maxHp = next.maxHp;
    if (diff > 0) p.hp += diff;
    p.hp = Math.min(p.hp, p.maxHp);
    this.stats = next;
  }

  /** Applique la carte choisie. Un seul choix possible par proposition. */
  chooseCard(id) {
    if (this.state !== 'levelup' || !this.choices) return false;
    const card = this.choices.find((c) => c.id === id);
    if (!card) return false;
    if (card.instant) {
      if (card.instant.healRatio) this.heal(this.player.maxHp * card.instant.healRatio, true);
      if (card.instant.coins) this.addCoin(card.instant.coins);
    } else {
      this.ranks[id] = (this.ranks[id] || 0) + 1;
      this.recomputeStats();
      if (card.healOnPick) this.heal(card.healOnPick, true);
      if (card.rarity === 'mythique') { this.addFx('mythic', this.player.x, this.player.y + 6, { essential: true }); this.screenFlash('#ffe066', 0.4); this.shake(6); }
      if (card.rarity === 'maudite') { this.addFx('cursed', this.player.x, this.player.y, { essential: true }); this.screenFlash('#ff3b5c', 0.4); }
    }
    this.choices = null;
    this.choiceMeta = null;
    this.state = 'running';
    this.emit('pick', { id });
    return true;
  }

  // ---- fin de partie ----------------------------------------------------
  /** Crédite les pièces ramassées pas encore mises à l'abri. Idempotent. */
  bank(extra = 0) {
    const credit = Math.floor(this.coins + extra) - this.coinsBanked;
    if (credit > 0) {
      this.save.coins += credit;
      this.coinsBanked += credit;
    }
  }

  endRun(reason) {
    if (this.ended) return this.result;
    this.ended = true;
    const S = B.score, R = B.rewards;
    const bonus = Math.floor((this.time / 60) * R.coinsPerMinute) + this.bossKills * R.coinsPerBoss;
    const before = this.coinsBanked;
    this.bank(bonus);
    const score = Math.floor(this.time * S.perSecond + this.kills * S.perKill + this.bossKills * S.perBoss + this.level * S.perLevel);
    const sv = this.save;
    this.result = {
      reason, time: this.time, level: this.level, kills: this.kills, bossKills: this.bossKills,
      round: this.spawner.round, wave: this.spawner.wave,
      coins: Math.floor(this.coins), bonus, coinsEarned: this.coinsBanked, creditedNow: this.coinsBanked - before,
      score, cause: reason === 'death' ? this.lastHit : null,
      newBestTime: this.time > sv.bestTime, newBestLevel: this.level > sv.bestLevel, newBestScore: score > sv.bestScore,
    };
    let crystals = Math.floor((this.wavesCleared * 5 + this.bossKills * 40 + Math.floor(this.kills / 20)) * this.biome.mult * this.stats.crystalMult);
    const firstBonus = !!sv.rank && crystals > 0 && firstRunAvailable(sv);
    if (firstBonus) { crystals *= 2; sv.firstRun = dayKey(); }
    sv.crystals = (sv.crystals || 0) + crystals;
    Object.assign(this.result, { crystals, firstBonus, wavesCleared: this.wavesCleared, elites: this.elitesKilled, biome: this.biome.id, hero: this.stats.hero });
    if (sv.stats) recordRun(sv, this.result, this.biome.id);
    if (sv.rank) this.result.rank = addRankXp(sv, runXp(this.result));
    sv.bestTime = Math.max(sv.bestTime, this.time);
    sv.bestLevel = Math.max(sv.bestLevel, this.level);
    sv.bestScore = Math.max(sv.bestScore, score);
    sv.totalRuns++;
    sv.totalKills += this.kills;
    this.state = reason === 'death' ? 'dead' : 'ended';
    this.persist(sv);
    this.emit(reason === 'death' ? 'death' : 'abandon', this.result);
    return this.result;
  }

  abandon() { if (this.state === 'running' || this.state === 'paused' || this.state === 'levelup') this.endRun('abandon'); }

  // ---- simulation -------------------------------------------------------
  update(dt) {
    if (this.state !== 'running') return;
    if (this.flashFx) { this.flashFx.t += dt; if (this.flashFx.t >= this.flashFx.dur) this.flashFx = null; }
    if (this.hitStop > 0) { this.hitStop -= dt; return; } // gel d'impact
    this.time += dt;
    const p = this.player, P = B.player;

    // déplacement : direction normalisée, vitesse constante
    let ix = this.input.x, iy = this.input.y;
    const mag = Math.min(1, Math.hypot(ix, iy));
    this.moveMag = mag;
    p.moving = mag > P.moveThreshold;
    if (p.moving) {
      const l = Math.hypot(ix, iy);
      ix /= l; iy /= l;
      const chill = this.time < p.chillUntil ? 0.6 : 1;
      p.x += ix * this.stats.speed * chill * dt;
      p.y += iy * this.stats.speed * chill * dt;
      p.facing = Math.atan2(iy, ix);
    }
    this.obstacles.update(dt);
    this.obstacles.resolve(p, p.r);
    { const h = this.arenaHalf - p.r; p.x = clamp(p.x, -h, h); p.y = clamp(p.y, -h, h); }
    p.invuln = Math.max(0, p.invuln - dt);
    p.flash = Math.max(0, p.flash - dt);

    this.attack.update(this, dt, mag);
    this.updateSkill(dt);
    this.meleeSys.update(this, dt);
    this.updateOrbs();
    this.updateEchoes(dt);
    this.spawner.update(dt);

    const list = this.enemies.items;
    for (let i = 0; i < list.length; i++) if (!list[i].dead) updateEnemy(list[i], this, dt);
    this.separateEnemies();
    { const h = this.arenaHalf;
      for (const e of list) {
        if (e.dead || e.def.ghost) continue;
        this.obstacles.resolve(e, e.r);
        e.x = clamp(e.x, -h + e.r, h - e.r); e.y = clamp(e.y, -h + e.r, h - e.r);
      } }
    this.enemies.sweep((e) => !e.dead);
    if (this.boss && this.boss.dead) this.boss = null;

    this.hazards.sweep((h) => updateHazard(h, this, dt));
    updateEnemyShots(this, dt);
    updatePlayerShots(this, dt);
    updateDrops(this, dt);
    this.updateFx(dt);

    // caméra
    const c = this.cam, k = Math.min(1, dt * 10);
    c.x += (p.x - c.x) * k; c.y += (p.y - c.y) * k;
    c.shake = Math.max(0, c.shake - dt * 30);

    this.flushChoices();
  }

  updateSkill(dt) {
    this.skillCd = Math.max(0, this.skillCd - dt);
    if (!this.skillQueued) return;
    this.skillQueued = false;
    if (this.skillCd > 0) return;
    const S = B.player.skill, p = this.player;
    let angle = p.facing, best = Infinity;
    for (const e of this.enemies.items) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < S.range && d < best) { best = d; angle = Math.atan2(e.y - p.y, e.x - p.x); }
    }
    this.skillCd = S.cooldown;
    p.facing = angle;
    this.fireWave(angle, S.damageMult, S.speed, S.range, S.radius);
    this.emit('skill', {});
  }

  updateOrbs() {
    const s = this.stats, p = this.player, n = s.orbCount;
    while (this.orbs.length < n) this.orbs.push({ x: 0, y: 0, r: 8 });
    this.orbs.length = n;
    for (let i = 0; i < n; i++) {
      const a = this.time * s.orbSpeed + (i * TAU) / n;
      const o = this.orbs[i];
      o.x = p.x + Math.cos(a) * ORB_RADIUS;
      o.y = p.y + Math.sin(a) * ORB_RADIUS;
      for (const e of this.enemies.items) {
        if (e.dead || this.time < e.orbHit) continue;
        if (Math.hypot(e.x - o.x, e.y - o.y) < o.r + e.r) {
          e.orbHit = this.time + 0.5;
          this.damageEnemy(e, s.orbDmg * s.damageMult, { angle: Math.atan2(e.y - p.y, e.x - p.x), knock: 0.5, source: 'orb' });
        }
      }
    }
  }

  updateEchoes(dt) {
    for (let i = this.queued.length - 1; i >= 0; i--) {
      const q = this.queued[i];
      q.t -= dt;
      if (q.t > 0) continue;
      this.queued.splice(i, 1);
      this.attackAt(this.player.x, this.player.y, q.angle, 1);
    }
    for (let i = this.echoes.length - 1; i >= 0; i--) {
      const ec = this.echoes[i];
      ec.t -= dt;
      if (ec.t > 0) continue;
      this.echoes.splice(i, 1);
      this.attackAt(ec.x, ec.y, ec.angle, 0.7);
    }
  }

  separateEnemies() {
    const a = this.enemies.items;
    for (let i = 0; i < a.length; i++) {
      const e = a[i];
      if (e.dead) continue;
      for (let j = i + 1; j < a.length; j++) {
        const f = a[j];
        if (f.dead) continue;
        const dx = f.x - e.x, dy = f.y - e.y;
        const min = (e.r + f.r) * 0.85;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy) || 1e-6;
        if (d >= min) continue;
        const push = (min - d) * 0.5;
        const wi = e.boss ? 0.1 : 1, wf = f.boss ? 0.1 : 1;
        e.x -= (dx / d) * push * wi; e.y -= (dy / d) * push * wi;
        f.x += (dx / d) * push * wf; f.y += (dy / d) * push * wf;
      }
    }
  }

  updateFx(dt) {
    this.particles.sweep((q) => {
      q.life -= dt;
      if (q.life <= 0) return false;
      q.x += q.vx * dt; q.y += q.vy * dt;
      const k = Math.exp(-4 * dt); q.vx *= k; q.vy *= k;
      return true;
    });
    this.texts.sweep((t) => { t.life -= dt; t.y -= 26 * dt; return t.life > 0; });
    this.slashes.sweep((s) => { s.t += dt; return s.t < s.dur; });
    for (const arr of [this.fx, this.bolts, this.rings]) {
      for (let i = arr.length - 1; i >= 0; i--) {
        const f = arr[i];
        f.t += dt;
        if (f.t >= (f.life ?? f.dur ?? 0.18)) arr.splice(i, 1);
      }
    }
  }

  /** Score et durée courants (pour l'interface). */
  get hpRatio() { return this.player.hp / this.player.maxHp; }
}
