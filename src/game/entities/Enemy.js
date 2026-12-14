import { ENEMIES } from '../data/enemies.js';
import { createEnemy, stepStatus, slowFactor, clampToArena, moveToward, touchPlayer } from './EnemyCommon.js';
import { nextTeleId } from './Hazard.js';
import { updateBoss } from './Boss.js';

export { createEnemy };
let nextId = 1;

export function initEnemy(e, type, x, y, scale, elite = false) {
  const def = ENEMIES[type];
  Object.assign(e, createEnemy());
  e.id = nextId++;
  e.type = type; e.def = def; e.elite = elite;
  e.x = x; e.y = y;
  e.r = def.radius * (elite ? 1.2 : 1);
  e.maxHp = e.hp = def.hp * scale.hp * (elite ? 3 : 1);
  e.speed = def.speed * scale.speed;
  e.contact = def.contact * scale.dmg * (elite ? 1.25 : 1);
  e.dmgMult = scale.dmg * (elite ? 1.25 : 1);
  e.xp = def.xp * (elite ? 3 : 1);
  e.cd = 0.8 + Math.random() * 0.8; // décale les premières attaques
}

export function updateEnemy(e, g, dt) {
  if (e.boss) return updateBoss(e, g, dt);
  if (!stepStatus(e, g, dt)) return;
  if (g.time < e.stunUntil) { e.state = e.state === 'dash' ? 'move' : e.state; clampToArena(e, g); return; } // étourdi
  const p = g.player, def = e.def;
  const dx = p.x - e.x, dy = p.y - e.y;
  const dist = Math.hypot(dx, dy) || 1e-6;
  const ang = Math.atan2(dy, dx);
  if (Math.abs(dx) > 2) e.face = dx > 0 ? 1 : -1;
  const sp = e.speed * slowFactor(e, g);

  switch (def.behavior) {
    case 'chase':
      moveToward(e, p.x, p.y, sp, dt);
      touchPlayer(e, g, `${def.name} (contact)`);
      if (def.trail) { // traînée de lave
        e.t += dt;
        if (e.t >= def.trail.every) {
          e.t = 0;
          g.addHazard({ kind: 'circle', x: e.x, y: e.y, r: def.trail.radius, delay: def.trail.delay, damage: def.trail.damage * e.dmgMult, source: `${def.name} — flaque de lave` });
        }
      }
      break;

    case 'ranged':
    case 'caster': {
      const cfg = def.shoot || def.cast;
      if (e.state === 'tele') {
        e.t += dt;
        if (e.t >= cfg.telegraph) {
          if (def.behavior === 'ranged') {
            g.fireEnemyShot(e.x, e.y, e.aim, cfg.speed, cfg.damage * e.dmgMult, cfg.radius, cfg.life, `${def.name} — carreau`);
          } else {
            for (let i = 0; i < cfg.count; i++) {
              const a = e.aim + (i / (cfg.count - 1) - 0.5) * cfg.spread;
              g.fireEnemyShot(e.x, e.y, a, cfg.speed, cfg.damage * e.dmgMult, cfg.radius, cfg.life, `${def.name} — salve`);
            }
          }
          e.state = 'move';
          e.cd = cfg.interval;
        }
        break;
      }
      if (dist > def.keep[1]) moveToward(e, p.x, p.y, sp, dt);
      else if (dist < def.keep[0]) moveToward(e, e.x - dx, e.y - dy, sp, dt);
      if (e.cd <= 0 && dist < def.range) {
        e.state = 'tele'; e.t = 0; e.aim = ang; e.teleId = nextTeleId();
        if (def.behavior === 'ranged') g.addHazard({ kind: 'line', x: e.x, y: e.y, angle: ang, r: def.range * 0.9, w: 6, owner: e });
        else g.addHazard({ kind: 'cone', x: e.x, y: e.y, angle: ang, r: 190, w: cfg.spread / 2, owner: e });
      }
      break;
    }

    case 'brute': {
      const s = def.slam;
      if (e.state === 'tele') {
        e.t += dt;
        if (e.t >= s.telegraph) { e.state = 'move'; e.cd = s.interval; }
        break;
      }
      moveToward(e, p.x, p.y, sp, dt);
      touchPlayer(e, g, `${def.name} (contact)`);
      if (e.cd <= 0 && dist < s.trigger) {
        e.state = 'tele'; e.t = 0; e.aim = ang; e.teleId = nextTeleId();
        g.addHazard({
          kind: 'cone', x: e.x, y: e.y, angle: ang, r: s.radius, w: s.half,
          delay: s.telegraph, damage: s.damage * e.dmgMult, source: `${def.name} — attaque de zone`,
        });
      }
      break;
    }

    case 'bomber': { // fonce sur le héros, s'arrête, clignote puis explose
      const f = def.fuse;
      if (e.state === 'tele') {
        e.t += dt;
        if (e.t >= f.telegraph) {
          e.exploded = true;
          if (Math.hypot(p.x - e.x, p.y - e.y) < f.radius + p.r) g.hurtPlayer(f.damage * e.dmgMult, `${def.name} — explosion`);
          g.addFx('boom', e.x, e.y + 8, { scale: 1.15 });
          g.cam.shake = Math.max(g.cam.shake, 4);
          g.killEnemy(e);
        }
        break;
      }
      moveToward(e, p.x, p.y, sp, dt);
      if (dist < f.trigger) {
        e.state = 'tele'; e.t = 0; e.teleId = nextTeleId();
        g.addHazard({ kind: 'circle', x: e.x, y: e.y, r: f.radius, delay: f.telegraph + 0.05, damage: 1, owner: e });
      }
      break;
    }

    case 'charger': { // se place, vise, puis charge en ligne droite
      const c = def.dash;
      if (e.state === 'tele') {
        e.t += dt;
        if (e.t >= c.telegraph) { e.state = 'dash'; e.t = 0; e.dashHit = false; }
        break;
      }
      if (e.state === 'dash') {
        e.t += dt;
        e.x += Math.cos(e.aim) * c.speed * dt; e.y += Math.sin(e.aim) * c.speed * dt;
        if (!e.dashHit && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r + 2) {
          e.dashHit = true;
          g.hurtPlayer(c.damage * e.dmgMult, `${def.name} — charge`);
        }
        if (e.t >= c.time) { e.state = 'move'; e.cd = c.interval; }
        break;
      }
      moveToward(e, p.x, p.y, sp, dt);
      touchPlayer(e, g, `${def.name} (contact)`);
      if (e.cd <= 0 && dist < c.trigger) {
        e.state = 'tele'; e.t = 0; e.aim = ang; e.teleId = nextTeleId();
        g.addHazard({ kind: 'rect', x: e.x, y: e.y, angle: ang, r: c.len, w: c.width, owner: e });
      }
      break;
    }

    case 'healer': { // reste à distance et soigne ses alliés
      const hcfg = def.heal;
      if (dist > def.keep[1]) moveToward(e, p.x, p.y, sp, dt);
      else if (dist < def.keep[0]) moveToward(e, e.x - dx, e.y - dy, sp, dt);
      if (e.cd <= 0) {
        e.cd = hcfg.interval;
        let healed = 0;
        for (const o of g.enemies.items) {
          if (o.dead || o === e || o.hp >= o.maxHp) continue;
          if (Math.hypot(o.x - e.x, o.y - e.y) > hcfg.radius) continue;
          o.hp = Math.min(o.maxHp, o.hp + o.maxHp * hcfg.ratio);
          g.text(o.x, o.y - o.r, '+', '#6fe08a');
          healed++;
        }
        if (healed) { g.addRing(e.x, e.y, hcfg.radius, '#6fe08a'); e.atk = 0.3; }
      }
      break;
    }
  }
  clampToArena(e, g);
}
