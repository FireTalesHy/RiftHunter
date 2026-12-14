import { ArenaScene } from './game/scenes/ArenaScene.js';
import { boot } from './game/scenes/BootScene.js';
import { Renderer } from './game/render/Renderer.js';
import { InputSystem } from './game/systems/InputSystem.js';
import { AudioSystem } from './game/systems/AudioSystem.js';
import { loadSave, persistSave } from './game/systems/SaveSystem.js';
import { BALANCE as B } from './game/config/balance.js';
import { App } from './app/App.js';

async function main() {
  const save = loadSave();
  const persist = (s) => persistSave(s);
  const { sprites, tiles, fx, decor } = await boot();
  const game = new ArenaScene({ save, persist });
  const canvas = document.getElementById('game');
  const renderer = new Renderer(canvas, sprites, tiles, fx, decor);
  const audio = new AudioSystem(save);
  audio.attach(game);
  const root = document.getElementById('app');
  const input = new InputSystem({
    zone: document.getElementById('stick-zone'),
    base: document.getElementById('stick-base'),
    knob: document.getElementById('stick-knob'),
    onSkill: () => game.useSkill(),
    onPause: () => app.togglePause(),
    onAnyGesture: () => audio.unlock(),
  });
  const app = new App({ game, save, persist, audio, input, root });
  window.__rift = { game, app, save, renderer }; // pratique pour le débogage et les tests

  let last = performance.now(), acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.state === 'running') {
      const v = input.vector();
      game.setMove(v.x, v.y);
      acc += dt;
      while (acc >= B.fixedStep) { game.update(B.fixedStep); acc -= B.fixedStep; }
      root.classList.toggle('lowhp', game.hpRatio < 0.3);
    } else acc = 0;
    root.classList.toggle('reduced', save.options.reducedFx);
    renderer.draw(game, now);
    if (!root.querySelector('#hud').classList.contains('hidden')) app.updateHud(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}
main();
