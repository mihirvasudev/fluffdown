/** Your own island: the pure rules, no pictures, no clock of its own, no dice. The server decides with them, the page only draws with them (and plays by them alone when there is no server). */
import { GROWS, HAND, SEEDS, WEATHER } from './ring.js';
/** Pots; steps until something is ripe, and how many the very first plant needs; when the cloud can rain again without a match (ms); from when on a break counts as "away"; one step for each so many ms away; how many of a kind fit into a hand (HAND, 3) and, once there is a home, into its bag; how many pieces of news wait for you; and up to how many things in the book a home counts as young: until then every match brings a partner for the seed it gave. */
export const YOUNG = 5, POTS = 4, STEPS = 3, FIRST_STEPS = 1, CUP = 3600000, AWAY = 1800000, NIGHT = 7200000, BAG = 99, NEWS = 12, FLUFF = 'fluff';
/** The chain: ms from one thing to the next, and how many take part at most. */
export const GAP = 350, LINKS = 6;
/** The twelve: where each one lives (for ever, facing one way), what it gives in a chain and what it hears. Kind of seed and weather come from GROWS, the list of the ring. */
const LIVES = {
  'jelly-armchair': ['seat', 'ball', 'beat ball light boo'], 'disco-lamp': ['lamp', 'light', 'beat light ball'], 'puddle-piano': ['stage', 'beat', 'drip puff light boo'],
  trampomelon: ['lawn', 'ball', 'ball beat drip puff boo'], 'yawning-moon': ['hang', 'boo', 'light boo puff drip beat'], 'fish-window': ['window', 'drip', 'ball drip light puff boo'],
  'beach-ghost': ['step', 'boo', 'boo ball puff'], 'tuck-in-bed': ['nook', 'boo', 'boo puff beat'], 'grumble-rug': ['rug', 'puff', 'ball beat drip boo'],
  'hothead-toaster': ['table', 'puff', 'puff ball boo'], 'cuckoo-chop': ['wall', 'beat', 'beat light ball boo'], 'huffy-kettle': ['shelf', 'puff', 'drip puff boo'],
};
export const THINGS = Object.fromEntries(SEEDS.flatMap((k) => GROWS[k].map((g, w) => [g, { k, w, place: LIVES[g][0], gives: LIVES[g][1], hears: LIVES[g][2].split(' ') }])));
/** In the order of the book. */
export const NAMES = Object.keys(THINGS), PLACES = NAMES.map((g) => THINGS[g].place);
/** Which places are neighbours in a chain. */
export const PATHS = [['step', 'seat'], ['seat', 'lamp'], ['lamp', 'stage'], ['stage', 'nook'], ['nook', 'shelf'], ['shelf', 'window'], ['window', 'hang'], ['hang', 'wall'], ['wall', 'seat'], ['hang', 'rug'], ['rug', 'table'], ['table', 'nook'], ['rug', 'stage'], ['window', 'lawn'], ['lawn', 'table'], ['step', 'lawn']];
const whole = (v, n) => Number.isInteger(v) && v >= 0 && v < n, own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), isBag = (k) => k === FLUFF || SEEDS.includes(k);

