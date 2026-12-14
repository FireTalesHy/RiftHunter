import { h } from '../dom.js';
import { portrait, stars, screenHead } from '../ui.js';
import { HEROES, HERO_BY_ID, WEAPON_LABEL, AWAKEN_MAX } from '../../game/data/heroes.js';
import { RELICS, RELIC_BY_ID, RELIC_MAX } from '../../game/data/relics.js';
import { computeStats } from '../../game/systems/SkillSystem.js';

/** Collection de héros (choix, Éveil, statistiques) et reliques (2 emplacements). */
export function HeroesScreen(app) {
  const { save } = app;
  let sel = save.hero;
  let tab = 'heroes';
  const body = h('div', { class: 'heroes-body' });

  const statBars = (heroId) => {
    const st = computeStats({}, save.upgrades, { hero: heroId, awaken: save.heroes[heroId]?.awaken || 0 });
    const rows = [['PV', st.maxHp, 300], ['Dégâts', Math.round(st.baseDamage * st.damageMult), 50], ['Cadence', +(1 / st.interval).toFixed(2), 2.2], ['Portée', st.baseRange, 280], ['Vitesse', Math.round(st.speed), 260]];
    return h('div', { class: 'stat-bars' }, rows.map(([k, v, max]) => h('div', { class: 'sb' }, h('span', { class: 'k', text: k }), h('div', { class: 'bar-o' }, h('i', { style: `width:${Math.min(100, (v / max) * 100)}%` })), h('span', { class: 'v', text: String(v).replace('.', ',') }))));
  };

  const heroTab = () => {
    const hero = HERO_BY_ID[sel];
    const owned = !!save.heroes[sel];
    const aw = save.heroes[sel]?.awaken || 0;
    return [
      h('div', { class: `hero-detail s${hero.stars} ${owned ? '' : 'locked'}`, style: `--c:${hero.color}` },
        h('div', { class: 'hd-art' }, h('div', { class: 'pedestal' }), portrait(hero.sprite, 170, owned ? 'big' : 'big shadow')),
        h('div', { class: 'hd-info' },
          stars(hero.stars),
          h('strong', { class: 'hd-name', text: hero.name }),
          h('span', { class: 'hd-title', text: `${hero.title} · ${hero.element} · ${WEAPON_LABEL[hero.weapon]}` }),
          h('div', { class: 'awaken' }, h('span', { class: 'dim', text: 'Éveil' }), Array.from({ length: AWAKEN_MAX }, (_, i) => h('i', { class: i < aw ? 'on' : '' }))),
          statBars(sel),
          h('p', { class: 'passive' }, h('b', { text: 'Talent : ' }), hero.passive.text),
          owned
            ? h('button', { class: `g-btn small ${save.hero === sel ? 'chosen' : ''}`, id: 'btn-choose', disabled: save.hero === sel,
              onclick: () => { save.hero = sel; app.persist(); app.click(); render(); } }, save.hero === sel ? '✓ Héros actif' : 'Choisir ce héros')
            : h('p', { class: 'dim', text: 'Pas encore recruté — tente ta chance à l\'Invocation.' }))),
      h('div', { class: 'hero-roster' }, HEROES.map((x) => {
        const own = !!save.heroes[x.id];
        return h('button', { class: `roster-card s${x.stars} ${own ? '' : 'locked'} ${x.id === sel ? 'sel' : ''} ${x.id === save.hero ? 'active' : ''}`, 'data-hero': x.id,
          onclick: () => { sel = x.id; app.click(); render(); } },
        portrait(x.sprite, 64, own ? '' : 'shadow'), stars(x.stars), h('span', { class: 'rc-name', text: x.name }),
        own && save.heroes[x.id].awaken ? h('span', { class: 'rc-aw', text: `É${save.heroes[x.id].awaken}` }) : null);
      })),
    ];
  };

  const relicTab = () => {
    const owned = RELICS.filter((r) => save.relics[r.id]).sort((a, b) => b.stars - a.stars);
    const equip = (id) => {
      const i = save.equipped.indexOf(id);
      if (i >= 0) save.equipped[i] = null;
      else { const free = save.equipped.indexOf(null); save.equipped[free >= 0 ? free : 1] = id; }
      app.persist(); app.click(); render();
    };
    return [
      h('div', { class: 'relic-slots' }, [0, 1].map((i) => {
        const r = RELIC_BY_ID[save.equipped[i]];
        return h('button', { class: `slot ${r ? `s${r.stars}` : 'empty'}`, onclick: () => { if (r) equip(r.id); } },
          r ? [h('span', { class: 'relic-ic', text: r.icon }), h('strong', { text: r.name }), stars(r.stars), h('span', { class: 'dim', text: r.desc(save.relics[r.id]) })]
            : h('span', { class: 'dim', text: `Emplacement ${i + 1} libre` }));
      })),
      owned.length ? h('div', { class: 'relic-grid' }, owned.map((r) => {
        const lvl = save.relics[r.id], on = save.equipped.includes(r.id);
        return h('button', { class: `relic-card s${r.stars} ${on ? 'on' : ''}`, 'data-relic': r.id, onclick: () => equip(r.id) },
          h('span', { class: 'relic-ic', text: r.icon }), stars(r.stars), h('strong', { text: r.name }),
          h('span', { class: 'lvl', text: `Niv. ${lvl}/${RELIC_MAX}` }), h('span', { class: 'dim', text: r.desc(lvl) }), on ? h('span', { class: 'eq', text: 'ÉQUIPÉE' }) : null);
      })) : h('p', { class: 'hint', text: 'Aucune relique pour l\'instant : elles s\'obtiennent à l\'Invocation.' }),
    ];
  };

  const render = () => body.replaceChildren(
    h('div', { class: 'tabs' },
      h('button', { class: `tab ${tab === 'heroes' ? 'on' : ''}`, onclick: () => { tab = 'heroes'; render(); } }, `Héros (${Object.keys(save.heroes).length}/${HEROES.length})`),
      h('button', { class: `tab ${tab === 'relics' ? 'on' : ''}`, id: 'tab-relics', onclick: () => { tab = 'relics'; render(); } }, `Reliques (${Object.keys(save.relics).length}/${RELICS.length})`)),
    ...(tab === 'heroes' ? heroTab() : relicTab()));
  render();
  return h('div', { class: 'screen gacha-screen heroes' }, screenHead(app, 'Héros'), body);
}
