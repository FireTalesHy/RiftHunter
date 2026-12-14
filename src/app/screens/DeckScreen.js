import { h } from '../dom.js';
import { COLLECTION, RARITIES, isUnlocked, unlockText } from '../../game/data/cards.js';
import { BALANCE as B } from '../../game/config/balance.js';

export function DeckScreen(app) {
  const { save } = app;
  const max = B.cards.favoritesMax;
  const counter = h('span', { class: 'counter' });
  const msg = h('p', { class: 'msg', role: 'status' });
  const grid = h('div', { class: 'card-grid' });

  const refresh = () => {
    counter.textContent = `${save.favorites.length} / ${max} favorites`;
    counter.classList.toggle('full', save.favorites.length >= max);
    let last = null;
    grid.replaceChildren(...COLLECTION.flatMap((c) => {
      const head = c.rarity !== last ? h('h3', { class: `rar-head rar-${c.rarity}`, style: `--rar:${RARITIES[c.rarity].color}`, text: RARITIES[c.rarity].label + (c.rarity === 'mythique' ? ' ✦' : c.rarity === 'maudite' ? ' ☠' : '') }) : null;
      last = c.rarity;
      const unlocked = isUnlocked(c, save);
      const fav = save.favorites.includes(c.id);
      const r = RARITIES[c.rarity];
      const card = h('button', {
        class: `card rar-${c.rarity} ${fav ? 'fav' : ''} ${unlocked ? '' : 'locked'}`, style: `--rar:${r.color}`, 'data-card': c.id,
        'aria-pressed': String(fav), disabled: !unlocked,
        onclick: () => toggle(c),
      },
      h('span', { class: 'icon', text: unlocked ? c.icon : '🔒' }),
      h('span', { class: 'name', text: c.name }),
      h('span', { class: 'rar', text: `${r.label} · ${c.family}` }),
      h('span', { class: 'desc', text: unlocked ? c.desc(1) : unlockText(c) }),
      fav ? h('span', { class: 'badge', text: '★ Favorite' }) : null);
      return head ? [head, card] : [card];
    }));
  };

  function toggle(c) {
    const i = save.favorites.indexOf(c.id);
    if (i >= 0) save.favorites.splice(i, 1);
    else if (save.favorites.length >= max) { msg.textContent = `Limite de ${max} favorites : retire-en une d'abord.`; return; }
    else save.favorites.push(c.id);
    msg.textContent = '';
    app.persist();
    app.click();
    refresh();
  }

  refresh();
  return h('div', { class: 'screen panel-screen gacha-screen' },
    h('div', { class: 'panel-head' },
      h('button', { class: 'btn small', id: 'btn-back', onclick: () => app.show('menu') }, '← Retour'),
      h('h2', { text: 'Deck favori' }), counter),
    h('p', { class: 'hint', text: 'Les favorites ont plus de chances d’apparaître à chaque montée de niveau, sans garantie.' }),
    msg, grid);
}