// ---------- a home ----------
/** A new one, with the one seed everybody begins with. seeds: { dance: 1 }; fluff: copycat fluffs; got: { thing: 1 first coat, 3 both }; wear: { thing: 1 } for whoever wears the second; cup: when you last watered (0: the cloud is fresh); at: when the garden last moved; wind: when a seed last blew over the fence. */
export const fresh = () => ({ seeds: { dance: 1 }, fluff: 0, pots: Array(POTS).fill(null), got: {}, wear: {}, cup: 0, begun: false, at: 0, wind: 0, news: [] });
/** Has anything happened here that is worth keeping? A seed in the hand alone is not. */
export const worth = (h) => h.begun || h.pots.some(Boolean) || Object.keys(h.got).length > 0;
/** What was read from a disk, made into what these rules can give. Nothing in it is believed: an unknown thing, a fifth pot or a million seeds are simply not there. */
export function tidy(raw, now = Infinity) {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, h = fresh(), n = (v, most) => (Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0), time = (v) => n(v, Math.min(now, 8.64e15));
  h.seeds = {}; for (const k of SEEDS) { const v = own(r.seeds || {}, k) ? n(r.seeds[k], BAG) : 0; if (v) h.seeds[k] = v; } h.fluff = n(r.fluff, BAG); h.begun = r.begun === true; for (const k of ['cup', 'at', 'wind']) h[k] = time(r[k]);
  for (const g of NAMES) { const v = own(r.got || {}, g) ? r.got[g] : 0; if (v === 1 || v === 3) h.got[g] = v; if (v === 3 && own(r.wear || {}, g) && r.wear[g] === 1) h.wear[g] = 1; }
  h.pots = Array.from({ length: POTS }, (_, i) => { const p = Array.isArray(r.pots) ? r.pots[i] : null; if (!p || !Array.isArray(p.l) || p.l.length < 1 || p.l.length > 2 || !p.l.every(isBag) || !whole(p.w, 3) || (p.l.length === 2 && !kindOf(p.l))) return null; return { l: [...p.l], w: p.w, n: p.l.length === 2 ? n(p.n, STEPS) : 0, need: p.need === FIRST_STEPS ? FIRST_STEPS : STEPS }; });
  h.news = (Array.isArray(r.news) ? r.news : []).map(cleanNews).filter(Boolean).slice(-NEWS); return h;
}
const cleanNews = (m) => { if (!m || typeof m !== 'object') return null; const { e, g, i, k, who } = m, I = whole(i, POTS), K = SEEDS.includes(k); return e === 'came' && own(THINGS, g) ? { e, g } : e === 'night' && I ? { e, i } : e === 'blown' && I && K ? { e, i, k } : e === 'wind' && K ? { e, k } : e === 'ripe' && I ? { e, i } : e === 'guest' && typeof who === 'string' && /^[0-9a-f]{24}$/.test(who) ? { e, who, n: (Array.isArray(m.n) ? m.n : []).filter((x) => whole(x, POTS)).slice(0, POTS) } : null; };
/** Something happened while you were not looking. The oldest makes room, but never the thing that waits at the door. */
function tell(h, m) { if (m.e === 'ripe' && h.news.some((x) => x.e === 'ripe' && x.i === m.i)) return; h.news.push(m); while (h.news.length > NEWS) h.news.splice(Math.max(0, h.news.findIndex((x) => x.e !== 'came')), 1); }

