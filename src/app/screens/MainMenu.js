import { h, fmtTime } from '../dom.js';
import { portrait, stars, currencyBar, badge } from '../ui.js';
import { HERO_BY_ID, WEAPON_LABEL } from '../../game/data/heroes.js';
import { BIOME_BY_ID } from '../../game/data/biomes.js';
import { GACHA } from '../../game/data/meta.js';
import { claimableCount, dailyMissions, RANK, firstRunAvailable, untilMidnight } from '../../game/systems/Progress.js';

/** Accueil façon gacha : vitrine du héros, monnaies, gros boutons d'action. */
export function MainMenu(app) {
  const { save } = app;
  const hero = HERO_BY_ID[save.hero] || HERO_BY_ID.veilleur;
  const biome = BIOME_BY_ID[save.biome] || BIOME_BY_ID.cryptes;
  const aw = save.heroes[hero.id]?.awaken || 0;
  const toggle = (label, key) => {
    const b = h('button', { class: 'g-chip toggle', 'aria-pressed': String(save.options[key]) });
    const sync = () => { b.textContent = `${label} : ${save.options[key] ? 'oui' : 'non'}`; b.setAttribute('aria-pressed', String(save.options[key])); };
    sync();
    b.addEventListener('click', () => { save.options[key] = !save.options[key]; app.persist(); app.audio.refreshAmbient(); sync(); app.click(); });
    return b;
  };
  const go = (name) => () => { app.click(); app.show(name); };
  const pulls = Math.floor(save.crystals / GACHA.cost);
  const claim = claimableCount(save);
  const need = RANK.xpFor(save.rank.level);
  const daily = dailyMissions(save);
  const rankEl = h('div', { class: 'rank-box', title: 'Rang de chasseur : monte en jouant, chaque rang rapporte des cristaux' },
    h('span', { class: 'rank-badge', text: String(save.rank.level) }),
    h('div', { class: 'rank-info' }, h('span', { class: 'rank-lbl', text: 'Rang de chasseur' }),
      h('div', { class: 'xpbar-o' }, h('i', { style: `width:${(save.rank.xp / need) * 100}%` })),
      h('span', { class: 'rank-next', text: `${save.rank.xp}/${need} XP · rang ${save.rank.level + 1} : +${RANK.reward(save.rank.level + 1)} 💎` })));
  const goals = h('button', { class: 'goals', id: 'btn-goals', onclick: go('missions') },
    h('div', { class: 'goals-head' }, h('strong', { text: 'Objectifs du jour' }), h('span', { class: 'dim', text: `renouvelés dans ${untilMidnight()}` })),
    daily.map((m) => h('div', { class: `goal ${m.claimed ? 'claimed' : m.done ? 'done' : ''}` },
      h('span', { class: 'g-txt', text: m.claimed ? `✓ ${m.text}` : m.text }),
      h('div', { class: 'm-bar' }, h('i', { style: `width:${(m.progress / m.goal) * 100}%` })),
      h('span', { class: 'g-rw', text: m.claimed ? 'fait' : m.done ? 'Récupérer !' : `+${m.reward} 💎` }))),
    firstRunAvailable(save) ? h('div', { class: 'bonus-day', text: '🎁 Bonus du jour : cristaux ×2 sur ta première partie' }) : null);

  return h('div', { class: 'screen home', style: `--hero:${hero.color};--biome:${biome.color}` },
    h('div', { class: 'home-bg', 'aria-hidden': 'true' }, h('div', { class: 'rays' }), h('div', { class: 'motes' })),
    h('div', { class: 'home-top' },
      h('div', { class: 'logo' }, h('span', { class: 'logo-main', text: 'RIFT HUNTER' }), h('span', { class: 'logo-sub', text: 'Survis au Rift' })),
      currencyBar(app)),
    h('div', { class: 'home-row' }, rankEl),
    h('div', { class: 'showcase', onclick: go('heroes') },
      h('div', { class: 'pedestal' }),
      portrait(hero.sprite, 190, 'big'),
      h('div', { class: 'hero-plate' },
        stars(hero.stars),
        h('strong', { class: 'hero-name', text: hero.name }),
        h('span', { class: 'hero-title', text: `${hero.title} · ${WEAPON_LABEL[hero.weapon]}${aw ? ` · Éveil ${aw}` : ''}` }))),
    h('div', { class: 'home-actions' },
      goals,
      h('button', { class: 'g-btn play', id: 'btn-play', onclick: () => app.startRun() },
        h('span', { class: 'big', text: '⚔ COMBATTRE' }), h('span', { class: 'sub', text: `${biome.icon} ${biome.name}` })),
      h('div', { class: 'g-grid' },
        h('button', { class: 'g-tile summon', id: 'btn-summon', onclick: go('summon') }, h('span', { class: 'ic', text: '✦' }), h('span', { text: 'Invocation' }), pulls ? h('span', { class: 'g-badge gold', text: `×${pulls}` }) : null),
        h('button', { class: 'g-tile', id: 'btn-heroes', onclick: go('heroes') }, h('span', { class: 'ic', text: '👥' }), h('span', { text: 'Héros' })),
        h('button', { class: 'g-tile', id: 'btn-missions', onclick: go('missions') }, h('span', { class: 'ic', text: '📜' }), h('span', { text: 'Missions' }), badge(claim)),
        h('button', { class: 'g-tile', id: 'btn-expedition', onclick: go('expedition') }, h('span', { class: 'ic', text: '🗺️' }), h('span', { text: 'Expédition' })),
        h('button', { class: 'g-tile', id: 'btn-upgrades', onclick: go('upgrades') }, h('span', { class: 'ic', text: '⬆️' }), h('span', { text: 'Améliorations' })),
        h('button', { class: 'g-tile', id: 'btn-deck', onclick: go('deck') }, h('span', { class: 'ic', text: '🃏' }), h('span', { text: `Deck ${save.favorites.length}/5` })))),
    h('div', { class: 'home-foot' },
      h('span', { class: 'g-stat', text: `Record ${save.bestTime ? fmtTime(save.bestTime) : '—'} · Manche max ${save.stats.maxRound || '—'}` }),
      toggle('Son', 'sound'), toggle('Effets réduits', 'reducedFx')));
}
