import test from 'node:test';
import assert from 'node:assert/strict';
import { enemyScale, spawnInterval, groupSize, phaseAt, enemyWeights, bossTime, pickEnemyType } from '../src/game/systems/DifficultyDirector.js';
import { createRng } from '../src/game/systems/mathutil.js';

test('la difficulté augmente progressivement, sans à-coup', () => {
  let prev = enemyScale(0), prevI = spawnInterval(0);
  for (let t = 1; t <= 1800; t++) {
    const s = enemyScale(t), i = spawnInterval(t);
    assert.ok(s.hp >= prev.hp && s.dmg >= prev.dmg && s.speed >= prev.speed);
    assert.ok(s.hp - prev.hp < 0.01, 'pas de saut brutal');
    assert.ok(i <= prevI);
    prev = s; prevI = i;
  }
  assert.ok(groupSize(900) > groupSize(0));
});

test('phases et types d\'ennemis conformes au cahier', () => {
  assert.deepEqual([0, 119, 120, 299, 300, 479, 480, 719, 720].map(phaseAt), [0, 0, 1, 1, 2, 2, 3, 3, 4]);
  const w0 = enemyWeights(60);
  assert.ok(!w0.traqueur && !w0.arbaletrier && !w0.sorcier);
  assert.ok(enemyWeights(150).traqueur > 0 && enemyWeights(150).arbaletrier > 0);
  assert.ok(enemyWeights(400).sorcier > 0);
  const rng = createRng(2);
  for (let i = 0; i < 200; i++) assert.ok(pickEnemyType(30, rng) === 'charognard');
});

test('boss récurrent toutes les 4 min 30', () => {
  assert.equal(bossTime(0), 270);
  assert.equal(bossTime(1), 540);
});