// ---------- crossing ----------
/** The kind that two in a pot make: twice the same, or a seed and the fluff that copies it. Two different ones make nothing yet (step 3), and two fluffs wait for a seed. */
export function kindOf(l) { const s = l.filter((k) => k !== FLUFF); return s.length && s.every((k) => k === s[0]) && SEEDS.includes(s[0]) ? s[0] : null; }
/** Two seeds and a weather (0 sun, 1 moon, 2 rain): what comes out, or null. */
export const cross = (a, b, w) => (isBag(a) && isBag(b) && whole(w, WEATHER.length) && kindOf([a, b]) ? GROWS[kindOf([a, b])][w] : null);
/** What a pot is going to be. For a seed that is still alone: what it will be with a fluff. Null for a fluff alone. */
export const thingIn = (p) => (p && kindOf(p.l) ? GROWS[kindOf(p.l)][p.w] : null);
export const grows = (p) => !!p && p.l.length === 2, ripe = (p) => grows(p) && p.n >= p.need;
/** How far along, as src/island.js draws it: 0 only soil, 1 a nose, 2 up to its elbows, 3 ripe. */
export const stage = (p) => (!grows(p) ? 0 : ripe(p) ? 3 : Math.min(2, p.n));
const pair = (h, p) => { if (!h.begun) { h.begun = true; p.need = FIRST_STEPS; } return p; };
const potted = (h, g) => h.pots.some((p) => grows(p) && thingIn(p) === g);
/** Which things of a kind are still missing, and which only lack their second coat. */
const missing = (h, k) => GROWS[k].filter((g) => !h.got[g] && !potted(h, g)), coats = (h, k) => GROWS[k].filter((g) => h.got[g] !== 3 && !potted(h, g));
/** Where the cord starts: a weather whose thing is missing, else one whose second coat is, else the sun. */
export function cordAt(h, k) { if (!own(GROWS, k)) return 0; const g = missing(h, k)[0] ?? coats(h, k)[0]; return g ? THINGS[g].w : 0; }
/** The kind of seed that helps most: it makes something new with what you hold, else it is of the emptiest page. */
export function fits(h) {
  const can = (k) => +(h.seeds[k] > 0 || h.fluff > 0 || h.pots.some((p) => p && !grows(p) && (p.l[0] === k || p.l[0] === FLUFF))), score = (k) => { const m = missing(h, k).length; return [m && can(k) ? 1 : 0, m, coats(h, k).length, -(h.seeds[k] || 0)]; };
  return [...SEEDS].sort((a, b) => { const x = score(a), y = score(b), i = x.findIndex((v, j) => v !== y[j]); return i < 0 ? 0 : y[i] - x[i]; })[0];
}
/** What the one button would plant: { i: pot, l: what goes in now, w, g: what it will be }, or null. First something new, then a second coat, then whatever there is; a real pair before a fluff; a seed alone only if nothing else can be done. */
export function plan(h) {
  const l = [], free = h.pots.findIndex((p) => !p), add = (i, put, k, base, w) => { const g = missing(h, k)[0] ?? coats(h, k)[0] ?? GROWS[k][w ?? 0]; l.push({ v: base + (missing(h, k).length ? 8 : coats(h, k).length ? 4 : 0), i, l: put, w: THINGS[g].w, g }); };
  h.pots.forEach((p, i) => { if (!p || grows(p)) return; if (p.l[0] === FLUFF) { for (const k of SEEDS) if (h.seeds[k] > 0) add(i, [k], k, 3); } else if (h.seeds[p.l[0]] > 0) add(i, [p.l[0]], p.l[0], 3, p.w); else if (h.fluff) add(i, [FLUFF], p.l[0], 2, p.w); });
  if (free >= 0) for (const k of SEEDS) { if (h.seeds[k] > 1) add(free, [k, k], k, 1); else if (h.seeds[k] > 0 && h.fluff) add(free, [k, FLUFF], k, 0); }
  if (l.length) { const { v, ...best } = l.sort((a, b) => b.v - a.v)[0]; return best; }
  const k = SEEDS.filter((q) => h.seeds[q] > 0).sort((a, b) => missing(h, b).length - missing(h, a).length)[0]; if (free < 0) return null; if (k) { const w = cordAt(h, k); return { i: free, l: [k], w, g: GROWS[k][w] }; } return h.fluff && !h.pots.some((p) => p?.l[0] === FLUFF && p.l.length < 2) ? { i: free, l: [FLUFF], w: 0, g: null } : null;
}
/** Does this plan put two together, so that something grows? */
export const pairs = (h, p) => !!p && (p.l.length > 1 || !!h.pots[p.i]);
/** The seed that has nobody: nothing can be paired, and this kind waits, in a pot or in the hand. Null if something can grow, or if there is no seed at all. Of several that would help just as much it is not the one everybody begins with, but the one that was won. */
export function lonely(h) { if (pairs(h, plan(h))) return null; const l = h.pots.filter((p) => p && !grows(p)).map((p) => p.l[0]); if (h.pots.some((p) => !p)) l.push(...SEEDS.filter((k) => h.seeds[k] > 0).reverse()); const v = (k) => missing(h, k).length * 4 + coats(h, k).length; return l.filter((k) => k !== FLUFF).sort((a, b) => v(b) - v(a))[0] ?? null; }

