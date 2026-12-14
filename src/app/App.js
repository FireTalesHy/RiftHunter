import { h } from './dom.js';
import { MainMenu } from './screens/MainMenu.js';
import { DeckScreen } from './screens/DeckScreen.js';
import { UpgradeScreen } from './screens/UpgradeScreen.js';
import { LevelUpScreen } from './screens/LevelUpScreen.js';
import { PauseScreen } from './screens/PauseScreen.js';
import { ResultsScreen } from './screens/ResultsScreen.js';
import { Hud } from './screens/Hud.js';
import { SummonScreen } from './screens/SummonScreen.js';
import { HeroesScreen } from './screens/HeroesScreen.js';
import { MissionsScreen } from './screens/MissionsScreen.js';
import { ExpeditionScreen } from './screens/ExpeditionScreen.js';

const SCREENS = { menu: MainMenu, deck: DeckScreen, upgrades: UpgradeScreen, summon: SummonScreen, heroes: HeroesScreen, missions: MissionsScreen, expedition: ExpeditionScreen };

/** Orchestre les écrans DOM autour de la simulation. */
export class App {
  constructor({ game, save, persist, audio, input, root }) {
    this.game = game; this.save = save; this._persist = persist; this.audio = audio; this.input = input; this.root = root;
    this.screenRoot = root.querySelector('#screen-root');
    this.banner = root.querySelector('#banner');
    this.updateHud = Hud(root.querySelector('#hud'), this);
    this.current = null; this.overlay = null;

    game.on('levelup', ({ choices, meta }) => this.openOverlay(LevelUpScreen(this, choices, meta)));
    game.on('death', (r) => { this.input.reset(); this.setPlaying(false); this.openOverlay(ResultsScreen(this, r)); });
    game.on('boss', ({ name }) => this.flash(`⚠ ${name} approche`));
    game.on('bossDown', () => this.flash('Boss vaincu !'));
    game.on('revive', () => this.flash('🪶 Le phénix te relève !'));
    game.on('waveStart', ({ round, wave, total, roundTotal }) => this.flash(
      wave === 1 ? `Manche ${round} — ${roundTotal} ennemis\nVague 1/5 : ${total} ennemis` : `Vague ${wave}/5 : ${total} ennemis`, 2200));
    game.on('waveClear', ({ wave }) => this.flash(wave < 5 ? `Vague ${wave} nettoyée — les obstacles bougent` : 'Vague 5 nettoyée — le boss arrive', 2000));
    game.on('roundClear', ({ round }) => this.flash(`Manche ${round} terminée !`, 2200));
    addEventListener('keydown', (e) => this.overlay?.onKey?.(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
    addEventListener('blur', () => this.pause());
    this.show('menu');
  }

  persist() { this._persist(this.save); }
  click() { this.audio.play('click'); }

  setPlaying(on) {
    this.root.classList.toggle('playing', on);
    this.root.querySelector('#hud').classList.toggle('hidden', !on && this.game.state !== 'dead');
  }

  clearScreens() {
    this.screenRoot.replaceChildren();
    this.current = null; this.overlay = null;
  }

  show(name) {
    if (this.game.state === 'paused' || this.game.state === 'levelup') this.game.abandon();
    if (this.game.state === 'dead' || this.game.state === 'ended') this.game.toReady();
    this.input.reset();
    this.setPlaying(false);
    this.root.querySelector('#hud').classList.add('hidden');
    this.root.classList.remove('lowhp');
    this.clearScreens();
    this.current = name;
    const el = SCREENS[name](this);
    this.screenRoot.append(el);
    el.querySelector('button.primary, #btn-back')?.focus?.({ preventScroll: true });
  }

  startRun() {
    if (this.game.state === 'running') return;
    this.audio.unlock();
    this.audio.play('click');
    this.clearScreens();
    this.game.start();
    this.input.reset();
    this.root.querySelector('#hud').classList.remove('hidden');
    this.setPlaying(true);
  }

  openOverlay(el) {
    this.input.reset();
    this.screenRoot.replaceChildren(el);
    this.overlay = el;
    el.querySelector('button')?.focus?.({ preventScroll: true });
  }
  closeOverlay() {
    this.screenRoot.replaceChildren();
    this.overlay = null;
    this.input.reset();
  }

  pause() {
    if (this.game.state !== 'running') return;
    this.game.pause();
    this.input.reset();
    this.openOverlay(PauseScreen(this));
  }
  resume() {
    if (this.game.state !== 'paused') return;
    this.closeOverlay();
    this.game.resume();
  }
  togglePause() {
    if (this.game.state === 'running') this.pause();
    else if (this.game.state === 'paused') this.resume();
    else if (this.current && this.current !== 'menu' && !this.screenRoot.querySelector('.summon-anim')) this.show('menu');
  }
  restartFromPause() {
    if (this.game.state !== 'paused') return;
    this.game.abandon();
    this.startRun();
  }
  quitToMenu() {
    if (this.game.state === 'paused') this.game.abandon();
    this.show('menu');
  }

  flash(text, ms = 2600) {
    this.banner.textContent = text;
    this.banner.classList.add('show');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => this.banner.classList.remove('show'), ms);
  }
}
