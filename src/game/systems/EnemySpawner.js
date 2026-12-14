import { BALANCE as B } from '../config/balance.js';
import { TAU, clamp } from './mathutil.js';
import { roundScale, composeWave, groupSize, spawnGap, enemyCap, bossDef } from './DifficultyDirector.js';
import { LAYOUTS, BOSS_LAYOUT } from '../data/layouts.js';

const R = B.rounds;

/**
 * Manches de 5 vagues puis un boss. Chaque vague a un effectif fixe annoncé ; la suivante ne commence
 * qu'une fois tous ses ennemis vaincus. Entre deux vagues, pause et déplacement des obstacles.
 * Phases : 'break' (vers next = 'wave' | 'boss'), 'wave', 'boss'.
 */
export class EnemySpawner {
  constructor(g) {
    this.g = g;
    this.round = 1; this.wave = 0; this.bossesSpawned = 0;
    this.portals = []; this.queue = [];
    this.waveTotal = 0; this.waveSpawned = 0; this.waveKilled = 0;
    this.bossEnemy = null;
    this.planRound();
    g.obstacles.setLayout(this.layoutFor(1), 0);
    this.startBreak('wave', R.firstBreak, false);
  }

  get key() { return `${this.round}-${this.wave}`; }
  layoutFor(wave) { return LAYOUTS[(wave - 1) % LAYOUTS.length]; }

  planRound() {
    this.plan = [];
    for (let w = 1; w <= R.waves; w++) this.plan.push(composeWave(this.round, w, this.g.rng, this.g.biome));
    this.roundTotal = this.plan.reduce((a, l) => a + l.length, 0);
    this.roundSpawned = 0; this.roundKilled = 0;
  }

  startBreak(next, dur = R.breakTime, move = true) {
    this.phase = 'break'; this.next = next; this.timer = dur;
    if (move) this.g.obstacles.setLayout(next === 'boss' ? BOSS_LAYOUT : this.layoutFor(this.wave + 1), Math.min(R.moveTime, dur));
    this.g.emit('waveBreak', { next, round: this.round, wave: this.wave + 1 });
  }

  startWave() {
    this.wave++;
    this.phase = 'wave';
    this.queue = this.plan[this.wave - 1].slice();
    this.waveTotal = this.queue.length; this.waveSpawned = 0; this.waveKilled = 0;
    this.gap = 0.2;
    this.g.emit('waveStart', { round: this.round, wave: this.wave, total: this.waveTotal, roundTotal: this.roundTotal });
  }

  startBoss() {
    this.phase = 'boss';
    const def = bossDef(this.bossesSpawned, this.g.biome);
    const pt = this.findPoint(190, 250);
    this.g.addFx('boss_in', pt.x, pt.y, { essential: true });
    this.portals.push({ t: R.bossDelay, x: pt.x, y: pt.y, boss: def });
    this.g.emit('boss', { name: def.name });
  }

  /** Outil de test / démo : saute directement au boss de la manche. */
  skipToBoss() {
    this.queue.length = 0; this.portals.length = 0;
    this.wave = R.waves;
    this.startBreak('boss', 1);
  }

  /** Point libre à distance du héros, dans l'arène et hors des obstacles. */
  findPoint(min, max) {
    const g = this.g, p = g.player, lim = g.arenaHalf - 30;
    for (let i = 0; i < 20; i++) {
      const a = g.rng() * TAU, d = min + g.rng() * (max - min);
      const x = clamp(p.x + Math.cos(a) * d, -lim, lim), y = clamp(p.y + Math.sin(a) * d, -lim, lim);
      if (Math.hypot(x - p.x, y - p.y) < min * 0.6) continue;
      if (g.obstacles.hit(x, y, 26)) continue;
      return { x, y };
    }
    return { x: p.x > 0 ? -lim : lim, y: p.y > 0 ? -lim : lim };
  }