// ---------- what happens ---------- Each takes the home, the time and what somebody wants, and returns a list of events, or a word that says why not. On a word nothing has changed.
/** So many steps for everything that grows. Returns the pots that moved. */
function step(h, by = 1) { const l = []; h.pots.forEach((p, i) => { if (grows(p) && !ripe(p) && by > 0) { p.n = Math.min(p.need, p.n + by); l.push(i); } }); return l; }
/** Whatever time has done since the garden last moved. After half an hour away: a seed alone has found its fluff, a fluff alone a seed, and the plant that is furthest along is ripe. One step for every two hours. It is all told as news, once. */
export function settle(h, now) {
  const away = h.at ? Math.max(0, now - h.at) : 0; h.at = now; if (away < AWAY) return [];
  h.pots.forEach((p, i) => { if (!p || grows(p)) return; if (p.l[0] === FLUFF) { const k = fits({ ...h, pots: h.pots.filter((q) => q !== p), fluff: 1 }); p.l.push(k); p.w = cordAt(h, k); pair(h, p); tell(h, { e: 'blown', i, k }); } else { p.l.push(FLUFF); pair(h, p); tell(h, { e: 'night', i }); } });
  const was = h.pots.map(ripe); step(h, Math.floor(away / NIGHT)); const best = h.pots.map((p, i) => [p, i]).filter(([p]) => grows(p)).sort((a, b) => b[0].n / b[0].need - a[0].n / a[0].need)[0]; if (best) best[0].n = best[0].need;
  h.pots.forEach((p, i) => { if (ripe(p) && !was[i]) tell(h, { e: 'ripe', i }); }); breeze(h, now); return [];
}
/** Fewer than two seeds and nothing in any pot, or back after a break without a single seed: one is blown over the fence. At most once in half an hour, so nobody can shake the fence. A seed that is alone gets its partner, also while other pots are in use, and also when there are two different ones and nothing was ever planted. In a young home every match wakes the wind again (see match): so each of the first matches makes something grow. */
export function breeze(h, now) {
  const all = SEEDS.reduce((n, k) => n + (h.seeds[k] || 0), 0); if (h.wind && Math.abs(now - h.wind) < AWAY) return []; const one = lonely(h); if (!one && (h.pots.some(Boolean) ? all > 0 : all + h.fluff > 1)) return []; const k = one ?? fits(h); h.seeds[k] = (h.seeds[k] || 0) + 1; h.wind = now; tell(h, { e: 'wind', k }); return [];
}
/** Something goes into a pot: one or two of seeds and fluff, under a weather. One alone may wait there for its partner; whoever adds the partner chooses the weather again. Two different seeds: 'pair', the seed hops politely back. */
export function sow(h, now, i, l, w) {
  if (!whole(i, POTS) || !whole(w, WEATHER.length) || !Array.isArray(l) || l.length < 1 || l.length > 2 || !l.every(isBag)) return 'odd'; const was = h.pots[i], all = [...(was?.l || []), ...l]; if (all.length > 2) return 'busy';
  for (const k of new Set(l)) if ((k === FLUFF ? h.fluff : h.seeds[k] || 0) < l.filter((x) => x === k).length) return 'none'; if (all.length === 2 && !kindOf(all)) return all[0] === all[1] ? 'seed' : 'pair';
  for (const k of l) if (k === FLUFF) h.fluff--; else h.seeds[k]--; const p = h.pots[i] = { l: all, w, n: 0, need: STEPS }; if (grows(p)) pair(h, p); return [{ e: 'sown', i, l: [...l], w, g: thingIn(p), alone: grows(p) ? undefined : 1 }];
}
/** Can the cloud rain now, and if not, in how many ms? (For the picture of the cloud, never as a number on the screen.) */
export const cloud = (h, now) => (h.cup && now >= h.cup ? Math.max(0, h.cup + CUP - now) : 0);
/** Your own watering: one step for everything. A sleeping cloud, or nothing that could grow: it only sprinkles, for fun, and nothing is used up. */
export function water(h, now) { if (cloud(h, now)) return [{ e: 'sprinkle', why: 'cloud' }]; const n = step(h); if (!n.length) return [{ e: 'sprinkle' }]; h.cup = now; return [{ e: 'water', n }]; }
/** A friend's watering. seen: the owner is standing beside it; else it waits as news, under the scrambled number of the friend. */
export function help(h, now, who, seen) { const n = step(h); if (!n.length) return [{ e: 'sprinkle' }]; if (!seen) { const old = h.news.find((x) => x.e === 'guest' && x.who === who); if (old) old.n = [...new Set([...old.n, ...n])].sort(); else tell(h, { e: 'guest', who, n }); } return [{ e: 'water', n }]; }
/** A finished match: a step for all pots, and the cloud is fresh again. The seed itself goes into the hand with gain() of shared/ring.js. */
export function match(h, now) { settle(h, now); h.cup = 0; if (Object.keys(h.got).length < YOUNG) h.wind = 0; return [{ e: 'match', n: step(h) }]; }
/** Up it comes. New: it goes to its place. Known: it wears its second coat. Known in both coats: it does its trick, waves and hops over the edge. Every known one leaves a seed (back). */
export function pull(h, now, i) {
  if (!whole(i, POTS)) return 'odd'; const p = h.pots[i]; if (!ripe(p)) return p ? 'unripe' : 'empty'; const g = thingIn(p), was = h.got[g] || 0, ev = { e: 'pull', i, g, place: THINGS[g].place }; h.pots[i] = null;
  if (!was) { h.got[g] = 1; return [{ ...ev, first: 1 }]; } let back = fits(h); if (h.seeds[back] >= BAG) back = SEEDS.find((k) => !(h.seeds[k] >= BAG)); if (back) h.seeds[back] = (h.seeds[back] || 0) + 1; if (was === 1) { h.got[g] = 3; h.wear[g] = 1; return [{ ...ev, coat: 1, back }]; } return [{ ...ev, over: 1, back }];
}
/** Which of its two coats a thing wears. */
export function wear(h, now, g, coat) { if (!own(THINGS, g) || (coat !== 0 && coat !== 1)) return 'odd'; if (h.got[g] !== 3) return 'none'; if (coat) h.wear[g] = 1; else delete h.wear[g]; return [{ e: 'coat', g, place: THINGS[g].place, coat }]; }
/** Planted in the ring of the square. The square has taken the seed out of the hand itself. The very first thing somebody ever grows is theirs: it waits at the purple door. */
export function ringed(h, now, g) { if (!own(THINGS, g) || Object.keys(h.got).length) return []; h.got[g] = 1; tell(h, { e: 'came', g }); return [{ e: 'came', g }]; }
/** A fluff from the sleeper, for everybody who planted in that ring. */
export function tuft(h, most = BAG) { if (h.fluff >= most) return false; h.fluff++; return true; }
/** Would their hands find something to do if they went home now: something ripe, or two that go into a pot together? The wind counts, too. Never for whoever has nothing yet but the one seed everybody begins with. */
export function ready(h, now) { if (!worth(h) && SEEDS.reduce((n, k) => n + (h.seeds[k] || 0), h.fluff) < 2) return false; const x = structuredClone(h); settle(x, now); breeze(x, now); return x.pots.some(ripe) || pairs(x, plan(x)); }
/** The news, once. */
export const read = (h) => h.news.splice(0);
/** Two gardens of one person become one: what was played before the home could be found goes into it. */
export function absorb(h, d) {
  for (const k of SEEDS) if (d.seeds[k]) h.seeds[k] = Math.min(BAG, (h.seeds[k] || 0) + d.seeds[k]); h.fluff = Math.min(BAG, h.fluff + d.fluff); h.begun ||= d.begun; for (const g of NAMES) if (d.got[g]) h.got[g] = Math.max(h.got[g] || 0, d.got[g]);
  for (const p of d.pots) { if (!p) continue; const i = h.pots.findIndex((q) => !q); if (i >= 0) h.pots[i] = { ...p, l: [...p.l] }; else for (const k of p.l) if (k === FLUFF) h.fluff = Math.min(BAG, h.fluff + 1); else h.seeds[k] = Math.min(BAG, (h.seeds[k] || 0) + 1); } for (const m of d.news) tell(h, { ...m, ...(m.n ? { n: [...m.n] } : {}) }); return [];
}

