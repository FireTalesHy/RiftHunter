import { h, fmtTime } from '../dom.js';

export function PauseScreen(app) {
  const g = app.game;
  return h('div', { class: 'screen overlay pause' },
    h('h2', { text: 'Pause' }),
    h('p', { class: 'hint', text: `Niveau ${g.level} · ${fmtTime(g.time)} · ${g.kills} éliminations` }),
    h('div', { class: 'menu-buttons' },
      h('button', { class: 'btn primary', id: 'btn-resume', onclick: () => app.resume() }, 'Reprendre'),
      h('button', { class: 'btn', id: 'btn-restart', onclick: () => app.restartFromPause() }, 'Recommencer'),
      h('button', { class: 'btn', id: 'btn-quit', onclick: () => app.quitToMenu() }, 'Quitter vers le menu')));
}
