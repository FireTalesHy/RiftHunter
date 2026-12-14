import test from 'node:test';
import assert from 'node:assert/strict';
import { roundScale, waveSize, waveWeights, composeWave, eliteCount, bossDef } from '../src/game/systems/DifficultyDirector.js';
import { createRng } from '../src/game/systems/mathutil.js';
import { BALANCE as B } from '../src/game/config/balance.js';
import { LAYOUTS, BOSS_LAYOUT, OBSTACLE_COUNT } from '../src/game/data/layouts.js';

test('la difficulté augmente avec la manche et la vague', () => {
  let prev = roundScale(1, 1);
  for (let r = 1; r <= 6; r++) for (let w = 1; w <= 5; w++) {
    const s = roundScale(r, w);
    assert.ok(s.hp >= prev.hp - 0.25 || w === 1, 'progression');
    prev = s;
  }
  assert.ok(roundScale(3, 1).hp > roundScale(1, 5).hp);
  assert.ok(waveSize(1, 5) > waveSize(1, 1));
  assert.ok(waveSize(2, 1) > waveSize(1, 1));
});

test('composition exacte : le nombre annoncé est le nombre produit', () => {
  const rng = createRng(4);
  for (let r = 1; r <= 4; r++) for (let w = 1; w <= B.rounds.waves; w++) {
    const list = composeWave(r, w, rng);
    assert.equal(list.length, waveSize(r, w), `manche ${r} vague ${w}`);
    const types = new Set(list.map((x) => x.type));
    for (const t of types) assert.ok(waveWeights(r, w)[t] > 0, `${t} autorisé`);
    assert.equal(list.filter((x) => x.elite).length, eliteCount(r, w));
  }
});

test('nouveaux ennemis introduits progressivement', () => {
  assert.deepEqual(Object.keys(waveWeights(1, 1)), ['charognard']);
  assert.ok(waveWeights(1, 3).kamikaze > 0);
  assert.ok(waveWeights(1, 4).scindeur > 0);
  assert.ok(waveWeights(1, 5).chargeur > 0);
  assert.ok(!waveWeights(1, 5).spectre && waveWeights(2, 3).spectre > 0 && waveWeights(2, 2).chaman > 0);
});

test('boss en rotation : Gardien, Liche, Colosse', () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => bossDef(i).id), ['gardien', 'liche', 'colosse', 'gardien']);
});

test('dispositions d\'obstacles : 5 vagues, centre toujours dégagé', () => {
  assert.equal(LAYOUTS.length, 5);
  for (const L of [...LAYOUTS, BOSS_LAYOUT]) {
    for (let t = 0; t < 30; t += 0.5) {
      for (let i = 0; i < OBSTACLE_COUNT; i++) {
        const o = L.at(i, t);
        if (o.w <= 0) continue;
        const dx = Math.max(0, Math.abs(o.x) - o.w / 2), dy = Math.max(0, Math.abs(o.y) - o.h / 2);
        assert.ok(Math.hypot(dx, dy) > 140, `${L.name} bloc ${i} trop près du centre`);
        assert.ok(Math.abs(o.x) + o.w / 2 < B.arena.size / 2 && Math.abs(o.y) + o.h / 2 < B.arena.size / 2, `${L.name} dans l'arène`);
      }
    }
  }
});
