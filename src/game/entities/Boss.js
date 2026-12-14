import { BOSSES } from '../data/enemies.js';
import { TAU, clamp } from '../systems/mathutil.js';
import { createEnemy, stepStatus, slowFactor, clampToArena, moveToward, touchPlayer } from './EnemyCommon.js';
import { nextTeleId } from './Hazard.js';

let bossId = 1000000;

export function initBoss(e, x, y, scale, index, def = BOSSES.gardien) {
  Object.assign(e, createEnemy());
  e.id = bossId++;
  e.type = def.id; e.def = def; e.boss = true;
  e.x = x; e.y = y; e.r = def.radius;
  e.maxHp = e.hp = def.hp * (1 + def.hpPerBoss * Math.floor(index / 3)) * scale.hp;
  e.speed = def.speed * scale.speed;
  e.contact = def.contact * scale.dmg;
  e.dmgMult = scale.dmg;
  e.xp = def.xp;
  e.state = 'approach'; e.t = 0; e.ccd = 1;
  e.spin = 0; e.shotT = 0;
}

function chooseAttack(e, g) {
  const def = e.def;
  const names = Object.keys(def.attacks).filter((n) => n !== e.lastAttack);
  const a = names[Math.floor(g.rng() * names.length)];
  const cfg = def.attacks[a];
  const enraged = e.hp < e.maxHp * 0.5;
  const p = g.player;
  e.attack = a; e.lastAttack = a;
  e.state = 'tele'; e.t = 0; e.teleId = nextTeleId();
  e.teleDur = cfg.telegraph * (enraged ? 0.85 : 1);
  e.lock = Math.atan2(p.y - e.y, p.x - e.x);
  if (Math.abs(p.x - e.x) > 2) e.face = p.x > e.x ? 1 : -1;
  const lim = g.arenaHalf - 20;
  const circle = (x, y, r, delay, dmg, src) => g.addHazard({
    kind: 'circle', x: clamp(x, -lim, lim), y: clamp(y, -lim, lim), r, delay, damage: dmg * e.dmgMult, source: `${def.name} — ${src}`,
  });

  switch (a) {
    case 'charge':
      g.addHazard({ kind: 'rect', x: e.x, y: e.y, angle: e.lock, r: cfg.len, w: cfg.width, owner: e });
      break;
    case 'sweep':
      g.addHazard({ kind: 'cone', x: e.x, y: e.y, angle: e.lock, r: cfg.radius, w: cfg.half, delay: e.teleDur, damage: cfg.damage * e.dmgMult, source: `${def.name} — balayage` });
      break;
    case 'rain': {
      const n = cfg.count + (enraged ? 3 : 0);
      for (let i = 0; i < n; i++) {
        const ang = g.rng() * TAU, d = i === 0 ? 0 : g.rng() * cfg.spread;
        circle(p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d, cfg.radius, e.teleDur, cfg.damage, 'pluie de projectiles');
      }
      break;
    }
    case 'nova':
      for (let k = 0; k < 2; k++) {
        const n = cfg.count + k * 4, rad = k ? cfg.r2 : cfg.r1;
        for (let i = 0; i < n; i++) {
          const an = (i / n) * TAU + k * 0.3;
          circle(e.x + Math.cos(an) * rad, e.y + Math.sin(an) * rad, cfg.radius, e.teleDur + k * 0.45, cfg.damage, 'nova');
        }
      }
      break;
    case 'quake':
      for (let l = -(cfg.lines >> 1); l <= cfg.lines >> 1; l++) {
        const an = e.lock + l * cfg.spread;
        for (let j = 0; j < cfg.count; j++) {
          const d = 50 + j * cfg.step;
          circle(e.x + Math.cos(an) * d, e.y + Math.sin(an) * d, cfg.radius, e.teleDur + j * 0.07, cfg.damage, 'séisme');
        }
      }
      break;
    case 'volley':
      g.addHazard({ kind: 'cone', x: e.x, y: e.y, angle: e.lock, r: 210, w: cfg.spread / 2, owner: e });
      break;
    case 'spiral':
    case 'summon':
      g.addHazard({ kind: 'circle', x: e.x, y: e.y, r: e.r + 22, owner: e });
      break;
  }
  g.emit('bossAttack', { attack: a });
}

