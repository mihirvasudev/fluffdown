// Every game and the referee it needs.
import { Match } from './match.js'; import { Arena } from './arena.js'; import { Bout } from './bout.js';
export const GAMES = { dance: { name: 'Dance battle', ask: 'Dance battle?' }, tennis: { name: 'Tennis', ask: 'Tennis?' }, zombies: { name: 'Zombies', ask: 'Fight zombies together?', team: true }, blast: { name: 'Blaster duel', ask: 'Blaster duel?' }, boxing: { name: 'Boxing', ask: 'Boxing match?' } };
export const isGame = (g) => typeof g === 'string' && Object.hasOwn(GAMES, g);
export const referee = (o) => new ({ zombies: Arena, blast: Arena, boxing: Bout }[o.game] || Match)(o);
