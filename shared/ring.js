/** The planting ring: pure rules, no pictures. The server and the page both use it. */
/** Seven spots, from left to right. The outer ones step back beside the fountain, the middle one sits close to the eye, so that there is room to stand in front of it. */
export const SPOTS = [[-3.1, 4.4], [-2.55, 5.78], [-1.25, 6.45], [0, 5.65], [1.25, 6.45], [2.55, 5.78], [3.1, 4.4]]; // a phone in the middle sees all seven 
/** The one number for the distance between two neighbours, and the largest size of a thing in the ring, in metres. At home things may be bigger. */
export const SPACING = 1.45, RING_W = 1.15, RING_H = 1.5;
/** Where newcomers appear: clear of the ring. */
export const ARRIVE = { x: [-2.5, 2.5], z: [7.7, 9] };
export const SEEDS = ['dance', 'tennis', 'zombies', 'fight'], WEATHER = ['sun', 'moon', 'rain'];
/** Who sleeps under the paving. A full ring wakes the next one, always in this order, the same for everybody in the square. ms: the whole show, sneeze: when it comes. The numbers are those of src/giants/times.json (test/ring.test.js compares them). */
export const SIBS = [{ id: 'peep', ms: 12200, sneeze: 8600 }, { id: 'snug', ms: 14000, sneeze: 10300 }, { id: 'boop', ms: 14000, sneeze: 11000 }];
/** The one that a ring wakes, when so many have already woken in this square. */
export const sibAt = (eyes) => eyes % SIBS.length;
/** Times in ms. HUSH: from the last seed to the waking (it pops up, lands, then nothing at all for a moment). REST: how long they sleep on afterwards. STAND: a ring in which nobody plants loses its oldest thing. FIRST, NEXT: when the robots help. SOON: the same two in the very first ring of a square, so that whoever is new meets somebody within a minute. LATE: how long a robot may still be walking. PAUSE: between two seeds of one person. TIP: whoever is alone in that first ring finds one more seed so long after planting. */
export const HUSH = 2800, REST = 90000, STAND = 240000, FIRST = 8000, NEXT = 11000, SOON = [4000, 6000], LATE = 4000, PAUSE = 700, TIP = 7000;
/** How far from a bed you may plant, in metres: usually, and the very first time, when you may still be walking. A little more than the page needs (1.5), because on a bad line the square sees you walk later than you do. */
export const ARM = 2.6, LONG = 5;
/** How many seeds of one kind fit into a hand, and how many one person may plant in one ring: with others there, and alone. */
export const HAND = 3, EACH = 2, ALONE = 3;
/** The seed that a game gives. Both games of the fair give the spooky one. */
export const seedOf = (game) => (SEEDS.includes(game) ? game : game === 'blast' ? 'zombies' : null);
/** Does seat i get a seed for this match? One single hit is enough: a small child who only just managed one has played too. Points for the ranking are stricter, see played() in server/wire.js. Whoever walked out gets none; the caller looks after that. */
export const earned = (m, i) => m.p[i].best >= 1 || (m.game === 'dance' && m.p[i].score > 0); // a dancer who is always a little late has points but no hit: trying counts
/** Put a seed in a hand ({ dance: 1, ... }). False: that kind is full already. most: a home of your own holds more (shared/garden.js). */
export function gain(seeds, kind, most = HAND) { if (!SEEDS.includes(kind) || (seeds[kind] || 0) >= most) return false; seeds[kind] = (seeds[kind] || 0) + 1; return true; }
/** The stone at a spot. Counted from the spot AND the eyes seen so far, so two neighbours never have the same one. */
export const stone = (spot, eyes = 0) => (((spot + eyes) % 3) + 3) % 3;
/** Kind of seed, then sun, moon, rain. The twelve things of step 1. */
export const GROWS = { dance: ['jelly-armchair', 'disco-lamp', 'puddle-piano'], tennis: ['trampomelon', 'yawning-moon', 'fish-window'], zombies: ['beach-ghost', 'tuck-in-bed', 'grumble-rug'], fight: ['hothead-toaster', 'cuckoo-chop', 'huffy-kettle'] };
export const ROUND = new Set(['trampomelon', 'yawning-moon', 'fish-window', 'huffy-kettle']), TALL = new Set(['disco-lamp', 'beach-ghost']);
export const thingAt = (spot, kind, eyes = 0) => GROWS[kind][stone(spot, eyes)];
/** ring: seven names or null. A tall thing may never stand between two round ones, whoever plants last. */
export function clash(ring) { for (let i = 1; i < 6; i++) if (TALL.has(ring[i]) && ROUND.has(ring[i - 1]) && ROUND.has(ring[i + 1])) return true; return false; }
/** Somebody plants. Returns { spot, thing } or null when the ring is full. Would it clash? Then the seed hops on to the nearest free spot. No such spot? Then the seated thing of its kind comes up. */
export function plantAt(ring, want, kind, eyes = 0) {
  if (!SEEDS.includes(kind)) return null; const free = SPOTS.map((_, i) => i).filter((i) => !ring[i]).sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || a - b); if (!free.length) return null;
  for (const spot of free) { const thing = thingAt(spot, kind, eyes), next = [...ring]; next[spot] = thing; if (!clash(next)) return { spot, thing }; }
  const seat = GROWS[kind].filter((n) => !TALL.has(n) && !ROUND.has(n)); for (const spot of free) for (const thing of seat) { const next = [...ring]; next[spot] = thing; if (!clash(next) && ring[spot - 1] !== thing && ring[spot + 1] !== thing) return { spot, thing }; }
  return { spot: free[0], thing: 'grumble-rug' }; // flat, next to anything
}
/** What a robot plants: not the same kind as the one next to it. */
export const robotSeed = (kinds, spot, dice = Math.random) => { const l = SEEDS.filter((k) => k !== kinds[spot - 1] && k !== kinds[spot + 1]); return l[Math.floor(dice() * l.length)]; };
