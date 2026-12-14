import { h } from '../dom.js';
import { screenHead, currencyBar } from '../ui.js';
import { dailyMissions, achievementList, claimDaily, claimAchievement, loginState, claimLogin } from '../../game/systems/Progress.js';

/** Missions quotidiennes, succès et calendrier de connexion. */
export function MissionsScreen(app) {
  const { save } = app;
  let tab = 'daily';
  const cur = currencyBar(app);
  const body = h('div', { class: 'missions-body' });
  const gain = (n) => { if (n) { app.persist(); app.audio.play('coin'); app.flash(`+${n} 💎`, 1200); cur.refresh(); render(); } };

  const row = (m, onClaim) => h('div', { class: `mission ${m.claimed ? 'claimed' : m.done ? 'done' : ''}` },
    h('div', { class: 'm-info' }, h('strong', { text: m.text }),
      h('div', { class: 'm-bar' }, h('i', { style: `width:${(m.progress / m.goal) * 100}%` })),
      h('span', { class: 'dim', text: `${m.progress.toLocaleString('fr-FR')} / ${m.goal.toLocaleString('fr-FR')}` })),
    m.claimed ? h('span', { class: 'm-ok', text: '✓' })
      : h('button', { class: `g-btn small claim`, disabled: !m.done, onclick: onClaim }, `+${m.reward} 💎`));

  const render = () => {
    const daily = dailyMissions(save), ach = achievementList(save), login = loginState(save);
    const dn = daily.filter((m) => m.done && !m.claimed).length, an = ach.filter((m) => m.done && !m.claimed).length;
    let content;
    if (tab === 'daily') content = [h('p', { class: 'hint', text: 'Trois nouvelles missions chaque jour à minuit.' }), ...daily.map((m) => row(m, () => gain(claimDaily(save, m.id))))];
    else if (tab === 'ach') content = [...ach.filter((a) => !a.claimed), ...ach.filter((a) => a.claimed)].map((a) => row(a, () => gain(claimAchievement(save, a.id))));
    else {
      content = [
        h('div', { class: 'login-grid' }, login.rewards.map((r, i) => h('div', { class: `day ${i < login.step || (i === login.step && !login.canClaim) ? 'got' : ''} ${i === login.step && login.canClaim ? 'today' : ''} ${i === 6 ? 'big' : ''}` },
          h('span', { class: 'dim', text: `Jour ${i + 1}` }), h('strong', { text: `💎 ${r}` })))),
        h('button', { class: 'g-btn', id: 'btn-login', disabled: !login.canClaim, onclick: () => gain(claimLogin(save)) }, login.canClaim ? 'Récupérer la récompense du jour' : 'Reviens demain !'),
      ];
    }
    body.replaceChildren(
      h('div', { class: 'tabs' },
        h('button', { class: `tab ${tab === 'daily' ? 'on' : ''}`, onclick: () => { tab = 'daily'; render(); } }, 'Quotidiennes', dn ? h('span', { class: 'g-badge', text: String(dn) }) : null),
        h('button', { class: `tab ${tab === 'ach' ? 'on' : ''}`, onclick: () => { tab = 'ach'; render(); } }, 'Succès', an ? h('span', { class: 'g-badge', text: String(an) }) : null),
        h('button', { class: `tab ${tab === 'login' ? 'on' : ''}`, onclick: () => { tab = 'login'; render(); } }, 'Connexion', login.canClaim ? h('span', { class: 'g-badge', text: '1' }) : null)),
      h('div', { class: 'mission-list' }, content));
  };
  render();
  return h('div', { class: 'screen gacha-screen missions' }, screenHead(app, 'Missions', cur), body);
}
