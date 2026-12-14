import { WAVES } from '../data/waves.js';
import { TAU, clamp } from './mathutil.js';
import { enemyScale, spawnInterval, groupSize, pickEnemyType, eliteChance, enemyCap, bossTime } from './DifficultyDirector.js';

export class EnemySpawner {
  constructor(g) {
    this.g = g;
    this.timer = 1.0;
    this.nextWave = WAVES.first;
    this.waveIndex = 0;
    this.bossesSpawned = 0;
  }

  /** Point d'apparition hors écran, ramené dans l'arène. */
  edgePoint(angle, extra = 0) {
    const g = this.g, p = g.player;
    const d = g.viewRadius + 30 + extra;
    const lim = g.arenaHalf - 12;
    return { x: clamp(p.x + Math.cos(angle) * d, -lim, lim), y: clamp(p.y + Math.sin(angle) * d, -lim, lim) };
  }

  spawnOne(type, x, y, allowElite = true) {
    const g = this.g;
    if (g.enemies.length >= enemyCap(g.reduced)) return null;
    const e = g.enemies.get();
    if (!e) return null;
    const elite = allowElite && type !== 'charognard' && g.rng() < eliteChance(g.time);
    g.initEnemy(e, type, x, y, enemyScale(g.time), elite);
    return e;
  }

  spawnBoss() {
    const g = this.g;
    const e = g.enemies.get();
    if (!e) return;
    const pt = this.edgePoint(g.rng() * TAU, 40);
    g.initBoss(e, pt.x, pt.y, enemyScale(g.time), this.bossesSpawned);
    g.boss = e;
    this.bossesSpawned++;
    g.emit('boss', { name: 'Gardien du Rift' });
  }

  spawnWave() {
    const g = this.g;
    const pattern = WAVES.patterns[this.waveIndex++ % WAVES.patterns.length];
    const n = WAVES.count(g.time);
    const base = g.rng() * TAU;
    for (let i = 0; i < n; i++) {
      const type = WAVES.types[Math.floor(g.rng() * WAVES.types.length)];
      let pt;
      if (pattern === 'ring') pt = this.edgePoint(base + (i / n) * TAU, 10);
      else if (pattern === 'line') {
        const c = this.edgePoint(base, 10);
        const off = (i - (n - 1) / 2) * 26;
        const lim = g.arenaHalf - 12;
        pt = { x: clamp(c.x + Math.cos(base + Math.PI / 2) * off, -lim, lim), y: clamp(c.y + Math.sin(base + Math.PI / 2) * off, -lim, lim) };
      } else pt = this.edgePoint(base + (g.rng() - 0.5) * 0.5, g.rng() * 40);
      this.spawnOne(type, pt.x, pt.y, false);
    }
    g.emit('spawnWave', { pattern });
  }

  update(dt) {
    const g = this.g, t = g.time;
    if (!g.boss && t >= bossTime(this.bossesSpawned)) this.spawnBoss();
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer += spawnInterval(t) * (g.boss ? 2 : 1);
      const n = groupSize(t);
      for (let i = 0; i < n; i++) {
        const pt = this.edgePoint(g.rng() * TAU, g.rng() * 40);
        this.spawnOne(pickEnemyType(t, g.rng), pt.x, pt.y);
      }
    }
    if (t >= this.nextWave) {
      this.nextWave += WAVES.every;
      this.spawnWave();
    }
  }
}
