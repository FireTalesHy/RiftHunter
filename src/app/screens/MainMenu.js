import { h, fmtTime } from '../dom.js';

export function MainMenu(app) {
  const { save } = app;
  const toggle = (label, key) => {
    const b = h('button', { class: 'btn small toggle', 'aria-pressed': String(save.options[key]) });
    const sync = () => { b.textContent = `${label} : ${save.options[key] ? 'oui' : 'non'}`; b.setAttribute('aria-pressed', String(save.options[key])); };
    sync();
    b.addEventListener('click', () => { save.options[key] = !save.options[key]; app.persist(); app.audio.refreshAmbient(); sync(); app.click(); });
    return b;
  };
  return h('div', { class: 'screen menu' },
    h('div', { class: 'title-block' },
      h('h1', { class: 'title', text: 'RIFT HUNTER' }),
      h('p', { class: 'subtitle', text: 'Survis au Rift. Lame au poing, immobile pour frapper.' })),
    h('div', { class: 'stats-row' },
      h('div', { class: 'stat' }, h('span', { class: 'k', text: 'Meilleur temps' }), h('span', { class: 'v', text: save.bestTime ? fmtTime(save.bestTime) : '—' })),
      h('div', { class: 'stat' }, h('span', { class: 'k', text: 'Meilleur niveau' }), h('span', { class: 'v', text: save.totalRuns ? save.bestLevel : '—' })),
      h('div', { class: 'stat' }, h('span', { class: 'k', text: 'Pièces' }), h('span', { class: 'v coin', text: `🪙 ${save.coins}` }))),
    h('div', { class: 'menu-buttons' },
      h('button', { class: 'btn primary big', id: 'btn-play', onclick: () => app.startRun() }, 'JOUER'),
      h('button', { class: 'btn', id: 'btn-deck', onclick: () => app.show('deck') }, `Deck favori (${save.favorites.length}/5)`),
      h('button', { class: 'btn', id: 'btn-upgrades', onclick: () => app.show('upgrades') }, 'Améliorations')),
    h('div', { class: 'options' }, toggle('Son', 'sound'), toggle('Effets réduits', 'reducedFx')),
    h('p', { class: 'hint', text: 'Déplacement : joystick tactile ou ZQSD / WASD · Compétence : bouton ou Espace · Pause : Échap' }));
}
