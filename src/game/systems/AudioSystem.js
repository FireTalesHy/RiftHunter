// Sons pré-rendus au démarrage dans des buffers (aucune synthèse en cours de partie).
const TAU = Math.PI * 2;

function makeNoise(seed = 12345) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2147483648 - 1; };
}

function render(ctx, dur, fn) {
  const sr = ctx.sampleRate, n = Math.max(1, Math.floor(dur * sr));
  const buf = ctx.createBuffer(1, n, sr);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = fn(i / sr, i / n, i);
  return buf;
}

const notes = (list, len, vol = 0.3) => (t) => {
  const i = Math.min(list.length - 1, Math.floor(t / len));
  const lt = t - i * len, f = list[i];
  const env = Math.min(1, lt * 200) * Math.exp(-lt * 14);
  return (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 2 * f * t)) * env * vol;
};

export const SFX_BUILDERS = {
  slash: (ctx) => { const nz = makeNoise(1); let lp = 0; return render(ctx, 0.16, (t, p) => { lp += (nz() - lp) * (0.12 + 0.5 * p); return lp * (1 - p) ** 2 * 0.9; }); },
  hit: (ctx) => { const nz = makeNoise(2); return render(ctx, 0.12, (t) => Math.sin(TAU * (180 - 600 * t) * t) * Math.exp(-t * 30) * 0.7 + nz() * Math.exp(-t * 80) * 0.3); },
  hurt: (ctx) => render(ctx, 0.3, (t) => ((2 * ((t * 110) % 1) - 1) * 0.5 + Math.sin(TAU * 70 * t) * 0.4) * Math.exp(-t * 9)),
  coin: (ctx) => render(ctx, 0.2, (t) => (t < 0.07 ? Math.sin(TAU * 988 * t) * Math.exp(-t * 20) : Math.sin(TAU * 1319 * t) * Math.exp(-(t - 0.07) * 16)) * 0.35),
  gem: (ctx) => render(ctx, 0.08, (t, p) => Math.sin(TAU * (700 + 500 * p) * t) * (1 - p) * 0.22),
  heal: (ctx) => render(ctx, 0.25, (t, p) => Math.sin(TAU * (500 + 400 * p) * t) * (1 - p) * 0.3),
  levelup: (ctx) => render(ctx, 0.5, notes([523, 659, 784, 1047], 0.1)),
  pick: (ctx) => render(ctx, 0.2, notes([660, 880], 0.08)),
  click: (ctx) => render(ctx, 0.05, (t, p) => (Math.sin(TAU * 600 * t) > 0 ? 1 : -1) * (1 - p) * 0.15),
  wave: (ctx) => { const nz = makeNoise(3); return render(ctx, 0.25, (t, p) => nz() * Math.sin(TAU * 600 * t) * (1 - p) ** 2 * 0.45); },
  boss: (ctx) => { const nz = makeNoise(4); return render(ctx, 1.0, (t, p) => ((2 * ((t * 55) % 1) - 1) * 0.4 + nz() * 0.1) * Math.min(1, t * 8) * (1 - p) * (0.6 + 0.4 * Math.sin(TAU * 12 * t))); },
  whoosh: (ctx) => { const nz = makeNoise(5); let lp = 0; return render(ctx, 0.35, (t, p) => { lp += (nz() - lp) * (0.05 + 0.4 * Math.sin(Math.PI * p)); return lp * Math.sin(Math.PI * p) * 1.1; }); },
  slam: (ctx) => { const nz = makeNoise(6); return render(ctx, 0.5, (t) => (Math.sin(TAU * (90 - 60 * t) * t) * 0.9 + nz() * 0.35) * Math.exp(-t * 8)); },
  reap: (ctx) => { const nz = makeNoise(7); return render(ctx, 0.7, (t, p) => (Math.sin(TAU * (220 - 160 * p) * t) * 0.4 + nz() * 0.3 * Math.sin(Math.PI * p)) * (1 - p)); },
  mythic: (ctx) => render(ctx, 0.9, notes([784, 988, 1175, 1568, 1976], 0.08)),
  curse: (ctx) => render(ctx, 0.9, (t, p) => (Math.sin(TAU * 110 * t) * Math.sin(TAU * 116.5 * t) + 0.4 * Math.sin(TAU * 55 * t)) * Math.min(1, t * 6) * (1 - p) * 0.6),
  death: (ctx) => { let ph = 0; return render(ctx, 1.2, (t, p) => { ph += (TAU * (40 + 180 * (1 - p))) / ctx.sampleRate; return Math.sin(ph) * (1 - p) * 0.5; }); },
};

// Ambiance : 8 s bouclées (fréquences à cycles entiers => raccord sans clic).
function buildAmbient(ctx) {
  return render(ctx, 8, (t) => (Math.sin(TAU * 55 * t) * 0.5 + Math.sin(TAU * 82.5 * t) * 0.3 + Math.sin(TAU * 41.25 * t) * 0.3) * (0.6 + 0.4 * Math.sin(TAU * 0.25 * t)) * 0.09);
}

const MIN_GAP = { whoosh: 0.1, hit: 0.05, gem: 0.05, coin: 0.04, slash: 0.05, hurt: 0.1 };

export class AudioSystem {
  constructor(save) {
    this.save = save;
    this.ctx = null;
    this.buffers = {};
    this.last = {};
    this.ambient = null;
  }
  get enabled() { return this.save.options.sound; }

  /** À appeler depuis un geste utilisateur (les navigateurs bloquent le son avant). */
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.7;
        this.master.connect(this.ctx.destination);
        for (const [k, fn] of Object.entries(SFX_BUILDERS)) this.buffers[k] = fn(this.ctx);
        this.buffers.ambient = buildAmbient(this.ctx);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.refreshAmbient();
    } catch { /* l'audio est facultatif */ }
  }

  refreshAmbient() {
    if (!this.ctx) return;
    if (this.enabled && !this.ambient) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.ambient; src.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 0.6;
      src.connect(g); g.connect(this.master);
      src.start();
      this.ambient = src;
    } else if (!this.enabled && this.ambient) {
      try { this.ambient.stop(); } catch { /* déjà arrêté */ }
      this.ambient = null;
    }
  }

  play(name, vol = 1) {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] || -1) < (MIN_GAP[name] || 0)) return;
    this.last[name] = now;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers[name];
      if (!src.buffer) return;
      const g = this.ctx.createGain(); g.gain.value = vol;
      src.connect(g); g.connect(this.master);
      src.start();
    } catch { /* ignoré */ }
  }

  /** Branche les événements du jeu sur les sons. */
  attach(game) {
    const map = { shoot: 'slash', hit: 'hit', hurt: 'hurt', gem: 'gem', coin: 'coin', heal: 'heal', levelup: 'levelup', pick: 'pick', boss: 'boss', death: 'death', wave: 'wave', spin: 'whoosh', hammer: 'slam', reap: 'reap', nova: 'mythic', claw: 'slash', thrust: 'slash', flurry: 'whoosh', mythicCard: 'mythic', cursedCard: 'curse' };
    for (const [ev, snd] of Object.entries(map)) game.on(ev, () => this.play(snd, snd === 'gem' ? 0.7 : 1));
  }
}
