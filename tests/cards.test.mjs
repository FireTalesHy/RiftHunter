import test from 'node:test';
import assert from 'node:assert/strict';
import { drawChoices, eligibleCards, computeStats } from '../src/game/systems/SkillSystem.js';
import { CARDS, CARD_BY_ID } from '../src/game/data/cards.js';
import { BALANCE as B } from '../src/game/config/balance.js';
import { createRng } from '../src/game/systems/mathutil.js';

const save = { bestTime: 9999 };
const favs = B.cards.defaultFavorites;
const ctx = (over = {}) => ({ ranks: {}, level: 10, save, favorites: favs, ...over });

test('trois cartes distinctes et éligibles à chaque tirage', () => {
  const rng = createRng(1);
  for (let i = 0; i < 500; i++) {
    const picks = drawChoices(ctx(), rng);
    assert.equal(picks.length, 3);
    assert.equal(new Set(picks.map((c) => c.id)).size, 3);
  }
});

test('les favorites sortent environ 60 % du temps, les autres restent possibles', () => {
  const rng = createRng(7);
  let fav = 0, total = 0;
  const seenOther = new Set();
  for (let i = 0; i < 20000; i++) {
    for (const c of drawChoices(ctx(), rng)) {
      total++;
      if (favs.includes(c.id)) fav++; else seenOther.add(c.id);
    }
  }
  const share = fav / total;
  assert.ok(share > 0.52 && share < 0.68, `part favorite ${share}`);
  assert.ok(seenOther.size >= 8, 'les non-favorites apparaissent');
});

test('les rangs ne dépassent jamais le maximum et une carte au max n\'est plus proposée', () => {
  const ranks = {};
  for (const c of CARDS) if (!c.fallback) ranks[c.id] = c.maxRank;
  assert.equal(eligibleCards(ctx({ ranks })).length, 0);
  const picks = drawChoices(ctx({ ranks }), createRng(3));
  assert.ok(picks.length >= 1 && picks.every((c) => c.fallback), 'seules les cartes de réserve');
  const ranks2 = { lame_affutee: 5, orbe_gardien: 2 };
  const ids = eligibleCards(ctx({ ranks: ranks2 })).map((c) => c.id);
  assert.ok(!ids.includes('lame_affutee'));
  assert.ok(ids.includes('orbe_gardien'));
});

test('niveau minimum, déblocage, requires et excludes sont respectés', () => {
  const low = eligibleCards(ctx({ level: 1 })).map((c) => c.id);
  assert.ok(!low.includes('souverain_sang') && !low.includes('tempete_acier'));
  const locked = eligibleCards(ctx({ save: { bestTime: 0 } })).map((c) => c.id);
  assert.ok(!locked.includes('saignement') && !locked.includes('echo_spectral'));
  CARD_BY_ID.frappe_vive.requires = ['lame_affutee'];
  CARD_BY_ID.frappe_critique.excludes = ['lame_affutee'];
  try {
    const ids = eligibleCards(ctx()).map((c) => c.id);
    assert.ok(!ids.includes('frappe_vive') && ids.includes('frappe_critique'));
    const ids2 = eligibleCards(ctx({ ranks: { lame_affutee: 1 } })).map((c) => c.id);
    assert.ok(ids2.includes('frappe_vive') && !ids2.includes('frappe_critique'));
  } finally {
    delete CARD_BY_ID.frappe_vive.requires;
    delete CARD_BY_ID.frappe_critique.excludes;
  }
});

test('récompense de boss : rareté minimale respectée', () => {
  const rng = createRng(5);
  for (let i = 0; i < 300; i++) {
    for (const c of drawChoices(ctx(), rng, { minRarity: 'rare' })) assert.notEqual(c.rarity, 'commune');
  }
});

test('statistiques : cumul des rangs et plafonds', () => {
  const s = computeStats({ lame_affutee: 2, peau_de_fer: 5, frappe_critique: 4, tempete_acier: 1 }, { puissance: 3 });
  assert.ok(Math.abs(s.damageMult - (1 + 0.3 + 0.09)) < 1e-9);
  assert.ok(Math.abs(s.dmgReduce - 0.4) < 1e-9);
  assert.equal(s.arrows, 2);
  assert.equal(computeStats({}, {}).arrows, 1);
  assert.equal(computeStats({ fleche_perforante: 3 }, {}).pierce, 3);
  assert.ok(s.critChance <= 0.75);
});

test('raretés spéciales : mythique et maudite apparaissent, rarement, et en récompense de boss', () => {
  const rng = createRng(21);
  const seen = {};
  for (let i = 0; i < 4000; i++) for (const c of drawChoices(ctx({ level: 10, favorites: [] }), rng)) seen[c.rarity] = (seen[c.rarity] || 0) + 1;
  assert.ok(seen.mythique > 0 && seen.maudite > 0, JSON.stringify(seen));
  assert.ok(seen.mythique < seen.legendaire && seen.mythique < seen.commune / 5);
  let bossMyth = 0;
  for (let i = 0; i < 2000; i++) for (const c of drawChoices(ctx({ level: 10 }), rng, { minRarity: 'rare' })) if (c.rarity === 'mythique') bossMyth++;
  assert.ok(bossMyth > 0);
});