// ---------- what you see ----------
/** What the purple door in the square knows of a home. gift: the thing that has come home by itself and waits there; ready: their hands would find something to do; been: they have set foot on it, so they know what a seed is for. */
export const outside = (h, now, been) => ({ things: Object.keys(h.got).length, ripe: h.pots.filter(ripe).length, gift: h.news.find((n) => n.e === 'came')?.g ?? null, fluff: h.fluff, ...(ready(h, now) ? { ready: 1 } : {}), ...(been || h.begun || h.pots.some(Boolean) ? { been: 1 } : {}) });
/** What stands where: { seat: { g: 'jelly-armchair', coat: 0 } ... } */
export const things = (h) => Object.fromEntries(NAMES.filter((g) => h.got[g]).map((g) => [THINGS[g].place, { g, coat: h.wear[g] ? 1 : 0 }]));
/** A home as a page gets it. A visitor sees the pots and the things, and not what is in the owner's bag or book. */
export function view(h, now, mine) {
  const pots = h.pots.map((p) => p && { l: [...p.l], w: p.w, g: thingIn(p), s: stage(p) }), o = { pots, things: things(h) }; return mine ? { ...o, seeds: Object.fromEntries(SEEDS.filter((k) => h.seeds[k] > 0).map((k) => [k, h.seeds[k]])), fluff: h.fluff, got: { ...h.got }, cloud: cloud(h, now) } : o;
}
/** A home from what a page knows of it, so that cordAt, plan, fits and want can be asked on the page too. */
export const model = (v) => { const h = fresh(); h.seeds = { ...v.seeds }; h.fluff = v.fluff || 0; h.got = { ...v.got }; h.begun = true; h.pots = v.pots.map((p) => p && { l: [...p.l], w: p.w, n: p.s === 3 ? STEPS : p.s, need: STEPS }); for (const [, t] of Object.entries(v.things)) if (t.coat) h.wear[t.g] = 1; return h; };
/** What a pot needs: 'pull', 'water', 'match' (the cloud sleeps; a match or a while helps), 'partner' (one seed waits in it) or 'sow'. */
export const want = (p, cloudMs = 0) => (!p ? 'sow' : p.l.length < 2 ? 'partner' : p.s === 3 ? 'pull' : cloudMs ? 'match' : 'water');
/** The twelve pages of the book, always in the same order: { g, k, w, place, got: 0 missing, 1 found, 3 found in both coats, growing }. */
export const book = (v) => NAMES.map((g) => ({ g, k: THINGS[g].k, w: THINGS[g].w, place: THINGS[g].place, got: v.got?.[g] || 0, growing: v.pots.some((p) => p?.l.length === 2 && p.g === g) }));
/** You touch the thing at `from`: who answers, in which order, and when (ms after the touch). all: things(h). Every page works out the same chain. [{ at, g, ms, by: the place that set it off, or null }] */
export function chain(all, from) {
  if (!own(all, from)) return []; const l = [{ at: from, g: all[from].g, ms: 0, by: null }];
  for (let i = 0; i < l.length && l.length < LINKS; i++) for (const [a, b] of PATHS) { const at = l[i].at === a ? b : l[i].at === b ? a : null; if (at && own(all, at) && l.length < LINKS && !l.some((x) => x.at === at) && THINGS[all[at].g].hears.includes(THINGS[l[i].g].gives)) l.push({ at, g: all[at].g, ms: l[i].ms + GAP, by: l[i].at }); } return l;
}
/** How many seeds of a kind (or fluffs) somebody can hold: three in the hand, and a whole bag once there is a home to keep it in. */
export const holds = (kept) => (kept ? BAG : HAND);
