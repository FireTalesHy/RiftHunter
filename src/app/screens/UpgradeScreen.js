import { h } from '../dom.js';
import { UPGRADES } from '../../game/data/upgrades.js';

export function UpgradeScreen(app) {
  const { save } = app;
  const coins = h('span', { class: 'counter coin' });
  const list = h('div', { class: 'upgrade-list' });
  const refresh = () => {
    coins.textContent = `🪙 ${save.coins}`;
    list.replaceChildren(...UPGRADES.map((u) => {
      const rank = save.upgrades[u.id] || 0;
      const maxed = rank >= u.max;
      const cost = u.cost(rank);
      const can = !maxed && save.coins >= cost;
      return h('div', { class: 'upgrade', 'data-up': u.id },
        h('span', { class: 'icon', text: u.icon }),
        h('div', { class: 'info' }, h('strong', { text: u.name }), h('span', { text: u.desc }), h('span', { class: 'rank', text: `Rang ${rank} / ${u.max}` })),
        h('button', {
          class: 'btn small buy', disabled: !can, 'aria-label': `Acheter ${u.name}`,
          onclick: () => {
            // revalide à l'achat : pas de double dépense
            const r = save.upgrades[u.id] || 0;
            const c = u.cost(r);
            if (r >= u.max || save.coins < c) return;
            save.coins -= c; save.upgrades[u.id] = r + 1;
            app.persist(); app.click(); refresh();
          },
        }, maxed ? 'MAX' : `🪙 ${cost}`));
    }));
  };
  refresh();
  return h('div', { class: 'screen panel-screen gacha-screen' },
    h('div', { class: 'panel-head' }, h('button', { class: 'btn small', id: 'btn-back', onclick: () => app.show('menu') }, '← Retour'), h('h2', { text: 'Améliorations' }), coins),
    h('p', { class: 'hint', text: 'Bonus permanents modestes, achetés avec les pièces gagnées en partie.' }),
    list);
}
