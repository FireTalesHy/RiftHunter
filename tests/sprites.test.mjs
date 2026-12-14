import test from 'node:test';
import assert from 'node:assert/strict';
import { SPRITE_DEFS, PALETTE, expandRows } from '../src/game/render/spriteDefs.js';
import { ENEMIES, BOSSES } from '../src/game/data/enemies.js';

test('chaque sprite est rectangulaire et n\'utilise que des couleurs de la palette', () => {
  for (const [name, def] of Object.entries(SPRITE_DEFS)) {
    const rows = expandRows(def);
    const w = rows[0].length;
    for (const r of rows) {
      assert.equal(r.length, w, `${name} : largeur de ligne incohérente`);
      for (const ch of r) assert.ok(ch === '.' || PALETTE[ch], `${name} : caractère inconnu ${ch}`);
    }
  }
});

import { readFileSync, existsSync } from 'node:fs';
import { HEROES } from '../src/game/data/heroes.js';
test('chaque ennemi, boss et héros a un sprite HD (ou de secours)', () => {
  const man = JSON.parse(readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
  for (const e of [...Object.values(ENEMIES), ...Object.values(BOSSES), ...HEROES]) {
    assert.ok(man[e.sprite] || SPRITE_DEFS[e.sprite], e.id);
    if (man[e.sprite]) assert.ok(existsSync(new URL(`../assets/sprites/${man[e.sprite].file}`, import.meta.url)), man[e.sprite].file);
  }
  for (const n of ['player', 'gem', 'coin', 'heart']) assert.ok(SPRITE_DEFS[n]);
});
