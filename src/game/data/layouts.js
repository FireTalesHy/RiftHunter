// Dispositions des obstacles (blocs de pierre). Une par vague (1 à 5), une pour le boss.
// at(i, t) renvoie le bloc i ({ x, y, w, h }, centre et taille) au temps t écoulé dans la vague.
// Le centre de l'arène reste dégagé (rayon ~150) pour que le héros puisse toujours s'y replier.
const TAU = Math.PI * 2;
export const OBSTACLE_COUNT = 12;
const sq = (x, y, s) => ({ x, y, w: s, h: s });

const RUINS = [[-300, -260], [290, -300], [-360, 60], [360, 40], [-220, 300], [240, 310],
  [0, -380], [0, 390], [-420, -400], [420, -410], [-430, 410], [430, 400]];

export const LAYOUTS = [
  { name: 'Ruines', moving: false, at: (i) => sq(RUINS[i][0], RUINS[i][1], i < 6 ? 46 : 36) },
  {
    name: 'Couloirs coulissants', moving: true,
    at: (i, t) => {
      if (i < 8) {
        const row = i >> 1, side = i & 1 ? 1 : -1;
        return { x: side * 230 + Math.sin(t * 0.7 + row * 1.3) * 110, y: [-330, -170, 170, 330][row], w: 200, h: 26 };
      }
      const c = [[-440, -60], [440, 60], [-440, 60], [440, -60]][i - 8];
      return sq(c[0], c[1], 34);
    },
  },
  {
    name: 'Anneau tournant', moving: true,
    at: (i, t) => { const a = (i / OBSTACLE_COUNT) * TAU + t * 0.28; return sq(Math.cos(a) * 250, Math.sin(a) * 250, 40); },
  },
  {
    name: 'Croix pulsante', moving: true,
    at: (i, t) => {
      const k = i >> 2, a = (i % 4) * (TAU / 4) + TAU / 8;
      const d = 230 + k * 105 + Math.sin(t * 1.1 + k) * 35;
      return sq(Math.cos(a) * d, Math.sin(a) * d, 48);
    },
  },
  {
    name: 'Étau', moving: true,
    at: (i, t) => {
      const side = i < 6 ? -1 : 1, k = i % 6;
      return { x: -375 + k * 150, y: side * (300 - 110 * (0.5 + 0.5 * Math.sin(t * 0.55 + k * 0.5))), w: 56, h: 30 };
    },
  },
];

const CORNERS = [[-330, -330], [330, -330], [-330, 330], [330, 330]];
export const BOSS_LAYOUT = {
  name: 'Arène du boss', moving: false,
  at: (i) => { const c = CORNERS[i % 4]; return i < 4 ? sq(c[0], c[1], 64) : { x: c[0], y: c[1], w: 0, h: 0 }; },
};
