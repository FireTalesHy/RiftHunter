import { BALANCE as B } from '../config/balance.js';
import { CARDS, CARD_BY_ID, RARITIES, isUnlocked } from '../data/cards.js';
import { UPGRADE_BY_ID } from '../data/upgrades.js';
import { HERO_BY_ID, RANGED, awakenStats } from '../data/heroes.js';
import { RELIC_BY_ID } from '../data/relics.js';

/**
 * Statistiques du héros : héros choisi (+ Éveil), reliques équipées, rangs de cartes et améliorations permanentes.
 * loadout : { hero, awaken, relics: [{ id, level }] }
 */
export function computeStats(ranks = {}, perm = {}, loadout = {}) {
  const sum = {};
  const acc = (o) => { for (const k in o) sum[k] = (sum[k] || 0) + o[k]; };
  for (const id in ranks) {
    const c = CARD_BY_ID[id];
    if (c && ranks[id] > 0) acc(c.stats(ranks[id]));
  }
  for (const id in perm) {
    const u = UPGRADE_BY_ID[id];
    if (u && perm[id] > 0) acc(u.stats(perm[id]));
  }
  const hero = HERO_BY_ID[loadout.hero] || HERO_BY_ID.veilleur;
  acc(hero.passive.stats);
  acc(awakenStats(loadout.awaken || 0));
  for (const r of loadout.relics || []) { const d = RELIC_BY_ID[r.id]; if (d) acc(d.stats(r.level || 1)); }
  const g = (k) => sum[k] || 0;
  const P = B.player;
  const H = hero.base;
  return {
    hero: hero.id, weapon: hero.weapon, ranged: RANGED.has(hero.weapon),
    baseDamage: H.damage, interval: H.interval, baseRange: H.range,
    lifesteal: g('lifesteal'), revive: g('revive'), crystalMult: 1 + g('crystalAdd'),
    damageMult: 1 + g('dmgAdd'),
    atkSpeedMult: Math.min(3, 1 + g('atkAdd')),
    rangeMult: 1 + g('rangeAdd'),
    arrows: 1 + g('arrowsAdd'),
    pierce: P.arrow.pierce + g('pierceAdd'),
    dirsExtra: g('dirsExtra'),
    burstChance: Math.min(0.8, g('burstChance')),
    burnDps: g('burnDps'),
    chain: g('chain'), chainDmg: g('chainDmg'),
    bounces: g('bounces'), ricochets: g('ricochets'),
    explodeR: g('explodeR'), explodeDmg: g('explodeDmg'),
    homing: g('homing'),
    meleeMult: 1 + g('meleeAdd'),
    daggers: g('daggers'), daggerDmg: g('daggerDmg'),
    clawDmg: g('clawDmg'), clawCd: g('clawCd'), clawRange: g('clawRange'),
    thrustEvery: g('thrustEvery'), thrustDmg: g('thrustDmg'), thrustLen: g('thrustLen'),
    spinDmg: g('spinDmg'), spinEvery: g('spinEvery'), spinR: g('spinR'),
    hammerDmg: g('hammerDmg'), hammerEvery: g('hammerEvery'), hammerR: g('hammerR'),
    flurryDmg: g('flurryDmg'),
    reapDmg: g('reapDmg'), reapEvery: g('reapEvery'), reapR: g('reapR'), reapHalf: g('reapHalf'),
    novaCount: g('novaCount'), novaDmg: g('novaDmg'), novaEvery: g('novaEvery'),
    waveEvery: g('waveEvery'),
    waveDmg: g('waveDmg'),
    critChance: Math.min(0.75, g('critAdd')),
    bleedDps: g('bleedDps'),
    slowChance: g('slowChance'),
    slowAmt: g('slowAmt'),
    dmgReduce: Math.max(-0.5, Math.min(0.6, g('reduceAdd'))),
    maxHp: Math.max(30, Math.round(H.hp * (1 + g('hpPct')) + g('hpAdd'))),
    speed: H.speed * (1 + g('speedAdd')),
    orbCount: g('orbCount'),
    orbDmg: g('orbDmg'),
    orbSpeed: g('orbSpeed'),
    echoEvery: g('echoEvery'),
    pickupRadius: P.pickupRadius * (1 + g('pickupAdd')),
    killHeal: g('killHeal'),
    healCap: g('healCap'),
    xpMult: 1 + g('xpAdd'),
    coinMult: 1 + g('coinAdd'),
  };
}

export function eligibleCards(ctx, minRarity = 'commune') {
  const minOrder = RARITIES[minRarity].order;
  const ranks = ctx.ranks || {};
  return CARDS.filter((c) => {
    if (c.fallback) return false;
    if ((ranks[c.id] || 0) >= c.maxRank) return false; // rang max atteint / carte sans rang déjà acquise
    if (!isUnlocked(c, ctx.save)) return false;
    if (ctx.level < c.minLevel) return false;
    if (RARITIES[c.rarity].order < minOrder) return false;
    if (c.requires && !c.requires.every((id) => (ranks[id] || 0) > 0)) return false;
    if (c.excludes && c.excludes.some((id) => (ranks[id] || 0) > 0)) return false;
    if (c.ranged && ctx.weapon && !RANGED.has(ctx.weapon)) return false; // cartes de flèches : héros à distance
    return true;
  });
}

function weightedPick(list, rng) {
  let total = 0;
  const ws = list.map((c) => {
    const w = (B.cards.rarityWeights[c.rarity] || 1) * (c.baseWeight || 1);
    total += w;
    return w;
  });
  let r = rng() * total;
  for (let i = 0; i < list.length; i++) {
    r -= ws[i];
    if (r < 0) return i;
  }
  return list.length - 1;
}

/**
 * Tire des cartes distinctes. Pour chaque emplacement : favoriteShare de chances de viser les favorites
 * éligibles, sinon les autres ; si le groupe visé est vide, on prend l'autre. Complète avec les cartes de réserve.
 * ctx: { ranks, level, save, favorites:Iterable<string> }
 */
export function drawChoices(ctx, rng, opts = {}) {
  const count = opts.count ?? B.cards.choices;
  const share = opts.favoriteShare ?? B.cards.favoriteShare;
  const favs = new Set(ctx.favorites || []);
  const pool = eligibleCards(ctx, opts.minRarity || 'commune');
  let favPool = pool.filter((c) => favs.has(c.id));
  let otherPool = pool.filter((c) => !favs.has(c.id));
  const picks = [];
  for (let slot = 0; slot < count; slot++) {
    if (!favPool.length && !otherPool.length) break;
    let from = rng() < share ? favPool : otherPool;
    if (!from.length) from = from === favPool ? otherPool : favPool;
    const i = weightedPick(from, rng);
    const card = from[i];
    from.splice(i, 1);
    picks.push(card);
  }
  // Cartes de réserve : garantissent au moins un choix utilisable, jamais de doublon.
  for (const c of CARDS) {
    if (picks.length >= count) break;
    if (c.fallback) picks.push(c);
  }
  return picks;
}

export function describeCard(card, ranks = {}) {
  const next = (ranks[card.id] || 0) + 1;
  return { rank: next, text: card.desc(next) };
}
