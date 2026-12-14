import { BALANCE as B } from '../config/balance.js';
import { ART_UNIT } from './sprites.js';
import { createRng } from '../systems/mathutil.js';
import { FX_MANIFEST } from './fxManifest.js';

const GROUND_FX = new Set(['portal', 'boss_in']);

const TILE_WORLD = 32 * ART_UNIT;

export class Renderer {
  constructor(canvas, sprites, tiles, fxImgs = {}) {
    this.fxImgs = fxImgs;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.sprites = sprites;
    this.tiles = tiles;
    this.unit = 1;
    this.w = 0; this.h = 0;
    const rng = createRng(99);
    this.rifts = Array.from({ length: 16 }, () => ({
      x: (rng() - 0.5) * B.arena.size * 0.9, y: (rng() - 0.5) * B.arena.size * 0.9, r: 40 + rng() * 60, ph: rng() * 6.28,
    }));
  }

  resize(g) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const ch = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (cw !== this.w || ch !== this.h) {
      this.w = this.canvas.width = cw;
      this.h = this.canvas.height = ch;
      this.ctx.imageSmoothingEnabled = false;
    }
    // l'échelle monde -> écran reste un multiple de 0,5 pour garder des pixels d'art nets
    this.unit = Math.max(0.5, Math.round((Math.min(cw, ch) / B.view.minSide) * 2) / 2);
    g.viewW = cw / this.unit;
    g.viewH = ch / this.unit;
    g.viewRadius = Math.hypot(g.viewW, g.viewH) / 2;
  }

  draw(g, now) {
    this.resize(g);
    const { ctx, w, h, unit } = this;
    const t = now / 1000;
    const reduced = g.reduced;
    const half = g.arenaHalf;

    // caméra bornée à l'arène
    let cx = g.cam.x, cy = g.cam.y;
    const mx = Math.max(0, half - g.viewW / 2), my = Math.max(0, half - g.viewH / 2);
    cx = Math.max(-mx, Math.min(mx, cx)); cy = Math.max(-my, Math.min(my, cy));
    if (g.cam.shake > 0 && !reduced) { cx += (Math.random() - 0.5) * g.cam.shake; cy += (Math.random() - 0.5) * g.cam.shake; }
    this.cx = cx; this.cy = cy;

    ctx.fillStyle = '#050509';
    ctx.fillRect(0, 0, w, h);
    this.drawFloor(g, t, reduced);

    this.drawObstacles(g, t);
    for (const f of g.fx) if (GROUND_FX.has(f.name)) this.drawFx(f);
    for (const hz of g.hazards.items) this.drawHazard(hz, g);
    for (const d of g.drops.items) this.drawDrop(d, t);

    // entités triées par y
    const ents = this._ents || (this._ents = []);
    ents.length = 0;
    for (const e of g.enemies.items) if (!e.dead) ents.push(e);
    ents.push(g.player);
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      if (e === g.player) this.drawPlayer(g, t); else this.drawEnemy(e, g, t);
    }

    this.drawDaggers(g);
    for (const ec of g.echoes) this.drawEcho(ec, g);
    for (const s of g.slashes.items) this.drawSlash(s);
    for (const o of g.orbs) this.drawOrb(o, t);
    for (const s of g.pProj.items) this.drawWave(s);
    for (const s of g.eProj.items) this.drawShot(s);
    for (const r of g.rings) this.drawRing(r);
    for (const b of g.bolts) this.drawBolt(b);
    for (const f of g.fx) if (!GROUND_FX.has(f.name)) this.drawFx(f);
    this.drawParticles(g);
    this.drawTexts(g);
    if (!reduced) this.drawFog(t);
    if (g.flashFx) {
      const k = 1 - g.flashFx.t / g.flashFx.dur;
      ctx.globalAlpha = Math.max(0, 0.22 * k); ctx.fillStyle = g.flashFx.color; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
    }
  }

  sx(x) { return Math.round((x - this.cx) * this.unit + this.w / 2); }
  sy(y) { return Math.round((y - this.cy) * this.unit + this.h / 2); }
  visible(x, y, r) {
    return Math.abs(x - this.cx) < this.w / this.unit / 2 + r && Math.abs(y - this.cy) < this.h / this.unit / 2 + r;
  }

  drawFloor(g, t, reduced) {
    const { ctx, unit } = this;
    const half = g.arenaHalf;
    const x0 = this.sx(-half), y0 = this.sy(-half), size = Math.round(half * 2 * unit);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, size, size); ctx.clip();
    const ts = Math.round(TILE_WORLD * unit);
    const i0 = Math.max(0, Math.floor((this.cx - this.w / unit / 2 + half) / TILE_WORLD));
    const i1 = Math.min(Math.ceil(half * 2 / TILE_WORLD), Math.ceil((this.cx + this.w / unit / 2 + half) / TILE_WORLD));
    const j0 = Math.max(0, Math.floor((this.cy - this.h / unit / 2 + half) / TILE_WORLD));
    const j1 = Math.min(Math.ceil(half * 2 / TILE_WORLD), Math.ceil((this.cy + this.h / unit / 2 + half) / TILE_WORLD));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = ((i * 73856093) ^ (j * 19349663)) >>> 0;
        const v = k % 11;
        const tile = this.tiles[v < 5 ? 0 : v < 7 ? 1 : v < 8 ? 2 : v < 9 ? 3 : v < 10 ? 4 : 5];
        const px = this.sx(-half + i * TILE_WORLD), py = this.sy(-half + j * TILE_WORLD);
        ctx.drawImage(tile, px, py, ts + 1, ts + 1);
      }
    }
    if (!reduced) {
      for (const r of this.rifts) {
        if (!this.visible(r.x, r.y, r.r * 2)) continue;
        const a = 0.18 + 0.1 * Math.sin(t * 1.6 + r.ph);
        const gr = ctx.createRadialGradient(this.sx(r.x), this.sy(r.y), 0, this.sx(r.x), this.sy(r.y), r.r * unit);
        gr.addColorStop(0, `rgba(140,90,255,${a})`);
        gr.addColorStop(1, 'rgba(140,90,255,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(this.sx(r.x) - r.r * unit, this.sy(r.y) - r.r * unit, r.r * 2 * unit, r.r * 2 * unit);
      }
    }
    ctx.restore();
    ctx.strokeStyle = '#4b3a86';
    ctx.lineWidth = Math.max(2, 3 * unit);
    ctx.strokeRect(x0, y0, size, size);
  }

  drawFog(t) {
    const { ctx, w, h } = this;
    for (let i = 0; i < 3; i++) {
      const x = (Math.sin(t * 0.05 + i * 2.1) * 0.4 + 0.5) * w;
      const y = (Math.cos(t * 0.04 + i * 1.7) * 0.4 + 0.5) * h;
      const r = Math.max(w, h) * 0.55;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(70,80,130,0.10)');
      gr.addColorStop(1, 'rgba(70,80,130,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }
  }

  sprite(spr, x, y, { flip = false, variant = null, alpha = 1, dy = 0 } = {}) {
    const { ctx, unit } = this;
    const img = variant === 'white' ? spr.white : variant === 'ice' ? spr.ice : variant === 'elite' ? spr.elite : spr.canvas;
    const scale = spr.unit * unit;
    const dw = Math.round(img.width * scale), dh = Math.round(img.height * scale);
    const px = this.sx(x), py = this.sy(y) + dy;
    if (alpha !== 1) ctx.globalAlpha = alpha;
    if (flip) {
      ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1);
      ctx.drawImage(img, -Math.round(dw / 2), Math.round(py - dh / 2), dw, dh);
      ctx.restore();
    } else ctx.drawImage(img, Math.round(px - dw / 2), Math.round(py - dh / 2), dw, dh);
    if (alpha !== 1) ctx.globalAlpha = 1;
  }

  shadow(x, y, r) {
    const { ctx, unit } = this;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(this.sx(x), this.sy(y + r * 0.7), r * unit, r * 0.45 * unit, 0, 0, 6.3);
    ctx.fill();
  }

  drawPlayer(g, t) {
    const p = g.player, { ctx, unit } = this;
    if (!this.visible(p.x, p.y, 40)) return;
    this.shadow(p.x, p.y, 10);
    const bob = p.moving ? Math.round(Math.abs(Math.sin(t * 14)) * -2 * unit) : 0;
    const blink = p.invuln > 0 && p.flash <= 0 && Math.floor(t * 18) % 2 === 0;
    const flip = Math.cos(p.facing) < 0;
    this.drawBow(g, t);
    this.sprite(this.sprites.player, p.x, p.y - 2, {
      flip, dy: bob, alpha: blink ? 0.45 : 1, variant: p.flash > 0 ? 'white' : null,
    });
    ctx.globalAlpha = 1;
  }

  drawBow(g, t) {
    const p = g.player, { ctx, unit } = this;
    const sw = g.attack.swing;
    const ang = sw ? sw.angle : p.facing;
    const draw = sw && !sw.done ? Math.min(1, sw.t / B.player.windup) : 0; // 0 = repos, 1 = corde tendue
    const R = 11, tipX = 4 + R * Math.cos(1.1), tipY = R * Math.sin(1.1);
    const pull = tipX - 9 * draw;
    ctx.save();
    ctx.translate(this.sx(p.x), this.sy(p.y - 2));
    ctx.rotate(ang);
    const u = (v) => v * unit;
    const bowPath = () => { ctx.beginPath(); ctx.arc(u(4), 0, u(R), -1.1, 1.1); };
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0a0a12'; ctx.lineWidth = Math.max(3, u(5)); bowPath(); ctx.stroke();
    ctx.strokeStyle = '#a8703a'; ctx.lineWidth = Math.max(2, u(2.6)); bowPath(); ctx.stroke();
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = Math.max(1, u(1));
    ctx.beginPath(); ctx.moveTo(u(tipX), -u(tipY)); ctx.lineTo(u(pull), 0); ctx.lineTo(u(tipX), u(tipY)); ctx.stroke();
    if (draw > 0) { // flèche encochée
      ctx.strokeStyle = '#0a0a12'; ctx.lineWidth = Math.max(3, u(3.5));
      ctx.beginPath(); ctx.moveTo(u(pull), 0); ctx.lineTo(u(pull + 17), 0); ctx.stroke();
      ctx.strokeStyle = '#f0e2c0'; ctx.lineWidth = Math.max(1, u(1.6));
      ctx.beginPath(); ctx.moveTo(u(pull), 0); ctx.lineTo(u(pull + 17), 0); ctx.stroke();
    }
    ctx.restore();
  }

  drawEnemy(e, g, t) {
    if (!this.visible(e.x, e.y, 60)) return;
    const spr = this.sprites[e.def.sprite];
    const { ctx, unit } = this;
    this.shadow(e.x, e.y, e.r);
    const walk = e.def.behavior !== 'boss' ? Math.round(Math.abs(Math.sin(t * 9 + e.id)) * -1.5 * unit) : 0;
    const slowed = g.time < e.slowUntil;
    const variant = e.flash > 0 ? 'white' : slowed ? 'ice' : e.elite ? 'elite' : null;
    const scale = e.elite ? 1.2 : 1;
    let tele = 0;
    if (e.state === 'tele' && !e.boss) tele = Math.round(Math.sin(t * 50) * 1.5 * unit);
    ctx.save();
    if (scale !== 1) {
      ctx.translate(this.sx(e.x), this.sy(e.y));
      ctx.scale(scale, scale);
      ctx.translate(-this.sx(e.x), -this.sy(e.y));
    }
    this.sprite(spr, e.x + tele / unit, e.y, { flip: e.face < 0, variant, dy: walk, alpha: e.def.ghost ? 0.62 : 1 });
    ctx.restore();
    if (g.time < e.burnUntil) {
      const m = FX_MANIFEST.burn;
      this.drawFxFrame('burn', Math.floor((g.time * m.fps + e.id * 3) % m.n), e.x, e.y + e.r * 0.6, 0, Math.max(0.8, e.r / 9));
    }
    if (e.state === 'tele' || e.atk > 0) { // surbrillance d'attaque
      ctx.fillStyle = 'rgba(255,120,60,0.18)';
      ctx.beginPath(); ctx.arc(this.sx(e.x), this.sy(e.y), (e.r + 3) * unit, 0, 6.3); ctx.fill();
    }
    if (e.hp < e.maxHp && !e.boss) {
      const bw = Math.round(e.r * 2 * unit), bx = this.sx(e.x) - bw / 2, by = this.sy(e.y - e.r - 7);
      ctx.fillStyle = '#0a0a12'; ctx.fillRect(bx - 1, by - 1, bw + 2, Math.max(3, 3 * unit * 0.6));
      ctx.fillStyle = e.elite ? '#ffb347' : '#e04040';
      ctx.fillRect(bx, by, Math.round(bw * Math.max(0, e.hp / e.maxHp)), Math.max(2, 3 * unit * 0.6 - 2));
    }
  }

  drawHazard(h, g) {
    if (!this.visible(h.x, h.y, h.r + 40)) return;
    const { ctx, unit } = this;
    const x = this.sx(h.x), y = this.sy(h.y);
    const dmg = h.damage > 0;
    const prog = dmg ? Math.min(1, h.t / Math.max(0.01, h.delay)) : 0.5 + 0.5 * Math.sin(h.t * 14);
    const flash = h.fired ? Math.max(0, h.fade / 0.2) : 0;
    const fill = flash > 0 ? `rgba(255,255,255,${0.5 * flash})` : `rgba(255,${dmg ? 110 : 160},50,${0.1 + 0.26 * prog})`;
    const stroke = `rgba(255,${dmg ? 130 : 180},70,${dmg ? 0.85 : 0.55})`;
    ctx.save();
    ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, 1.5 * unit);
    if (h.kind === 'circle') {
      ctx.beginPath(); ctx.arc(x, y, h.r * unit, 0, 6.3); ctx.fill(); ctx.stroke();
      if (dmg && !h.fired) { ctx.beginPath(); ctx.arc(x, y, h.r * unit * prog, 0, 6.3); ctx.fillStyle = `rgba(255,90,40,${0.25 * prog})`; ctx.fill(); }
    } else if (h.kind === 'cone') {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, h.r * unit, h.angle - h.w, h.angle + h.w); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (dmg && !h.fired) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, h.r * unit * prog, h.angle - h.w, h.angle + h.w); ctx.closePath();
        ctx.fillStyle = `rgba(255,90,40,${0.3 * prog})`; ctx.fill();
      }
    } else if (h.kind === 'rect') {
      ctx.translate(x, y); ctx.rotate(h.angle);
      ctx.fillRect(0, -h.w / 2 * unit, h.r * unit, h.w * unit);
      ctx.strokeRect(0, -h.w / 2 * unit, h.r * unit, h.w * unit);
    } else if (h.kind === 'line') {
      ctx.translate(x, y); ctx.rotate(h.angle);
      ctx.setLineDash([6 * unit, 4 * unit]);
      ctx.lineWidth = Math.max(1, 2 * unit);
      ctx.beginPath(); ctx.moveTo(8 * unit, 0); ctx.lineTo(h.r * unit, 0); ctx.stroke();
    }
    ctx.restore();
  }

  drawDrop(d, t) {
    if (!this.visible(d.x, d.y, 20)) return;
    const spr = this.sprites[d.kind === 'xp' ? 'gem' : d.kind];
    const bob = Math.round(Math.sin(t * 5 + d.x) * 1.5 * this.unit);
    this.sprite(spr, d.x, d.y, { dy: bob });
  }

  drawSlash(s) {
    const { ctx, unit } = this;
    const k = 1 - s.t / s.dur;
    ctx.save();
    ctx.globalAlpha = Math.max(0, k);
    ctx.strokeStyle = s.color;
    ctx.lineCap = 'butt';
    ctx.lineWidth = Math.max(2, 5 * unit * k);
    ctx.beginPath();
    ctx.arc(this.sx(s.x), this.sy(s.y), s.range * 0.85 * unit, s.angle - s.half, s.angle + s.half);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, 2 * unit);
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.sx(s.x), this.sy(s.y), s.range * 0.85 * unit, s.angle - s.half * 0.9, s.angle + s.half * 0.9);
    ctx.stroke();
    ctx.restore();
  }

  drawEcho(ec, g) {
    this.sprite(this.sprites.player, ec.x, ec.y, { variant: 'ice', alpha: 0.35, flip: Math.cos(ec.angle) < 0 });
  }

  drawOrb(o, t) {
    const { ctx, unit } = this;
    const x = this.sx(o.x), y = this.sy(o.y);
    const gr = ctx.createRadialGradient(x, y, 0, x, y, o.r * 2 * unit);
    gr.addColorStop(0, 'rgba(120,230,255,0.55)');
    gr.addColorStop(1, 'rgba(120,230,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(x - o.r * 2 * unit, y - o.r * 2 * unit, o.r * 4 * unit, o.r * 4 * unit);
    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(x - Math.round(5 * unit), y - Math.round(5 * unit), Math.round(10 * unit), Math.round(10 * unit));
    ctx.fillStyle = '#8fe8ff';
    ctx.fillRect(x - Math.round(4 * unit), y - Math.round(4 * unit), Math.round(8 * unit), Math.round(8 * unit));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - Math.round(2 * unit), y - Math.round(3 * unit), Math.round(3 * unit), Math.round(3 * unit));
  }

  drawWave(s) {
    const { ctx, unit } = this;
    ctx.save();
    ctx.translate(this.sx(s.x), this.sy(s.y));
    ctx.rotate(s.angle);
    if (s.kind === 'dagger') {
      ctx.restore();
      this.dagger(s.x, s.y, s.angle + (performance.now() / 1000) * 22, 1, true);
      return;
    }
    if (s.kind === 'arrow') {
      const u = (v) => v * unit;
      const special = s.fire ? 'fire_arrow' : s.volt ? 'volt_arrow' : s.homing > 0 ? 'homing_arrow' : null;
      if (special && this.fxImgs[special]) {
        ctx.restore();
        const m = FX_MANIFEST[special];
        this.drawFxFrame(special, Math.floor((performance.now() / 1000) * m.fps + s.x) % m.n, s.x, s.y, s.angle, 1);
        ctx.save();
        ctx.translate(this.sx(s.x), this.sy(s.y));
        ctx.rotate(s.angle);
      }
      const piercing = s.pierce > 0;
      ctx.lineCap = 'butt';
      ctx.strokeStyle = '#0a0a12'; ctx.lineWidth = Math.max(3, u(3.6));
      ctx.beginPath(); ctx.moveTo(-u(11), 0); ctx.lineTo(u(6), 0); ctx.stroke();
      ctx.strokeStyle = piercing ? '#ffe9a8' : '#f0e2c0'; ctx.lineWidth = Math.max(1, u(1.6));
      ctx.beginPath(); ctx.moveTo(-u(10), 0); ctx.lineTo(u(5), 0); ctx.stroke();
      ctx.fillStyle = '#0a0a12'; // pointe
      ctx.beginPath(); ctx.moveTo(u(9.5), 0); ctx.lineTo(u(3), -u(3.6)); ctx.lineTo(u(3), u(3.6)); ctx.closePath(); ctx.fill();
      ctx.fillStyle = piercing ? '#ff9a4a' : '#cfe3f5';
      ctx.beginPath(); ctx.moveTo(u(8), 0); ctx.lineTo(u(4), -u(2.2)); ctx.lineTo(u(4), u(2.2)); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c0485a'; // empennage
      ctx.fillRect(-u(11), -u(2), u(3), u(1.2)); ctx.fillRect(-u(11), u(0.8), u(3), u(1.2));
    } else {
      ctx.strokeStyle = 'rgba(95,216,255,0.95)';
      ctx.lineWidth = Math.max(2, 4 * unit);
      ctx.beginPath(); ctx.arc(-s.r * unit * 0.6, 0, s.r * unit * 1.4, -0.9, 0.9); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, 1.5 * unit);
      ctx.beginPath(); ctx.arc(-s.r * unit * 0.6, 0, s.r * unit * 1.4, -0.7, 0.7); ctx.stroke();
    }
    ctx.restore();
  }

  drawFx(f) {
    const m = FX_MANIFEST[f.name];
    if (!m) return;
    const i = Math.floor(f.t * m.fps);
    this.drawFxFrame(f.name, m.loop ? i % m.n : Math.min(m.n - 1, i), f.x, f.y, f.angle, f.scale, f.scaleY);
  }

  /** Dessine l'image i d'une bande pixelfx, ancrée sur son point d'origine, à l'échelle du pixel art. */
  drawFxFrame(name, i, x, y, angle = 0, scale = 1, scaleY = 1) {
    const img = this.fxImgs[name], m = FX_MANIFEST[name];
    if (!img || !m) return;
    const k = ART_UNIT * this.unit * scale;
    if (!this.visible(x, y, Math.max(m.w, m.h) * ART_UNIT * scale)) return;
    const { ctx } = this;
    ctx.save();
    ctx.translate(this.sx(x), this.sy(y));
    if (scaleY !== 1) ctx.scale(1, scaleY);
    if (angle) ctx.rotate(angle);
    ctx.drawImage(img, i * m.w, 0, m.w, m.h, Math.round(-m.px * k), Math.round(-m.py * k), Math.round(m.w * k), Math.round(m.h * k));
    ctx.restore();
  }

  /** Dague en pixel art, pointe vers +x. */
  dagger(x, y, ang, alpha = 1, glow = false) {
    const { ctx, unit } = this, u = (v) => Math.round(v * unit);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(this.sx(x), this.sy(y));
    ctx.rotate(ang);
    if (glow) { ctx.fillStyle = 'rgba(155,220,255,0.35)'; ctx.fillRect(u(-7), u(-4), u(22), u(8)); }
    ctx.fillStyle = '#0a0a12'; ctx.fillRect(u(-7), u(-2.5), u(21), u(5));
    ctx.fillStyle = '#d0d8e6';
    ctx.beginPath(); ctx.moveTo(u(-1), u(-1.6)); ctx.lineTo(u(13), 0); ctx.lineTo(u(-1), u(1.6)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(u(0), u(-1), u(9), Math.max(1, u(0.8)));
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(u(-2.5), u(-4), u(2), u(8)); // garde
    ctx.fillStyle = '#6e5a4a'; ctx.fillRect(u(-7), u(-1.2), u(4.5), u(2.4)); // poignée
    ctx.restore();
  }

  drawDaggers(g) {
    const ms = g.meleeSys;
    if (!ms.daggers.length) return;
    const p = g.player, R = 46;
    for (const d of ms.daggers) {
      for (let k = 3; k >= 1; k--) { // traînée
        const a = d.a - k * 0.16;
        this.dagger(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, a + Math.PI / 2, 0.12 * (4 - k), false);
      }
      this.dagger(d.x, d.y, d.a + Math.PI / 2, 1, true);
    }
  }

  drawObstacles(g, t) {
    const { ctx, unit } = this;
    const glow = g.obstacles.moving;
    for (const o of g.obstacles.list) {
      if (o.w <= 2 || o.h <= 2 || !this.visible(o.x, o.y, Math.max(o.w, o.h))) continue;
      const x = this.sx(o.x - o.w / 2), y = this.sy(o.y - o.h / 2), w = Math.round(o.w * unit), h = Math.round(o.h * unit);
      const lip = Math.round(Math.min(10, o.h * 0.35) * unit);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(x + Math.round(3 * unit), y + Math.round(5 * unit), w, h); // ombre
      ctx.fillStyle = '#0a0a12'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = '#2c2c38'; ctx.fillRect(x, y, w, h); // flanc
      ctx.fillStyle = '#5c5c6b'; ctx.fillRect(x, y, w, h - lip); // dessus
      ctx.fillStyle = '#7d7d8c'; ctx.fillRect(x, y, w, Math.max(1, Math.round(2 * unit))); // arête éclairée
      ctx.fillStyle = '#42424f';
      for (let cx = 8; cx < o.w - 4; cx += 14) ctx.fillRect(x + Math.round(cx * unit), y + Math.round(4 * unit), Math.max(1, Math.round(unit)), Math.max(1, h - lip - Math.round(7 * unit)));
      if (glow) { // runes qui s'allument quand les blocs bougent
        const a = 0.45 + 0.35 * Math.sin(t * 6 + o.x * 0.05);
        ctx.fillStyle = `rgba(160,112,224,${a})`;
        const rw = Math.max(2, Math.round(4 * unit));
        ctx.fillRect(Math.round(x + w / 2 - rw / 2), y + h - lip + Math.round(unit), rw, Math.max(2, lip - Math.round(2 * unit)));
      }
    }
  }

  drawRing(r) {
    const { ctx, unit } = this, k = Math.min(1, r.t / r.dur);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = r.color; ctx.lineWidth = Math.max(2, 3 * unit);
    ctx.beginPath(); ctx.arc(this.sx(r.x), this.sy(r.y), r.r * (0.4 + 0.6 * k) * unit, 0, 6.3); ctx.stroke();
    ctx.restore();
  }

  drawBolt(b) {
    const { ctx, unit } = this, rng = createRng(b.seed + Math.floor(b.t * 30));
    const pts = [];
    for (let i = 0; i < b.pts.length - 1; i++) {
      const [x0, y0] = b.pts[i], [x1, y1] = b.pts[i + 1];
      const n = 6;
      for (let j = 0; j < n; j++) {
        const k = j / n, off = j === 0 ? 0 : (rng() - 0.5) * 14;
        const nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1;
        pts.push([x0 + (x1 - x0) * k + (nx / l) * off, y0 + (y1 - y0) * k + (ny / l) * off]);
      }
    }
    pts.push(b.pts[b.pts.length - 1]);
    ctx.save();
    ctx.lineJoin = 'miter';
    for (const [col, w] of [['rgba(232,162,24,0.55)', 5], ['#ffd23c', 2.5], ['#ffffff', 1]]) {
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, w * unit);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(this.sx(x), this.sy(y)) : ctx.moveTo(this.sx(x), this.sy(y))));
      ctx.stroke();
    }
    ctx.restore();
  }

  drawShot(s) {
    const { ctx, unit } = this;
    const x = this.sx(s.x), y = this.sy(s.y), r = Math.round((s.r + 1) * unit);
    ctx.fillStyle = '#0a0a12'; ctx.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2);
    ctx.fillStyle = '#ffb347'; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = '#fff2c0'; ctx.fillRect(x - Math.round(r / 2), y - Math.round(r / 2), r, r);
  }

  drawParticles(g) {
    const { ctx, unit } = this;
    for (const q of g.particles.items) {
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      const s = Math.max(1, Math.round(q.size * unit * 1.5));
      ctx.fillRect(this.sx(q.x), this.sy(q.y), s, s);
    }
    ctx.globalAlpha = 1;
  }

  drawTexts(g) {
    const { ctx, unit } = this;
    ctx.textAlign = 'center';
    for (const t of g.texts.items) {
      ctx.globalAlpha = Math.min(1, t.life * 2);
      ctx.font = `bold ${Math.round((t.big ? 13 : 10) * unit)}px monospace`;
      ctx.lineWidth = Math.max(2, 2.5 * unit);
      ctx.strokeStyle = '#0a0a12';
      ctx.strokeText(t.text, this.sx(t.x), this.sy(t.y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, this.sx(t.x), this.sy(t.y));
    }
    ctx.globalAlpha = 1;
  }
}
