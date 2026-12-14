// Événements de vague : salves d'ennemis lisibles qui ponctuent le flux continu.
export const WAVES = {
  first: 45, // premier événement à 45 s
  every: 45,
  patterns: ['ring', 'line', 'cluster'],
  types: ['charognard', 'traqueur'],
  count: (t) => Math.min(24, 6 + Math.floor(t / 60) * 2),
};
