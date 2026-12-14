import { h } from '../dom.js';
import { portrait, screenHead } from '../ui.js';
import { BIOMES, BIOME_BY_ID } from '../../game/data/biomes.js';
import { BOSSES } from '../../game/data/enemies.js';
import { isBiomeUnlocked } from '../../game/systems/Progress.js';

/** Choix du biome (arène) avant de partir. */
export function ExpeditionScreen(app) {
  const { save } = app;
  const list = h('div', { class: 'biome-list' });
  const render = () => list.replaceChildren(...BIOMES.map((b) => {
    const open = isBiomeUnlocked(save, b.id), on = save.biome === b.id;
    const best = save.biomes[b.id]?.best || 0;
    return h('button', { class: `biome-card ${open ? '' : 'locked'} ${on ? 'on' : ''}`, 'data-biome': b.id, style: `--c:${b.color}`, disabled: !open,
      onclick: () => { save.biome = b.id; save.biomes[b.id] ||= { best: 0 }; app.persist(); app.click(); render(); } },
    h('div', { class: 'bc-bg' }),
    h('span', { class: 'bc-icon', text: b.icon }),
    h('div', { class: 'bc-info' },
      h('strong', { text: b.name }),
      h('span', { class: 'dim', text: b.desc }),
      h('span', { class: 'bc-meta', text: `Difficulté ×${String(b.mult).replace('.', ',')} · Cristaux ×${String(b.mult).replace('.', ',')}${best ? ` · Record : manche ${best}` : ''}` }),
      h('div', { class: 'bc-bosses' }, b.bosses.map((id) => h('span', { class: 'boss-chip' }, portrait(BOSSES[id].sprite, 30), BOSSES[id].name)))),
    open ? (on ? h('span', { class: 'bc-sel', text: '✓' }) : null) : h('span', { class: 'bc-lock', text: `🔒 Vaincre le 1er boss : ${BIOME_BY_ID[b.unlock].name}` }));
  }));
  render();
  return h('div', { class: 'screen gacha-screen expedition' }, screenHead(app, 'Expédition'),
    list,
    h('button', { class: 'g-btn play', id: 'btn-depart', onclick: () => app.startRun() }, h('span', { class: 'big', text: '⚔ PARTIR' }), h('span', { class: 'sub', text: BIOME_BY_ID[save.biome]?.name || '' })));
}
