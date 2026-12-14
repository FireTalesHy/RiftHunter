import { h, fmtTime } from '../dom.js';
import { portrait, stars } from '../ui.js';
import { HERO_BY_ID } from '../../game/data/heroes.js';
import { BIOME_BY_ID } from '../../game/data/biomes.js';
import { GACHA } from '../../game/data/meta.js';
import { claimableCount, dailyMissions, RANK } from '../../game/systems/Progress.js';

/** Fin de partie : butin, rang de chasseur, missions qui avancent, et l'envie de relancer. */
export function ResultsScreen(app, r) {
  const save = app.save;
  const hero = HERO_BY_ID[r.hero] || HERO_BY_ID.veilleur;
  const biome = BIOME_BY_ID[r.biome] || BIOME_BY_ID.cryptes;
  const rec = (on) => (on ? h('span', { class: 'record', text: 'RECORD' }) : null);
  const stat = (k, v, on) => h('div', { class: 'rs-stat' }, h('span', { class: 'k', text: k }), h('strong', { text: v }), rec(on));

  // compteur de cristaux animé
  const crystalNum = h('strong', { class: 'rs-crys-n', text: '+0' });
  const total = r.crystals || 0;
  let t0 = null;
  const tick = (now) => {
    t0 ??= now;
    const k = Math.min(1, (now - t0) / 900);
    crystalNum.textContent = `+${Math.round(total * (1 - Math.pow(1 - k, 3)))}`;
    if (k < 1 && crystalNum.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // rang de chasseur
  const rk = r.rank;
  const need = rk ? RANK.xpFor(rk.to.level) : 1;
  const fill = h('i', { style: `width:${rk && !rk.ups.length ? (rk.from.xp / need) * 100 : 0}%` });
  setTimeout(() => { if (rk) fill.style.width = `${(rk.to.xp / need) * 100}%`; }, 250);
  const rankBox = rk ? h('div', { class: `rs-rank ${rk.ups.length ? 'up' : ''}` },
    h('div', { class: 'rs-rank-head' },
      h('span', { class: 'rank-badge', text: String(rk.to.level) }),
      h('div', { class: 'rs-rank-txt' }, h('strong', { text: rk.ups.length ? `RANG ${rk.to.level} ATTEINT !` : `Rang de chasseur ${rk.to.level}` }),
        h('span', { class: 'dim', text: `+${rk.xp} XP · ${rk.to.xp} / ${need} vers le rang ${rk.to.level + 1}` }))),
    h('div', { class: 'xpbar-o' }, fill),
    rk.ups.length ? h('div', { class: 'rs-ups' }, rk.ups.map((u) => h('span', { class: 'chip-gold', text: `Rang ${u.level} : +${u.reward} 💎` }))) : null) : null;

  const missions = dailyMissions(save).filter((m) => !m.claimed);
  const canPull = Math.floor(save.crystals / GACHA.cost);
  const claim = claimableCount(save);

  return h('div', { class: 'screen overlay results', style: `--hero:${hero.color};--biome:${biome.color}` },
    h('div', { class: 'rs-wrap' },
      h('div', { class: 'rs-head' },
        portrait(hero.sprite, 84, 'rs-hero'),
        h('div', null,
          h('h2', { class: 'res-title', text: r.bossKills ? 'Le Rift te repousse… pour cette fois' : 'Le Rift t’a vaincu' }),
          h('p', { class: 'cause', text: r.cause ? `Tué par : ${r.cause}` : '' }),
          h('p', { class: 'dim', text: `${hero.name} · ${biome.icon} ${biome.name} · Manche ${r.round || 1}, vague ${Math.max(1, r.wave || 1)}/5` }))),
      h('div', { class: 'rs-crys' },
        h('span', { text: 'Cristaux gagnés' }), h('span', { class: 'rs-crys-v' }, crystalNum, ' 💎'),
        r.firstBonus ? h('span', { class: 'chip-gold', text: '×2 PREMIÈRE PARTIE DU JOUR' }) : null),
      rankBox,
      h('div', { class: 'rs-stats' },
        stat('Durée', fmtTime(r.time), r.newBestTime), stat('Niveau', String(r.level), r.newBestLevel),
        stat('Éliminations', String(r.kills)), stat('Boss', String(r.bossKills)),
        stat('Score', r.score.toLocaleString('fr-FR'), r.newBestScore), stat('Pièces', `🪙 ${r.coinsEarned}`)),
      missions.length ? h('div', { class: 'rs-missions' }, h('span', { class: 'dim', text: 'Missions du jour' }),
        missions.map((m) => h('div', { class: `rs-m ${m.done ? 'done' : ''}` }, h('span', { text: m.done ? `✓ ${m.text}` : m.text }),
          h('div', { class: 'm-bar' }, h('i', { style: `width:${(m.progress / m.goal) * 100}%` })), h('span', { class: 'dim', text: `${m.progress}/${m.goal}` })))) : null,
      h('div', { class: 'rs-actions' },
        h('button', { class: 'g-btn play', id: 'btn-again', onclick: () => app.startRun() }, h('span', { class: 'big', text: '↻ ENCORE UNE' }), h('span', { class: 'sub', text: `${biome.icon} ${biome.name}` })),
        h('div', { class: 'rs-row' },
          h('button', { class: 'g-tile', id: 'btn-menu', onclick: () => app.show('menu') }, h('span', { class: 'ic', text: '🏠' }), h('span', { text: 'Accueil' })),
          h('button', { class: 'g-tile summon', onclick: () => app.show('summon') }, h('span', { class: 'ic', text: '✦' }), h('span', { text: 'Invocation' }), canPull ? h('span', { class: 'g-badge gold', text: `×${canPull}` }) : null),
          h('button', { class: 'g-tile', onclick: () => app.show('missions') }, h('span', { class: 'ic', text: '📜' }), h('span', { text: 'Missions' }), claim ? h('span', { class: 'g-badge', text: String(claim) }) : null)))));
}
