import { h } from '../dom.js';
import { portrait, stars, screenHead, currencyBar } from '../ui.js';
import { BANNERS, GACHA, featuredHero, featuredFour } from '../../game/data/meta.js';
import { HERO_BY_ID, WEAPON_LABEL } from '../../game/data/heroes.js';
import { RELIC_BY_ID } from '../../game/data/relics.js';
import { summon } from '../../game/systems/Gacha.js';

const OUTCOME = (r) => (r.outcome === 'new' ? 'NOUVEAU' : r.outcome === 'awaken' ? `Éveil ${r.level}` : r.outcome === 'level' ? `Niv. ${r.level}` : `+${r.amount} 💎`);

/** Carte d'un résultat d'invocation. */
function resultCard(r, i = 0) {
  const hero = r.type === 'hero' ? HERO_BY_ID[r.id] : null;
  const relic = r.type === 'relic' ? RELIC_BY_ID[r.id] : null;
  return h('div', { class: `pull-card s${r.stars} ${r.outcome === 'new' ? 'is-new' : ''}`, style: `--i:${i}` },
    h('div', { class: 'pc-glow' }),
    hero ? portrait(hero.sprite, 78) : h('span', { class: 'relic-ic', text: relic.icon }),
    stars(r.stars),
    h('strong', { class: 'pc-name', text: r.name }),
    h('span', { class: 'pc-kind', text: hero ? `Héros · ${WEAPON_LABEL[hero.weapon]}` : 'Relique' }),
    h('span', { class: 'pc-out', text: OUTCOME(r) }));
}

/** Séquence animée : portail, étoile filante de la couleur de la meilleure rareté, puis révélation. */
function playSummon(app, results, onDone) {
  const best = Math.max(...results.map((r) => r.stars));
  const ov = h('div', { class: `summon-anim best${best}` });
  const stage = h('div', { class: 'sa-stage' },
    h('div', { class: 'sa-portal' }, h('i'), h('i'), h('i')),
    h('div', { class: 'sa-star' }),
    h('div', { class: 'sa-flash' }));
  const skip = h('button', { class: 'g-chip sa-skip', onclick: () => reveal(true) }, 'Passer ›');
  ov.append(stage, skip);
  app.screenRoot.append(ov);
  app.audio.play(best === 5 ? 'mythic' : best === 4 ? 'levelup' : 'pick');
  let revealed = false;
  const timer = setTimeout(() => reveal(false), best === 5 ? 2600 : 1900);
  function reveal(fast) {
    if (revealed) return;
    revealed = true; clearTimeout(timer);
    stage.remove(); skip.remove();
    ov.classList.add('revealing');
    const grid = h('div', { class: `sa-results n${results.length} ${fast ? 'fast' : ''}` }, results.map((r, i) => resultCard(r, i)));
    ov.append(h('h3', { class: 'sa-title', text: results.length > 1 ? `Invocation ×${results.length}` : 'Invocation' }), grid,
      h('button', { class: 'g-btn small', id: 'btn-summon-ok', onclick: () => { ov.remove(); onDone(); } }, 'Continuer'));
    if (results.some((r) => r.stars === 5)) setTimeout(() => app.audio.play('mythic'), fast ? 0 : 300 + results.findIndex((r) => r.stars === 5) * 120);
  }
}

export function SummonScreen(app) {
  const { save } = app;
  let banner = 'event';
  const cur = currencyBar(app);
  const body = h('div', { class: 'summon-body' });

  const render = () => {
    const B = BANNERS[banner], feat = HERO_BY_ID[featuredHero()], four = HERO_BY_ID[featuredFour()];
    const pity = save.pity[banner];
    const left = GACHA.hardPity - pity.p5;
    const art = banner === 'event'
      ? h('div', { class: 'banner-art event', style: `--c:${feat.color}` },
        h('div', { class: 'ba-rays' }),
        h('span', { class: 'ribbon', text: 'VEDETTE' }),
        portrait(feat.sprite, 200, 'ba-hero'),
        h('div', { class: 'ba-side' }, portrait(four.sprite, 86, 'ba-four'), h('span', { class: 'ba-four-tag', text: `4★ mis en avant : ${four.name}` })),
        h('div', { class: 'ba-text' }, stars(5), h('strong', { text: feat.name }), h('span', { text: `${feat.title} · ${feat.element}` }), h('em', { text: feat.passive.text })))
      : h('div', { class: 'banner-art standard' },
        h('div', { class: 'ba-rays' }),
        h('span', { class: 'ribbon blue', text: 'PERMANENTE' }),
        h('div', { class: 'ba-line' }, ['seraphine', 'vex', 'kaelis', 'nyra', 'brann'].map((id) => portrait(HERO_BY_ID[id].sprite, 92))),
        h('div', { class: 'ba-text' }, h('strong', { text: B.name }), h('span', { text: B.desc })));
    const can1 = save.crystals >= GACHA.cost, can10 = save.crystals >= GACHA.cost * 10;
    const doPull = (n) => {
      const res = summon(save, banner, n);
      if (!res) { app.flash('Pas assez de cristaux 💎'); return; }
      app.persist();
      playSummon(app, res, () => { cur.refresh(); render(); });
    };
    body.replaceChildren(...[
      h('div', { class: 'banner-tabs' }, ['event', 'standard'].map((id) =>
        h('button', { class: `b-tab ${banner === id ? 'on' : ''}`, onclick: () => { banner = id; app.click(); render(); } },
          h('strong', { text: BANNERS[id].name }), h('span', { text: BANNERS[id].kind })))),
      art,
      h('div', { class: 'pity' },
        h('span', { text: `5★ garanti dans ${left} tirage${left > 1 ? 's' : ''}` }),
        h('div', { class: 'pity-bar' }, h('i', { style: `width:${(pity.p5 / GACHA.hardPity) * 100}%` })),
        h('span', { class: 'dim', text: `4★ ou mieux tous les ${GACHA.pity4} · Taux : 5★ ${GACHA.rates[5] * 100} %, 4★ ${GACHA.rates[4] * 100} %${banner === 'event' && pity.guarantee ? ' · Vedette garantie au prochain 5★ !' : ''}` })),
      h('div', { class: 'pull-btns' },
        h('button', { class: 'g-btn pull1', id: 'btn-pull1', disabled: !can1, onclick: () => doPull(1) }, h('span', { class: 'big', text: 'Invoquer ×1' }), h('span', { class: 'sub', text: `💎 ${GACHA.cost}` })),
        h('button', { class: 'g-btn pull10', id: 'btn-pull10', disabled: !can10, onclick: () => doPull(10) }, h('span', { class: 'big', text: 'Invoquer ×10' }), h('span', { class: 'sub', text: `💎 ${GACHA.cost * 10}` }))),
      save.history.length ? h('div', { class: 'history' }, h('span', { class: 'dim', text: 'Derniers tirages' }),
        h('div', { class: 'hist-row' }, save.history.slice(0, 20).map((x) => h('span', { class: `hist s${x.stars}`, title: (HERO_BY_ID[x.id] || RELIC_BY_ID[x.id])?.name, text: HERO_BY_ID[x.id] ? '👤' : RELIC_BY_ID[x.id]?.icon })))) : null,
      h('p', { class: 'hint', text: 'Les cristaux se gagnent en jouant (vagues, boss), avec les missions, les succès et la connexion quotidienne. Aucun achat réel.' })].filter(Boolean));
  };
  render();
  return h('div', { class: 'screen gacha-screen summon' }, screenHead(app, 'Invocation', cur), body);
}