function release(e, g) {
  const def = e.def, cfg = def.attacks[e.attack];
  e.t = 0;
  if (e.attack === 'charge') { e.state = 'dash'; e.dashHit = false; return; }
  if (e.attack === 'spiral') { e.state = 'channel'; e.shotT = 0; e.spin = e.lock; return; }
  if (e.attack === 'volley') {
    for (let i = 0; i < cfg.count; i++) {
      const a = e.lock + (i / (cfg.count - 1) - 0.5) * cfg.spread;
      g.fireEnemyShot(e.x, e.y, a, cfg.speed, cfg.damage * e.dmgMult, cfg.radius, cfg.life, `${def.name} — salve de pierres`);
    }
  }
  if (e.attack === 'summon') {
    let alive = 0;
    for (const o of g.enemies.items) if (!o.dead && o.tag === 'boss' && !o.boss) alive++;
    const n = Math.min(cfg.count, cfg.max - alive);
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n)) * TAU + g.rng();
      const x = e.x + Math.cos(a) * (e.r + 34), y = e.y + Math.sin(a) * (e.r + 34);
      g.addFx('portal', x, y + 6);
      g.spawner.spawnExtra(cfg.type, x, y, 'boss');
    }
  }
  e.state = 'recover';
}

export function updateBoss(e, g, dt) {
  if (!stepStatus(e, g, dt)) return;
  const def = e.def, p = g.player;
  const dist = Math.hypot(p.x - e.x, p.y - e.y);
  const sp = e.speed * Math.max(slowFactor(e, g), 0.7);
  const enraged = e.hp < e.maxHp * 0.5;

  switch (e.state) {
    case 'approach':
      e.t += dt;
      if (Math.abs(p.x - e.x) > 2) e.face = p.x > e.x ? 1 : -1;
      if (dist > def.approachDist * 0.7) moveToward(e, p.x, p.y, sp, dt);
      touchPlayer(e, g, `${def.name} (contact)`);
      if (dist < def.approachDist || e.t > def.approachMax) chooseAttack(e, g);
      break;
    case 'tele':
      e.t += dt;
      if (e.t >= e.teleDur) release(e, g);
      break;
    case 'dash': {
      const cfg = def.attacks.charge;
      e.t += dt;
      const v = cfg.dashSpeed * (enraged ? 1.15 : 1);
      e.x += Math.cos(e.lock) * v * dt; e.y += Math.sin(e.lock) * v * dt;
      if (!e.dashHit && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r) {
        e.dashHit = true;
        g.hurtPlayer(cfg.damage * e.dmgMult, `${def.name} — charge`);
      }
      if (e.t >= cfg.dashTime) { e.state = 'recover'; e.t = 0; }
      break;
    }
    case 'channel': {
      const cfg = def.attacks.spiral;
      e.t += dt; e.shotT -= dt;
      while (e.shotT <= 0) {
        e.shotT += cfg.every * (enraged ? 0.8 : 1);
        for (let k = 0; k < cfg.arms; k++) {
          g.fireEnemyShot(e.x, e.y, e.spin + (k * TAU) / cfg.arms, cfg.speed, cfg.damage * e.dmgMult, cfg.radius, cfg.life, `${def.name} — spirale`);
        }
      }
      e.spin += cfg.spin * dt;
      if (e.t >= cfg.duration) { e.state = 'recover'; e.t = 0; }
      break;
    }
    case 'recover':
      e.t += dt;
      touchPlayer(e, g, `${def.name} (contact)`);
      if (e.t >= def.recover * (enraged ? 0.8 : 1)) { e.state = 'approach'; e.t = 0; }
      break;
  }
  clampToArena(e, g);
}
