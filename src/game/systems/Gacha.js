import { GACHA, featuredHero, featuredFour } from '../data/meta.js';
import { HEROES, HERO_BY_ID, AWAKEN_MAX } from '../data/heroes.js';
import { RELICS, RELIC_BY_ID, RELIC_MAX } from '../data/relics.js';

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

/** Probabilité d'un 5★ au tirage n° (p5 + 1) depuis le dernier 5★ (pitié douce puis garantie). */
export function rate5(p5) {
  const n = p5 + 1;
  if (n >= GACHA.hardPity) return 1;
  if (n > GACHA.softPity) return Math.min(1, GACHA.rates[5] + (n - GACHA.softPity) * GACHA.softStep);
  return GACHA.rates[5];
}

/** Tire la rareté puis l'objet. Met à jour les compteurs de pitié de `pity`. */
function rollOne(banner, pity, rng, date) {
  let stars;
  const r = rng();
  if (r < rate5(pity.p5)) stars = 5;
  else if (pity.p4 + 1 >= GACHA.pity4 || r < rate5(pity.p5) + GACHA.rates[4]) stars = 4;
  else stars = 3;
  pity.p5 = stars === 5 ? 0 : pity.p5 + 1;
  pity.p4 = stars >= 4 ? 0 : pity.p4 + 1;

  if (stars === 3) return { type: 'relic', id: pick(RELICS.filter((x) => x.stars === 3), rng).id, stars };
  const heroes = HEROES.filter((h) => h.stars === stars && !h.starter);
  const relics = RELICS.filter((x) => x.stars === stars);
  if (banner === 'event' && stars === 5) {
    const feat = featuredHero(date);
    if (pity.guarantee || rng() < GACHA.featuredShare) { pity.guarantee = false; return { type: 'hero', id: feat, stars, featured: true }; }
    pity.guarantee = true;
    const others = [...heroes.filter((h) => h.id !== feat), ...relics];
    const o = pick(others, rng);
    return { type: HERO_BY_ID[o.id] ? 'hero' : 'relic', id: o.id, stars };
  }
  if (banner === 'event' && stars === 4 && rng() < 0.5) return { type: 'hero', id: featuredFour(date), stars, featured: true };
  if (rng() < GACHA.heroShare) return { type: 'hero', id: pick(heroes, rng).id, stars };
  return { type: 'relic', id: pick(relics, rng).id, stars };
}

/** Ajoute un résultat à la collection : nouveau, Éveil / niveau +1, ou conversion en cristaux au-delà du maximum. */
export function grant(save, res) {
  if (res.type === 'hero') {
    const h = save.heroes[res.id];
    if (!h) { save.heroes[res.id] = { awaken: 0 }; res.outcome = 'new'; }
    else if (h.awaken < AWAKEN_MAX) { h.awaken++; res.outcome = 'awaken'; res.level = h.awaken; }
    else { save.crystals += GACHA.dupeCrystals[res.stars]; res.outcome = 'crystals'; res.amount = GACHA.dupeCrystals[res.stars]; }
  } else {
    const l = save.relics[res.id];
    if (!l) { save.relics[res.id] = 1; res.outcome = 'new'; }
    else if (l < RELIC_MAX) { save.relics[res.id] = l + 1; res.outcome = 'level'; res.level = l + 1; }
    else { save.crystals += GACHA.dupeCrystals[res.stars]; res.outcome = 'crystals'; res.amount = GACHA.dupeCrystals[res.stars]; }
  }
  return res;
}

/**
 * Invocation de `count` tirages sur une bannière. Débite les cristaux, applique la pitié et la collection.
 * Renvoie la liste des résultats, ou null si pas assez de cristaux.
 */
export function summon(save, banner, count, rng = Math.random, date = new Date()) {
  const cost = GACHA.cost * count;
  if (save.crystals < cost) return null;
  save.crystals -= cost;
  const pity = save.pity[banner];
  const out = [];
  for (let i = 0; i < count; i++) {
    const res = grant(save, rollOne(banner, pity, rng, date));
    res.name = (res.type === 'hero' ? HERO_BY_ID[res.id] : RELIC_BY_ID[res.id]).name;
    if (res.stars === 5) save.stats.fives++;
    out.push(res);
  }
  save.stats.pulls += count;
  save.history = [...out.map((r) => ({ id: r.id, stars: r.stars, type: r.type })).reverse(), ...save.history].slice(0, 40);
  return out;
}
