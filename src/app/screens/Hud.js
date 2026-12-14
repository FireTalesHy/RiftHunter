import { h, fmtTime } from '../dom.js';
import { BALANCE as B } from '../../game/config/balance.js';

export function Hud(root, app) {
  const hpFill = h('div', { class: 'fill hp' }), hpText = h('span', { class: 'bar-text' });
  const xpFill = h('div', { class: 'fill xp' }), lvl = h('span', { class: 'lvl' });
  const timer = h('div', { class: 'timer' }), info = h('div', { class: 'info' });
  const bossFill = h('div', { class: 'fill boss' }), bossName = h('span'), bossBar = h('div', { class: 'boss-bar hidden' }, bossName, h('div', { class: 'bar' }, bossFill));
  const cd = h('div', { class: 'cd' });
  const skill = h('button', { id: 'btn-skill', class: 'skill-btn', 'aria-label': 'Onde tranchante', onclick: () => app.game.useSkill() }, '🌊', cd, h('span', { class: 'kbd', text: 'Espace' }));
  const pauseBtn = h('button', { id: 'btn-pause', class: 'pause-btn', 'aria-label': 'Pause', onclick: () => app.pause() }, '⏸');
  root.append(
    h('div', { class: 'hud-top' },
      h('div', { class: 'bars' }, h('div', { class: 'bar hpbar' }, hpFill, hpText), h('div', { class: 'xprow' }, lvl, h('div', { class: 'bar xpbar' }, xpFill))),
      timer, pauseBtn),
    info, bossBar, skill);

  const last = {};
  const set = (key, v, fn) => { if (last[key] !== v) { last[key] = v; fn(v); } };
  return function update(g) {
    const p = g.player;
    set('hp', `${Math.ceil(p.hp)}/${p.maxHp}`, (v) => { hpText.textContent = v; hpFill.style.width = `${Math.max(0, p.hp / p.maxHp) * 100}%`; });
    hpFill.style.width = `${Math.max(0, (p.hp / p.maxHp)) * 100}%`;
    xpFill.style.width = `${Math.min(1, g.xp / g.xpNeed) * 100}%`;
    set('lvl', g.level, (v) => { lvl.textContent = `Niv. ${v}`; });
    set('time', fmtTime(g.time), (v) => { timer.textContent = v; });
    set('info', `${Math.floor(g.coins)}|${g.kills}`, () => { info.textContent = `🪙 ${Math.floor(g.coins)}   ☠ ${g.kills}`; });
    const cdr = g.skillCd / B.player.skill.cooldown;
    cd.style.height = `${Math.max(0, cdr) * 100}%`;
    skill.classList.toggle('ready', g.skillCd <= 0);
    const b = g.boss;
    bossBar.classList.toggle('hidden', !b);
    if (b) { set('boss', b.def.name, (v) => { bossName.textContent = v; }); bossFill.style.width = `${Math.max(0, b.hp / b.maxHp) * 100}%`; }
  };
}
