// Pixel art défini par code : 1 caractère = 1 pixel d'art (2 unités monde). '.' = transparent.
// Remplaçable par des PNG via assets/sprites/manifest.json (voir README).
export const PALETTE = {
  k: '#0a0a12', K: '#1a1a2a', a: '#8fa0b8', A: '#cfdcf0', b: '#4c5870', B: '#2e3648',
  p: '#6a3fa0', P: '#3d2670', c: '#5fd8ff', C: '#2a8fb8', r: '#e04040', R: '#7a1c28',
  o: '#ffb347', O: '#c0701f', g: '#6a9a50', G: '#34552c', s: '#d4a982', S: '#9a7352',
  w: '#f2f2f2', y: '#ffd84a', Y: '#b8901c', n: '#262e55', m: '#d8cfb8', M: '#8f866e',
  e: '#6e5a4a', E: '#3e3228', v: '#a070e0',
};

export const SPRITE_DEFS = {
  player: { rows: [
    '....kkkk....',
    '...kbaabk...',
    '..kbaAAabk..',
    '..kbkccbbk..',
    '...kbbbbk...',
    '.kkkbaabkk..',
    'kPPkbaabkak.',
    'kPPkbccbkak.',
    'kPPkbaabk.k.',
    '.kPkbbbbk...',
    '..kkbkkbk...',
    '..kbbkkbbk..',
    '..kbbk.kbbk.',
    '..kkkk.kkkk.',
  ] },
  charognard: { mirror: true, rows: [
    '...kkk', '..kggg', '.kgGgg', '.kgrgr', '.kgggg', '..kgmm', '.kkggg', 'kgkgGg', 'kg.kGg', '.k.kgg', '...kkk',
  ] },
  traqueur: { mirror: true, rows: [
    '..k...', '.kRk.k', '.kRRkk', '.kRrrr', '.kwrRr', '..kRrr', '.kkRRR', 'kR.kkk', 'k...kR',
  ] },
  arbaletrier: { rows: [
    '....kkkk....',
    '...knnnnk...',
    '..knnnnnnk..',
    '..knkssknk..',
    '..knnsssnk..',
    '...knnnnk...',
    '..kbnnnnbkk.',
    '.kbbnaanbkak',
    '.kbbnnnnbkoa',
    '.kbbnnnnb.ko',
    '..kbnnnnbk..',
    '..kbbkkbbk..',
    '..kkkkkkkk..',
  ] },
  brute: { mirror: true, rows: [
    '..kkkkkk', '.kEeeeee', 'kEeeEeee', 'kEerReRe', 'kEeeeeee', '.kEemmmm', 'kkEeeeee',
    'kEkEeeee', 'kEkEEeEe', 'kEkeeeEe', 'kEkEeeee', '.kkEEeEe', '.kEkkEEe', '..kk.kkk',
  ] },
  sorcier: { mirror: true, rows: [
    '...kkk', '..kPpp', '.kPpvp', '.kPkvk', '.kPnnn', '..kPpp', '.kPpvp', 'kPpPpp',
    'kPpvpP', 'kPpPpp', 'kPpppP', 'kPPPPP', '.kPPPP', '..kkkk',
  ] },
  gardien: { mirror: true, rows: [
    'kk..........',
    'kbk.....kkkk',
    '.kbk..kkbbbb',
    '.kbbkkbbaaaa',
    '..kbbbbaAAAA',
    '..kbbaaAkkkk',
    '..kbbaaAkccc',
    '...kbbaaAAAA',
    '....kkbbbbbb',
    '..kkkbbaaaaa',
    '.kPPkbbaaAAA',
    'kPPPkbbaAccC',
    'kPPPkbbaAcCC',
    'kPPPkbbaaAAA',
    'kPPPkbbaaaaa',
    '.kPkkbbbbbbb',
    '..kbbbkkbbbb',
    '..kbbbkabbaa',
    '..kbbbk.kbbb',
    '..kbbbk.kkkk',
    '..kbbbk.....',
    '.kbbbbk.....',
    '.kbbbbbk....',
    '.kkkkkkk....',
  ] },
  gem: { rows: ['..c..', '.cwC.', 'cwcCC', '.cCC.', '..C..'] },
  coin: { rows: ['.kkkk.', 'kyyyyk', 'kywYyk', 'kyyYyk', 'kyyyYk', '.kkkk.'] },
  heart: { rows: ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'] },
};

/** Développe les moitiés symétriques ; renvoie des lignes de même largeur. */
export function expandRows(def) {
  return def.mirror ? def.rows.map((r) => r + [...r].reverse().join('')) : def.rows;
}
