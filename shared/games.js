// Every game, the referee it needs, and the words every screen uses for it.
import { Match } from './match.js'; import { Arena } from './arena.js'; import { Bout } from './bout.js';
/**
 * name: in full. tab: one short word for small buttons. go: on big buttons. ask: a question, as someone says it. want: what they want from you, after their name.
 * say: which phrase from shared/town.js goes with it. music: the loop it plays (dance has its songs). art: pictures in public/art. how: the whole explanation. guide: has the hands-on guide.
 */
export const GAMES = {
  dance: { name: 'Dance battle', tab: 'Dance', go: 'Dance!', ask: 'Dance battle?', want: 'challenges you!', say: 1, music: null, art: ['dance-0', 'dance-1', 'dance-2'], guide: true, note: 'Move in front of the camera', how: ['Copy the big picture when it reaches the frame', 'Go wild when it is your solo', 'Super full? Jump, or press Super'] },
  tennis: { name: 'Tennis', tab: 'Tennis', go: 'Tennis!', ask: 'Tennis?', want: 'challenges you!', say: 2, music: 'court', art: ['tennis-0', 'tennis-1', 'tennis-1'], guide: true, note: 'Swing your arm at the camera', how: ['Swing when the ball gets to you', 'Swing left or right to aim', 'First to 5 points wins'] },
  zombies: { name: 'Zombies', tab: 'Zombies', go: 'Zombies!', ask: 'Fight zombies together?', want: 'wants you on the team!', say: 16, music: 'fright', art: ['zombies-0', 'zombies-1', 'zombies-0'], team: true, note: 'Point at the camera with one hand', how: ['Point your hand: it aims and shoots', 'Make a fist to walk', 'Too close? Punch the air', 'Friend down? Stand next to them'] },
  blast: { name: 'Blaster duel', tab: 'Blasters', go: 'Blast!', ask: 'Blaster duel?', want: 'challenges you!', say: 17, music: 'fright', art: ['blast-0', 'blast-1', 'blast-0'], note: 'Point at the camera with one hand', how: ['Point your hand: it aims and shoots', 'Make a fist to walk', 'Splat them before they splat you'] },
  fight: { name: 'Super fight', tab: 'Fight', go: 'Fight!', ask: 'Super fight?', want: 'challenges you!', say: 18, music: 'ring', art: ['fight-0', 'fight-1', 'fight-2'], note: 'Punch at the camera', how: ['Punch the air to punch', 'Open palm blocks, dropping your hand ducks', 'Hold a fist to power up, then punch', 'Win 2 rounds'] },
};
export const isGame = (g) => typeof g === 'string' && Object.hasOwn(GAMES, g);
export const referee = (o) => new ({ zombies: Arena, blast: Arena, fight: Bout }[o.game] || Match)(o);
const some = (n, one, many = `${one}s`) => `${(n || 0).toLocaleString('en')} ${n === 1 ? one : many}`;
/** What the end screens say to whoever sits in `seat`. res: win, lose or tie. word: the giant word. line: under it. title and lines: the results card. big: the number for each seat, unit: what each counts. */
const units = (l, one) => l.map((n) => (n === 1 ? one : `${one}s`)), real = (l, or) => { const x = l.filter(([n]) => n > 0).map(([n, w]) => some(n, w)); return x.length ? x : [or]; };
export function tale(game, m, seat) {
  const me = m.scores[seat], them = m.scores[1 - seat], st = m.stats?.[seat] || {}, won = m.winner === seat, res = m.winner < 0 ? 'tie' : won ? 'win' : 'lose';
  if (m.winner === -2) {
    const n = m.wave || 0, hits = (m.stats || [{}, {}]).map((s) => s.best || 0), saves = (m.stats || []).reduce((a, s) => a + (s.supers || 0), 0), all = (m.stats || []).reduce((a, s) => a + (s.best || 0), 0);
    return { res: m.saved || n >= 5 ? 'win' : 'team', word: m.saved ? 'You saved the fair!' : `Wave ${n}!`, line: `${some(all, 'monster')} splatted together`, title: m.saved ? 'You saved the fair!' : n >= 5 ? `Wave ${n}! What a team!` : `You made it to wave ${n}`, big: hits, unit: units(hits, 'splat'), lines: real([[st.perfect, 'head bonk'], [saves, 'rescue']], 'Next time, aim for the hats') };
  }
  const of = { dance: { line: `by ${Math.abs(me - them).toLocaleString('en')} points`, unit: 'point', lines: st.best ? [`Best streak ${st.best}`, ...(st.perfect ? [some(st.perfect, 'perfect')] : []), ...(st.supers ? [some(st.supers, 'super')] : [])] : ['Move right when the picture reaches the frame'] }, tennis: { line: `${me} – ${them}`, unit: 'point', lines: [`Longest rally ${some(st.best, 'shot')}`, ...(st.fast ? [`Fastest ${Math.round(st.fast)} km/h`] : [])] }, blast: { line: `${me} – ${them}`, unit: 'splat', lines: real([[st.perfect, 'head bonk']], 'Next time, aim for the head') }, fight: { line: `${me} – ${them}`, unit: 'round', lines: st.best ? [`${some(st.best, 'hit')} landed`, ...(st.perfect ? [some(st.perfect, 'counter')] : [])] : ['Keep punching, you will get them'] } }[game];
  return { res, word: { win: 'You win!', lose: 'You lose!', tie: 'It’s a tie!' }[res], title: { win: 'You win!', lose: 'Beat them this time!', tie: 'A perfect tie!' }[res], big: m.scores, unit: units(m.scores, of.unit), lines: of.lines, line: res === 'win' ? of.line : res === 'tie' ? 'Exactly the same score!' : 'Get them next time!' };
}
