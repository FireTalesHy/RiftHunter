import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSave, defaultSave, loadSave, persistSave, SAVE_KEY } from '../src/game/systems/SaveSystem.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) }; };

test('données absentes, corrompues ou d\'un autre schéma : valeurs par défaut', () => {
  for (const bad of [null, undefined, 42, 'x', [], {}, { v: 99 }, { v: 1, coins: 'beaucoup' }]) {
    const s = validateSave(bad);
    assert.equal(typeof s.coins, 'number');
    assert.equal(s.favorites.length, 4);
  }
  const st = mem();
  st.setItem(SAVE_KEY, '{pas du json');
  assert.deepEqual(loadSave(st), defaultSave());
});

test('validation : bornes, identifiants inconnus, limite de favorites', () => {
  const s = validateSave({
    v: 1, bestTime: -5, bestLevel: 0, coins: 1e20, upgrades: { vigueur: 99, inconnue: 3 },
    favorites: ['lame_affutee', 'lame_affutee', 'nope', 'reserve_soin', 'orbe_gardien', 'frappe_vive', 'gel_runique', 'peau_de_fer', 'lame_longue'],
    options: { sound: false, reducedFx: 'oui' },
  });
  assert.equal(s.bestTime, 0);
  assert.equal(s.bestLevel, 1);
  assert.ok(s.coins <= 1e9);
  assert.equal(s.upgrades.vigueur, 8);
  assert.ok(!('inconnue' in s.upgrades));
  assert.equal(s.favorites.length, 5);
  assert.deepEqual(s.favorites.slice(0, 2), ['lame_affutee', 'orbe_gardien']);
  assert.equal(s.options.sound, false);
  assert.equal(s.options.reducedFx, false);
});

test('aller-retour de sauvegarde', () => {
  const st = mem();
  const s = defaultSave();
  s.bestTime = 321; s.coins = 77; s.favorites = ['frappe_vive'];
  assert.ok(persistSave(s, st));
  const l = loadSave(st);
  assert.equal(l.bestTime, 321); assert.equal(l.coins, 77); assert.deepEqual(l.favorites, ['frappe_vive']);
});

test('stockage indisponible : pas de plantage', () => {
  const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  assert.deepEqual(loadSave(broken), defaultSave());
  assert.equal(persistSave(defaultSave(), broken), false);
});
