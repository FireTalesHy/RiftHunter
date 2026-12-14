// Biomes (arènes) : sol, ambiance, ennemis propres, boss et difficulté. Débloqués en battant le 1er boss du biome précédent.
export const BIOMES = [
  {
    id: 'cryptes', name: 'Cryptes du Rift', icon: '🕯️', color: '#8a6bd6', mult: 1,
    desc: 'Les salles englouties où le Rift s\'est ouvert. Charognards, sorciers et le Gardien.',
    floor: { base: '#15151f', a: '#1b1b2a', b: '#10101a', joint: '#0a0a12', hi: '#22223a', crack: '#07070d', vein: '#2b2e5a', glow: '#6a4ad0' },
    rift: '140,90,255', obstacle: { top: '#5c5c6b', side: '#2c2c38', edge: '#7d7d8c', rune: '160,112,224' },
    extra: [], bosses: ['gardien', 'liche', 'colosse'], unlock: null,
  },
  {
    id: 'glacier', name: "Glacier d'Ombre", icon: '❄️', color: '#7cd4ff', mult: 1.3,
    desc: 'Un lac gelé sous une aurore morte. Loups de givre, élémentaires de glace et la Reine de givre.',
    floor: { base: '#0e1828', a: '#111e31', b: '#0a121f', joint: '#060c16', hi: '#18293f', crack: '#5a9ac8', vein: '#24507a', glow: '#4a9ad8' },
    rift: '120,200,255', obstacle: { top: '#9ab8d8', side: '#3a5878', edge: '#d8f0ff', rune: '124,212,255' },
    extra: ['loup_givre', 'elementaire_glace'], bosses: ['reine_givre', 'gardien', 'liche'], unlock: 'cryptes',
  },
  {
    id: 'forge', name: 'Forge infernale', icon: '🌋', color: '#ff7a2a', mult: 1.65,
    desc: 'Des coulées de lave entre les enclumes. Diablotins, golems de magma et le Seigneur de la forge.',
    floor: { base: '#190e0c', a: '#1f110e', b: '#120907', joint: '#0a0404', hi: '#2a1712', crack: '#c84a18', vein: '#7a240a', glow: '#e05a1a' },
    rift: '255,110,40', obstacle: { top: '#6a4a40', side: '#2e1c18', edge: '#a87060', rune: '255,140,60' },
    extra: ['diablotin', 'golem_magma'], bosses: ['seigneur_forge', 'colosse', 'gardien'], unlock: 'glacier',
  },
  {
    id: 'jardin', name: 'Jardin putride', icon: '🍄', color: '#8ae070', mult: 2,
    desc: 'Une serre pourrie qui respire. Spores, lianes et la Mère-racine.',
    floor: { base: '#0e140c', a: '#121a10', b: '#0a0f08', joint: '#050804', hi: '#1a2614', crack: '#6a9a2a', vein: '#2f5016', glow: '#6ab040' },
    rift: '140,230,90', obstacle: { top: '#4f6a3a', side: '#22301a', edge: '#7ca058', rune: '168,224,74' },
    extra: ['spore', 'liane'], bosses: ['mere_racine', 'liche', 'seigneur_forge'], unlock: 'forge',
  },
];
export const BIOME_BY_ID = Object.fromEntries(BIOMES.map((b) => [b.id, b]));
