import { h } from './dom.js';
import { SPRITE_SIZES } from '../game/render/spriteSizes.js';

export const STAR_COLOR = { 3: '#6ab0ff', 4: '#c684ff', 5: '#ffd84a' };

/** Portrait animé d'un sprite HD (bande de 4 images), agrandi en pixel art. */
export function portrait(sprite, height = 96, cls = '') {
  const [w, hgt] = SPRITE_SIZES[sprite] || [52, 64];
  const el = h('div', { class: `portrait ${cls}`, 'aria-hidden': 'true' });
  el.style.cssText = `height:${height}px;width:${Math.round((height * w) / hgt)}px;background-image:url(assets/sprites/hd-${sprite}.png)`;
  return el;
}

export const stars = (n, cls = '') => h('span', { class: `stars s${n} ${cls}`, text: '★'.repeat(n) });

/** Barre des monnaies (cristaux, pièces). */
export function currencyBar(app) {
  const cr = h('span', { class: 'cur crystal' }), co = h('span', { class: 'cur coin' });
  const bar = h('div', { class: 'currency' }, cr, co);
  bar.refresh = () => { cr.textContent = `💎 ${app.save.crystals.toLocaleString('fr-FR')}`; co.textContent = `🪙 ${app.save.coins.toLocaleString('fr-FR')}`; };
  bar.refresh();
  return bar;
}

/** En-tête commun des écrans : retour, titre, monnaies. */
export function screenHead(app, title, cur) {
  return h('div', { class: 'g-head' },
    h('button', { class: 'g-back', id: 'btn-back', 'aria-label': 'Retour', onclick: () => { app.click(); app.show('menu'); } }, '‹'),
    h('h2', { class: 'g-title', text: title }),
    cur || currencyBar(app));
}

export function badge(n) { return n > 0 ? h('span', { class: 'g-badge', text: String(n) }) : null; }

export function toast(app, text) { app.flash(text, 1600); }
