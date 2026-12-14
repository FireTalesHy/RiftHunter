import { BALANCE as B } from '../config/balance.js';

export function createPlayer(stats) {
  return {
    x: 0, y: 0,
    r: B.player.radius,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    facing: 0, // radians ; 0 = vers la droite
    moving: false,
    invuln: 0,
    flash: 0,
    healWindow: 0, // fenêtre glissante du plafond de soin (Souverain du sang)
    healInWindow: 0,
    chillUntil: 0,
  };
}
