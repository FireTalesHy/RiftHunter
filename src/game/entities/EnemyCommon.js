import { clamp } from '../systems/mathutil.js';

export function createEnemy() {
  return {
    id: 0, type: '', def: null, boss: false, elite: false, dead: false,
    x: 0, y: 0, r: 8, hp: 1, maxHp: 1, speed: 1, contact: 0, xp: 1, dmgMult: 1,
    state: 'move', t: 0, cd: 0, ccd: 0, face: 1, flash: 0, atk: 0, kx: 0, ky: 0,
    slowUntil: 0, slowAmt: 0, bleedUntil: 0, bleedDps: 0, bleedAcc: 0, orbHit: 0,
    burnUntil: 0, burnDps: 0, burnAcc: 0, tag: '', exploded: false, dagHit: 0, stunUntil: 0,
    aim: 0, teleId: 0, teleDur: 0, attack: '', lastAttack: '', lock: 0, dashHit: false,
  };
}

/** Statuts, recharges et recul. Renvoie false si l'ennemi est mort pendant l'étape. */
export function stepStatus(e, g, dt) {
  e.flash = Math.max(0, e.flash - dt);
  e.atk = Math.max(0, e.atk - dt);
  e.cd = Math.max(0, e.cd - dt);
  e.ccd = Math.max(0, e.ccd - dt);
  if (e.bleedUntil > g.time) {
    e.bleedAcc += dt;
    while (e.bleedAcc >= 0.5) {
      e.bleedAcc -= 0.5;
      g.damageEnemy(e, e.bleedDps * 0.5, { dot: true });
      if (e.dead) return false;
    }
  }
  if (e.burnUntil > g.time) {
    e.burnAcc += dt;
    while (e.burnAcc >= 0.5) {
      e.burnAcc -= 0.5;
      g.damageEnemy(e, e.burnDps * 0.5, { dot: true, burn: true });
      if (e.dead) return false;
    }
  }
  e.x += e.kx * dt; e.y += e.ky * dt;
  const k = Math.exp(-9 * dt);
  e.kx *= k; e.ky *= k;
  return true;
}

export const slowFactor = (e, g) => (g.time < e.slowUntil ? 1 - e.slowAmt : 1);

export function clampToArena(e, g) {
  const h = g.arenaHalf - e.r;
  e.x = clamp(e.x, -h, h);
  e.y = clamp(e.y, -h, h);
}

export function moveToward(e, tx, ty, speed, dt) {
  const dx = tx - e.x, dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1e-6;
  e.x += (dx / d) * speed * dt;
  e.y += (dy / d) * speed * dt;
}

/** Contact avec le héros : dégâts puis recharge individuelle. */
export function touchPlayer(e, g, source) {
  const p = g.player;
  if (e.contact > 0 && e.ccd <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r + 1) {
    e.ccd = 0.8;
    e.atk = 0.15;
    if (g.hurtPlayer(e.contact, source) && e.def.chill) g.chill(e.def.chill);
  }
}
