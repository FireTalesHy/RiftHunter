import { h, fmtTime } from '../dom.js';
import { portrait } from '../ui.js';
import { CARD_BY_ID, RARITIES, byRarity } from '../../game/data/cards.js';
import { HERO_BY_ID } from '../../game/data/heroes.js';
import { RELIC_BY_ID } from '../../game/data/relics.js';

/** Pause : état de la partie et build en cours (cartes et reliques), lisible d'un coup d'œil. */
export function PauseScreen(app) {
  const g = app.game, save = app.save;
  const hero = HERO_BY_ID[g.stats.hero] || HERO_BY_ID.veilleur;
  const cards = Object.keys(g.ranks).filter((id) => g.ranks[id] > 0 && CARD_BY_ID[id]).map((id) => CARD_BY_ID[id]).sort(byRarity);
  const relics = (save.equipped || []).filter(Boolean).map((id) => RELIC_BY_ID[id]).filter(Boolean);
  const c = g.spawner.counter;
  return h('div', { class: 'screen overlay pause' },
    h('div', { class: 'pz-card' },
      h('h2', { class: 'g-title', text: 'Pause' }),
      h('div', { class: 'pz-head' }, portrait(hero.sprite, 64),
        h('div', null, h('strong', { text: hero.name }),
          h('span', { class: 'dim', text: `Niveau ${g.level} · ${fmtTime(g.time)} · ${g.kills} éliminations` }),
          h('span', { class: 'dim', text: `Manche ${c.round} · vague ${Math.max(1, c.wave)}/5 · ${Math.ceil(g.player.hp)}/${g.player.maxHp} PV` }))),
      cards.length ? h('div', { class: 'pz-build' }, cards.map((k) => h('div', { class: 'pz-chip', style: `--rar:${RARITIES[k.rarity].color}`, title: k.desc(g.ranks[k.id]) },
        h('span', { class: 'ic', text: k.icon }), h('span', { class: 'nm', text: k.name }), h('span', { class: 'rk', text: `${g.ranks[k.id]}/${k.maxRank}` })))) : h('p', { class: 'dim', text: 'Aucune carte pour l\'instant.' }),
      relics.length ? h('p', { class: 'dim', text: `Reliques : ${relics.map((r) => `${r.icon} ${r.name}`).join(' · ')}` }) : null,
      h('div', { class: 'menu-buttons' },
        h('button', { class: 'g-btn', id: 'btn-resume', onclick: () => app.resume() }, 'Reprendre'),
        h('button', { class: 'btn', id: 'btn-restart', onclick: () => app.restartFromPause() }, 'Recommencer'),
        h('button', { class: 'btn', id: 'btn-quit', onclick: () => app.quitToMenu() }, 'Quitter vers l\'accueil'))));
}
