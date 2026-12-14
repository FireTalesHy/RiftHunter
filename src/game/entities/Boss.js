import { BOSS } from '../data/enemies.js';
import { TAU, clamp } from '../systems/mathutil.js';
import { createEnemy, stepStatus, slowFactor, clampToArena, moveToward, touchPlayer } from './EnemyCommon.js';
import { nextTeleId } from './Hazard.js';

let bossId = 1000000;

export function initBoss(e, x, y, scale, index) {
  Object.assign(e, createEnemy());
  e.id = bossId++;
  e.type = 'gardien'; e.def = BOSS; e.boss = true;
  e.x = x; e.y = y; e.r = BOSS.radius;
  e.maxHp = e.hp = BOSS.hp * (1 + BOSS.hpPerBoss * index) * scale.hp;
  e.speed = BOSS.speed * scale.speed;
  e.contact = BOSS.contact * scale.dmg;
  e.dmgMult = scale.dmg;
  e.xp = BOSS.xp;
  e.state = 'approach'; e.t = 0; e.ccd = 1;
}

function chooseAttack(e, g) {
  const names = Object.keys(BOSS.attacks).filter((n) => n !== e.lastAttack);
  const a = names[Math.floor(g.rng() * names.length)];
  const cfg = BOSS.attacks[a];
  const enraged = e.hp < e.maxHp * 0.5;
  const p = g.player;
  e.attack = a; e.lastAttack = a;
  e.state = 'tele'; e.t = 0; e.teleId = nextTeleId();
  e.teleDur = cfg.telegraph * (enraged ? 0.85 : 1);
  e.lock = Math.atan2(p.y - e.y, p.x - e.x);
  if (Math.abs(p.x - e.x) > 2) e.face = p.x > e.x ? 1 : -1;
  if (a === 'charge') {
    g.addHazard({ kind: 'rect', x: e.x, y: e.y, angle: e.lock, r: cfg.len, w: cfg.width, owner: e });
  } else if (a === 'sweep') {
    g.addHazard({ kind: 'cone', x: e.x, y: e.y, angle: e.lock, r: cfg.radius, w: cfg.half, delay: e.teleDur, damage: cfg.damage * e.dmgMult, source: `${BOSS.name} — balayage` });
  } else {
    const n = cfg.count + (enraged ? 3 : 0);
    const lim = g.arenaHalf - cfg.radius;
    for (let i = 0; i < n; i++) {
      const ang = g.rng() * TAU;
      const d = i === 0 ? 0 : g.rng() * cfg.spread;
      g.addHazard({
        kind: 'circle', x: clamp(p.x + Math.cos(ang) * d, -lim, lim), y: clamp(p.y + Math.sin(ang) * d, -lim, lim),
        r: cfg.radius, delay: e.teleDur, damage: cfg.damage * e.dmgMult, source: `${BOSS.name} — pluie de projectiles`,
      });
    }
  }
  g.emit('bossAttack', { attack: a });
}

export function updateBoss(e, g, dt) {
  if (!stepStatus(e, g, dt)) return;
  const p = g.player;
  const dist = Math.hypot(p.x - e.x, p.y - e.y);
  const sp = e.speed * Math.max(slowFactor(e, g), 0.7);
  const enraged = e.hp < e.maxHp * 0.5;

  switch (e.state) {
    case 'approach':
      e.t += dt;
      if (Math.abs(p.x - e.x) > 2) e.face = p.x > e.x ? 1 : -1;
      moveToward(e, p.x, p.y, sp, dt);
      touchPlayer(e, g, `${BOSS.name} (contact)`);
      if (dist < BOSS.approachDist || e.t > BOSS.approachMax) chooseAttack(e, g);
      break;
    case 'tele':
      e.t += dt;
      if (e.t >= e.teleDur) {
        e.t = 0;
        e.state = e.attack === 'charge' ? 'dash' : 'recover';
        e.dashHit = false;
      }
      break;
    case 'dash': {
      const cfg = BOSS.attacks.charge;
      e.t += dt;
      const v = cfg.dashSpeed * (enraged ? 1.15 : 1);
      e.x += Math.cos(e.lock) * v * dt; e.y += Math.sin(e.lock) * v * dt;
      if (!e.dashHit && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r) {
        e.dashHit = true;
        g.hurtPlayer(cfg.damage * e.dmgMult, `${BOSS.name} — charge`);
      }
      if (e.t >= cfg.dashTime) { e.state = 'recover'; e.t = 0; }
      break;
    }
    case 'recover':
      e.t += dt;
      touchPlayer(e, g, `${BOSS.name} (contact)`);
      if (e.t >= BOSS.recover * (enraged ? 0.8 : 1)) { e.state = 'approach'; e.t = 0; }
      break;
  }
  clampToArena(e, g);
}