  spawnEnemy(type, x, y, elite, tag) {
    const g = this.g, e = g.enemies.get();
    if (!e) return null;
    g.initEnemy(e, type, x, y, roundScale(this.round, Math.max(1, this.wave), this.g.biome), elite);
    e.tag = tag;
    if (tag === this.key) { this.waveSpawned++; this.roundSpawned++; }
    return e;
  }

  /** Apparition immédiate hors vague planifiée (division d'une gelée, invocation du boss). */
  spawnExtra(type, x, y, tag) {
    if (tag === this.key) { this.waveTotal++; this.roundTotal++; }
    return this.spawnEnemy(type, x, y, false, tag);
  }

  onKill(e) {
    if (e.tag === this.key && !e.boss) { this.waveKilled++; this.roundKilled++; }
  }

  /** État affiché par l'interface. */
  get counter() {
    return {
      round: this.round, wave: this.wave, waves: R.waves, phase: this.phase, next: this.next,
      breakLeft: this.phase === 'break' ? Math.max(0, this.timer) : 0,
      waveTotal: this.waveTotal, waveSpawned: this.waveSpawned, waveKilled: this.waveKilled,
      waveLeft: this.waveTotal - this.waveKilled,
      roundTotal: this.roundTotal, roundSpawned: this.roundSpawned, roundKilled: this.roundKilled,
    };
  }

  update(dt) {
    const g = this.g;
    // portails : l'ennemi sort quand le portail est ouvert
    for (let i = this.portals.length - 1; i >= 0; i--) {
      const q = this.portals[i];
      q.t -= dt;
      if (q.t > 0) continue;
      this.portals.splice(i, 1);
      if (q.boss) {
        const e = g.enemies.get();
        if (!e) continue;
        g.initBoss(e, q.x, q.y, roundScale(this.round, R.waves, this.g.biome), this.bossesSpawned, q.boss);
        e.tag = 'boss';
        g.boss = e; this.bossEnemy = e;
        this.bossesSpawned++;
      } else this.spawnEnemy(q.type, q.x, q.y, q.elite, q.tag);
    }

    if (this.phase === 'break') {
      this.timer -= dt;
      if (this.timer <= 0) { if (this.next === 'boss') this.startBoss(); else this.startWave(); }
      return;
    }

    if (this.phase === 'wave') {
      this.gap -= dt;
      if (this.gap <= 0 && this.queue.length) {
        const room = enemyCap(g.reduced) - g.enemies.length - this.portals.length;
        if (room > 0) {
          const n = Math.min(room, groupSize(this.round, this.wave), this.queue.length);
          const c = this.findPoint(250, 380);
          g.addFx('portal', c.x, c.y + 6, { essential: true });
          for (let i = 0; i < n; i++) {
            const q = this.queue.shift();
            const a = g.rng() * TAU, d = i === 0 ? 0 : 14 + g.rng() * 16;
            this.portals.push({ t: R.portalDelay, x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, type: q.type, elite: q.elite, tag: this.key });
          }
          this.gap = spawnGap(this.round, this.wave);
        } else this.gap = 0.3;
      }
      if (!this.queue.length && !this.portals.length && this.waveKilled >= this.waveTotal) {
        g.wavesCleared = (g.wavesCleared || 0) + 1;
        g.emit('waveClear', { round: this.round, wave: this.wave });
        this.startBreak(this.wave < R.waves ? 'wave' : 'boss');
      }
      return;
    }

    // boss : la manche se termine quand il tombe
    if (this.bossEnemy && this.bossEnemy.dead && !this.portals.length) {
      for (const e of g.enemies.items) if (!e.dead && !e.boss) g.killEnemy(e); // les invocations se dissipent
      this.bossEnemy = null;
      g.emit('roundClear', { round: this.round });
      this.round++; this.wave = 0;
      this.planRound();
      this.startBreak('wave', R.breakTime + 1);
    }
  }
}
