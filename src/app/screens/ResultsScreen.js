import { h, fmtTime } from '../dom.js';
import { claimableCount } from '../../game/systems/Progress.js';

export function ResultsScreen(app, r) {
  const tag = (on) => (on ? h('span', { class: 'record', text: 'NOUVEAU RECORD' }) : null);
  const row = (k, v, rec) => h('div', { class: 'res-row' }, h('span', { class: 'k', text: k }), h('span', { class: 'v' }, v, tag(rec)));
  return h('div', { class: 'screen overlay results' },
    h('h2', { class: 'res-title', text: 'Le Rift t’a vaincu' }),
    r.cause ? h('p', { class: 'cause', text: `Tué par : ${r.cause}` }) : null,
    h('div', { class: 'res-card' },
      row('Durée', fmtTime(r.time), r.newBestTime),
      row('Niveau atteint', String(r.level), r.newBestLevel),
      row('Manche atteinte', r.round ? `${r.round} (vague ${Math.max(1, r.wave)}/5)` : '—'),
      row('Ennemis vaincus', String(r.kills)),
      row('Boss vaincus', String(r.bossKills)),
      row('Score', String(r.score), r.newBestScore),
      h('div', { class: 'res-crystals' }, h('span', { text: 'Cristaux gagnés' }), h('strong', { text: `+${r.crystals || 0} 💎` })),
      row('Pièces gagnées', `🪙 ${r.coinsEarned}`),
      h('p', { class: 'hint', text: `dont ${r.bonus} de bonus de survie` })),
    h('div', { class: 'menu-buttons' },
      h('button', { class: 'btn primary big', id: 'btn-again', onclick: () => app.startRun() }, 'Recommencer'),
      h('button', { class: 'btn', id: 'btn-menu', onclick: () => app.show('menu') }, 'Menu'),
      claimableCount(app.save) ? h('button', { class: 'btn', onclick: () => app.show('missions') }, `📜 Récompenses (${claimableCount(app.save)})`) : null));
}
