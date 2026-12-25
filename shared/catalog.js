// Everything a stranger can ever see about you is an index into this file.
// There is no free text anywhere in the game.
import { isXmas } from './town.js';
import { RIVALS, rivalOf } from './rivals.js';
export const ADJ = 'Wobbly,Snazzy,Toasty,Bouncy,Fuzzy,Giggly,Sparkly,Jazzy,Zippy,Cosmic,Peachy,Dizzy,Sunny,Minty,Funky,Cuddly,Twirly,Breezy,Jolly,Velvet,Turbo,Dreamy,Crispy,Bubbly,Plucky,Swirly,Mellow,Zesty,Lucky,Snuggly,Groovy,Marshy,Jumpy,Cloudy,Honey,Pocket,Mighty,Sleepy,Happy,Doodle'.split(',');
export const NOUN = 'Noodle,Waffle,Pickle,Muffin,Otter,Dumpling,Biscuit,Mango,Penguin,Pancake,Turnip,Koala,Pudding,Comet,Badger,Pretzel,Walrus,Cupcake,Sprout,Yeti,Puffin,Nugget,Teapot,Lemur,Papaya,Bagel,Gecko,Crumpet,Quokka,Radish,Llama,Mochi,Platypus,Kiwi,Toaster,Acorn,Narwhal,Taco,Pebble,Moose'.split(',');
export const EMOTES = ['Hello!', 'Nice moves!', 'So fun!', 'Wow!', "Let's go!", 'Great shot!', 'Thank you!', 'Again?'];
export const REPORTS = ['Rude movements', 'Cheating', 'Stopped playing on purpose', 'Something else felt wrong'];
export const COUNTRIES = 'ad ae af ag al am ao ar at au az ba bb bd be bf bg bh bi bj bn bo br bs bt bw by bz ca cd cf cg ch ci cl cm cn co cr cu cv cy cz de dj dk dm do dz ec ee eg er es et fi fj fm fr ga gb gd ge gh gm gn gq gr gt gw gy hk hn hr ht hu id ie il in iq ir is it jm jo jp ke kg kh ki km kn kp kr kw kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mr mt mu mv mw mx my mz na ne ng ni nl no np nr nz om pa pe pg ph pk pl pr ps pt pw py qa ro rs ru rw sa sb sc sd se sg si sk sl sm sn so sr ss st sv sy sz td tg th tj tl tm tn to tr tt tv tw tz ua ug us uy uz va vc ve vn vu ws xk ye za zm zw'.split(' ');

export const COLORS = ['#f4402c', '#ff8a1f', '#ffc91f', '#b7d43a', '#2f9e5b', '#17a2a2', '#2f6df0', '#27307f', '#7b4bd1', '#f58ab5', '#fff1d6', '#c98b5a', '#5a3a35', '#43364f', '#8f98a8', '#ffffff'];
export const LOOK = {
  species: ['Cat', 'Fox', 'Rabbit', 'Frog', 'Shark', 'Crow', 'Telly', 'Imp'],
  build: ['Lanky', 'Solid', 'Pint-size'],
  c1: COLORS, c2: COLORS,
  pattern: ['Mask', 'Plain', 'Split', 'Stripes', 'Eye patch', 'Freckles'],
  eyes: ['Classic', 'Unbothered', 'Fierce', 'Dots', 'Starry', 'One big one'],
  hat: ['None', 'Beanie', 'Backwards cap', 'Bucket hat', 'Headphones', 'Crown', 'Bandana', 'Mohawk', 'Santa hat', 'Reindeer antlers', 'Snowman head'], // new ones go at the end: a saved look is a number
  face: ['None', 'Visor', 'Round shades', 'Plaster', 'Moustache'],
  top: ['Track jacket', 'Hoodie', 'Varsity jacket', 'Tee', 'Puffer', 'Dungarees'],
  c3: COLORS,
  legs: ['Baggy', 'Shorts', 'Flares', 'Skirt'],
  c4: COLORS,
  back: ['None', 'Long scarf', 'Backpack', 'Boombox', 'Cape', 'Paper wings'],
};
export const LOOK_LABEL = { species: 'Character', build: 'Build', c1: 'Skin', c2: 'Accent', pattern: 'Markings', eyes: 'Eyes', hat: 'Hat', face: 'Face', top: 'Top', c3: 'Top colour', legs: 'Bottoms', c4: 'Bottoms colour', back: 'Back' };

const int = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);
const rnd = (n) => Math.floor(Math.random() * n);
/** bare: this person chose "None" themselves, so their head stays bare at Christmas too (see worn() in src/avatar.js). */
export const cleanLook = (l) => { const o = Object.fromEntries(Object.keys(LOOK).map((k) => [k, int(l?.[k], LOOK[k].length)])); if (l?.bare === true && !o.hat) o.bare = true; return o; };
// Outfits that already work together, as [skin, accent, top, bottoms] colour indexes.
const SETS = [[1, 10, 6, 13], [10, 0, 13, 0], [5, 10, 2, 7], [13, 2, 0, 10], [9, 10, 4, 7], [2, 13, 8, 13], [14, 15, 0, 7], [0, 10, 10, 13], [15, 13, 5, 1], [3, 10, 8, 7], [6, 15, 1, 10], [8, 10, 2, 13]];
export const FESTIVE = LOOK.hat.indexOf('Santa hat'); // this hat and the ones after it are the Christmas hats
/** Is it Christmas? The server goes by its own date. On the page src/avatar.js puts the page's switch in here. */
export const season = { xmas: () => isXmas() };
export function randomLook() {
  const l = Object.fromEntries(Object.keys(LOOK).map((k) => [k, rnd(LOOK[k].length)]));
  [l.c1, l.c2, l.c3, l.c4] = SETS[rnd(SETS.length)];
  l.hat = season.xmas() && Math.random() < 0.5 ? FESTIVE + rnd(LOOK.hat.length - FESTIVE) : rnd(FESTIVE); // the rest of the year only people who pick a Christmas hat wear one
  if (Math.random() < 0.5) l.face = 0; if (Math.random() < 0.4) l.back = 0;
  return l;
}
const nice = (n) => ([14, 18, 69, 88].includes(n) ? n + 1 : n); // numbers some people use as a rude or hateful code
export const cleanName = (n) => [int(n?.[0], ADJ.length), int(n?.[1], NOUN.length), nice(int(n?.[2], 100))];
export const randomName = () => [rnd(ADJ.length), rnd(NOUN.length), nice(rnd(100))];
/** A rival from town (rivals.js) has one short name of his own. */
export const nameText = (n) => RIVALS[rivalOf({ name: n })]?.name || `${ADJ[n[0]]} ${NOUN[n[1]]} ${n[2]}`;
export const cleanCountry = (c) => (COUNTRIES.includes(c) ? c : 'earth');
export const cleanProfile = (p) => ({ name: cleanName(p?.name), country: cleanCountry(p?.country), look: cleanLook(p?.look) });
export const randomProfile = () => ({ name: randomName(), country: 'earth', look: randomLook() });
