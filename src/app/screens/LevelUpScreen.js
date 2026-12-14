import { h } from '../dom.js';
import { RARITIES } from '../../game/data/cards.js';
import { describeCard } from '../../game/systems/SkillSystem.js';

export function LevelUpScreen(app, choices, meta) {
  const g = app.game;
  const born = performance.now();
  const favs = new Set(app.save.favorites);
  const pick = (id) => {
    if (performance.now() - born < 250) return; // évite le tap accidentel du combat
    if (g.chooseCard(id)) app.closeOverlay();
  };
  const cards = choices.map((c, i) => {
    const r = RARITIES[c.rarity];
    const d = describeCard(c, g.ranks);
    const rankTxt = c.fallback ? 'Réserve' : c.maxRank > 1 ? `Rang ${d.rank} / ${c.maxRank}` : 'Nouvelle';
    return h('button', { class: `card big ${favs.has(c.id) ? 'fav' : ''}`, style: `--rar:${r.color}`, 'data-card': c.id, onclick: () => pick(c.id) },
      h('span', { class: 'key', text: String(i + 1) }),
      h('span', { class: 'icon', text: c.icon }),
      h('span', { class: 'name', text: c.name }),
      h('span', { class: 'rar', text: `${r.label} · ${rankTxt}` }),
      h('span', { class: 'desc', text: d.text }),
      favs.has(c.id) ? h('span', { class: 'badge', text: '★ Favorite' }) : null);
  });
  const el = h('div', { class: 'screen overlay levelup' },
    h('h2', { class: 'lu-title', text: meta.boss ? 'Relique du Gardien' : `Niveau ${g.level}` }),
    h('p', { class: 'hint', text: 'Choisis une amélioration (touches 1, 2, 3)' }),
    h('div', { class: 'cards' }, cards));
  el.onKey = (e) => {
    const n = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code);
    if (n >= 0 && choices[n % 3]) pick(choices[n % 3].id);
  };
  return el;
}
