// Charts. One token = one move, held for `every` beats. "." = groove freely.
const phrase = (start, every, str) => str.trim().split(/\s+/).map((m, i) => [start + i * every, m]).filter((x) => x[1] !== '.');
// Every song: 16 intro, 32 groove, 16 build, 32 drop, 2x16 solo spotlight, 32 finale.
export const SECTIONS = [['intro', 0], ['groove', 16], ['build', 48], ['drop', 64], ['solo0', 96], ['solo1', 112], ['final', 128], ['end', 160]];
export const sectionAt = (b) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (b >= x[1]) s = x; return s[0]; };
export const END = 162;

export const SONGS = [
  { id: 'peach', title: 'Peach Fuzz', sub: 'Sunset disco', bpm: 116, chart: [
    ...phrase(12, 4, 'teapot'),
    ...phrase(16, 4, 'plane cactus plane cactus teapot sun teapot sun'),
    ...phrase(48, 2, 'robotR robotL robotR robotL frog sky frog sky'),
    ...phrase(64, 2, 'whooshR whooshL whooshR whooshL pokeR pokeL heart . cactus scare cactus scare dabR dabL sun .'),
    ...phrase(128, 2, 'pokeR pokeL pokeR pokeL chicken sun chicken sun whooshR whooshL robotR robotL frog sky heart sun')] },
  { id: 'moon', title: 'Moon Jelly', sub: 'Midnight house', bpm: 124, chart: [
    ...phrase(12, 4, 'hug'),
    ...phrase(16, 4, 'heart plane hug sun robotR robotL heart sky'),
    ...phrase(48, 2, 'hug sun hug sun noodle plane noodle plane'),
    ...phrase(64, 2, 'cactus sky cactus sky dabR dabL dabR . robotR robotL scare cactus pokeR pokeL heart .'),
    ...phrase(128, 2, 'sun hug sky frog whooshR whooshL whooshR whooshL muscle plane muscle plane dabR dabL heart sky')] },
  { id: 'sauce', title: 'Hot Sauce', sub: 'Volcano bounce', bpm: 104, chart: [
    ...phrase(12, 4, 'muscle'),
    ...phrase(16, 4, 'muscle chicken muscle chicken scare cactus frog sun'),
    ...phrase(48, 2, 'chicken muscle chicken muscle robotR robotL frog sky'),
    ...phrase(64, 2, 'pokeR pokeL frog sun pokeL pokeR frog sun chicken . muscle . whooshR whooshL dabR dabL'),
    ...phrase(128, 2, 'muscle sun muscle sun dabL dabR dabL dabR frog cactus frog cactus robotR robotL chicken sky')] },
  { id: 'mango', title: 'Mango Masala', sub: 'Bhangra party', bpm: 106, chart: [
    ...phrase(12, 4, 'sky'),
    ...phrase(16, 4, 'sky muscle sky muscle pokeR pokeL sun hug'),
    ...phrase(48, 2, 'pokeR pokeL pokeR pokeL muscle sky muscle sky'),
    ...phrase(64, 2, 'sky frog sky frog pokeR pokeL sun . whooshR whooshL cactus sun muscle teapot sky .'),
    ...phrase(128, 2, 'sky muscle sky muscle whooshR whooshL dabR dabL pokeR pokeL frog sun frog sun heart sky')] },
  { id: 'bubble', title: 'Bubble Pop', sub: 'K-pop sparkle', bpm: 126, chart: [
    ...phrase(12, 4, 'heart'),
    ...phrase(16, 4, 'heart teapot heart teapot dabR dabL sun hug'),
    ...phrase(48, 2, 'pokeR pokeL heart sun pokeR pokeL heart sun'),
    ...phrase(64, 2, 'dabR dabL heart . whooshR whooshL heart hug robotR robotL sun sky noodle plane heart .'),
    ...phrase(128, 2, 'heart hug heart hug dabR dabL dabR dabL teapot sun teapot sun pokeR pokeL sky heart')] },
  { id: 'sunny', title: 'Sunny Side', sub: 'Afrobeats', bpm: 112, chart: [
    ...phrase(12, 4, 'plane'),
    ...phrase(16, 4, 'noodle plane noodle plane hug sun chicken cactus'),
    ...phrase(48, 2, 'whooshR whooshL whooshR whooshL chicken sun chicken sun'),
    ...phrase(64, 2, 'noodle plane noodle sun chicken frog chicken . pokeR pokeL whooshR whooshL sky hug sun .'),
    ...phrase(128, 2, 'chicken plane chicken plane noodle sun noodle sun whooshR whooshL frog sky frog sky heart sun')] },
  { id: 'potato', title: 'Hot Potato', sub: 'Reggaeton', bpm: 98, chart: [
    ...phrase(12, 4, 'teapot'),
    ...phrase(16, 4, 'teapot whooshR teapot whooshL hug scare muscle sun'),
    ...phrase(48, 2, 'whooshR whooshL teapot sun whooshR whooshL teapot sun'),
    ...phrase(64, 2, 'frog sun frog sun teapot muscle teapot . dabR dabL scare cactus whooshR whooshL sky .'),
    ...phrase(128, 2, 'teapot frog teapot frog muscle sun muscle sun whooshR whooshL dabR dabL scare cactus heart sky')] },
  { id: 'sock', title: 'Sock Drop', sub: 'Hip hop breaks', bpm: 102, chart: [
    ...phrase(12, 4, 'robotR'),
    ...phrase(16, 4, 'robotR robotL robotR robotL muscle scare dabR dabL'),
    ...phrase(48, 2, 'robotR robotL dabR dabL robotR robotL dabR dabL'),
    ...phrase(64, 2, 'dabR dabL muscle . robotR robotL cactus scare frog sky frog sky pokeR pokeL muscle .'),
    ...phrase(128, 2, 'robotR robotL cactus scare dabR dabL dabR dabL frog muscle frog muscle pokeR pokeL hug sky')] },
  { id: 'neon', title: 'Neon Noodle', sub: '80s synthwave', bpm: 120, chart: [
    ...phrase(12, 4, 'cactus'),
    ...phrase(16, 4, 'plane sky plane sky robotR robotL sun heart'),
    ...phrase(48, 2, 'pokeR pokeL sky plane pokeR pokeL sky plane'),
    ...phrase(64, 2, 'noodle sky noodle sky pokeR pokeL plane . robotR robotL cactus scare whooshR whooshL sun .'),
    ...phrase(128, 2, 'sky plane sky plane pokeR pokeL pokeR pokeL noodle heart noodle heart dabR dabL cactus sky')] },
  { id: 'pixel', title: 'Pixel Panic', sub: 'Arcade chiptune', bpm: 128, chart: [
    ...phrase(12, 4, 'robotR'),
    ...phrase(16, 4, 'robotR robotL pokeR pokeL robotR robotL sun sky'),
    ...phrase(48, 2, 'pokeR pokeL pokeR pokeL robotR robotL robotR robotL'),
    ...phrase(64, 2, 'sky frog sky frog pokeR pokeL cactus . robotR robotL dabR dabL frog sky sun .'),
    ...phrase(128, 2, 'robotR robotL pokeR pokeL sky frog sky frog cactus scare cactus scare whooshR whooshL sun sky')] },
  { id: 'coconut', title: 'Coconut Samba', sub: 'Rio carnival', bpm: 110, chart: [
    ...phrase(12, 4, 'sun'),
    ...phrase(16, 4, 'chicken sun chicken sun hug sky frog sky'),
    ...phrase(48, 2, 'whooshR whooshL whooshR whooshL sky sun sky sun'),
    ...phrase(64, 2, 'sun chicken sun chicken whooshR whooshL sky . frog sky frog sky noodle plane sun .'),
    ...phrase(128, 2, 'chicken sun chicken sun whooshR whooshL whooshR whooshL frog sky frog sky noodle plane heart sun')] },
  { id: 'chai', title: 'Chai Chai Chai', sub: 'Bollywood disco', bpm: 118, chart: [
    ...phrase(12, 4, 'heart'),
    ...phrase(16, 4, 'teapot heart teapot heart hug sun muscle sky'),
    ...phrase(48, 2, 'pokeR pokeL teapot heart pokeR pokeL teapot heart'),
    ...phrase(64, 2, 'heart sun heart sun dabR dabL pokeR . teapot muscle teapot muscle whooshR whooshL sky .'),
    ...phrase(128, 2, 'teapot heart teapot heart pokeR pokeL pokeR pokeL muscle sky muscle sky whooshR whooshL hug heart')] },
  { id: 'glow', title: 'Glowstick', sub: 'Eurodance rave', bpm: 130, chart: [
    ...phrase(12, 4, 'sky'),
    ...phrase(16, 4, 'sky sun sky sun pokeR pokeL plane sky'),
    ...phrase(48, 2, 'sky plane sky plane pokeR pokeL pokeR pokeL'),
    ...phrase(64, 2, 'sky sun sky sun pokeR pokeL cactus . sky plane sky plane whooshR whooshL sun .'),
    ...phrase(128, 2, 'pokeR pokeL pokeR pokeL sky sun sky sun cactus scare cactus scare dabR dabL plane sky')] },
  { id: 'barn', title: 'Barn Wobble', sub: 'Country hoedown', bpm: 116, chart: [
    ...phrase(12, 4, 'chicken'),
    ...phrase(16, 4, 'chicken teapot chicken teapot scare hug muscle sun'),
    ...phrase(48, 2, 'chicken frog chicken frog teapot scare teapot scare'),
    ...phrase(64, 2, 'chicken frog chicken frog scare cactus teapot . whooshR whooshL muscle sun chicken frog sky .'),
    ...phrase(128, 2, 'chicken teapot chicken teapot frog sky frog sky scare cactus scare cactus muscle hug chicken sun')] },
  { id: 'goat', title: 'Goat Wedding', sub: 'Balkan brass', bpm: 122, chart: [
    ...phrase(12, 4, 'hug'),
    ...phrase(16, 4, 'hug muscle hug muscle chicken frog sun sky'),
    ...phrase(48, 2, 'frog sky frog sky hug sun hug sun'),
    ...phrase(64, 2, 'muscle frog muscle frog dabR dabL hug . whooshR whooshL chicken muscle frog sky sun .'),
    ...phrase(128, 2, 'hug muscle hug muscle frog sky frog sky whooshR whooshL chicken frog chicken frog heart sky')] },
  { id: 'twist', title: 'Jelly Twist', sub: '50s rock and roll', bpm: 120, chart: [
    ...phrase(12, 4, 'noodle'),
    ...phrase(16, 4, 'noodle teapot noodle teapot dabR dabL chicken sun'),
    ...phrase(48, 2, 'noodle plane noodle plane teapot sun teapot sun'),
    ...phrase(64, 2, 'noodle teapot noodle teapot pokeR pokeL chicken . noodle plane dabR dabL muscle sky heart .'),
    ...phrase(128, 2, 'noodle teapot noodle teapot dabR dabL dabR dabL chicken sun chicken sun pokeR pokeL noodle heart')] },
  { id: 'banana', title: 'Banana Baile', sub: 'Brazilian funk', bpm: 128, chart: [
    ...phrase(12, 4, 'frog'),
    ...phrase(16, 4, 'frog teapot frog teapot whooshR whooshL chicken sun'),
    ...phrase(48, 2, 'frog sky frog sky whooshR whooshL whooshR whooshL'),
    ...phrase(64, 2, 'frog muscle frog muscle teapot sun teapot . dabR dabL whooshR whooshL frog sky heart .'),
    ...phrase(128, 2, 'frog teapot frog teapot whooshR whooshL whooshR whooshL muscle sun muscle sun dabR dabL frog sky')] },
  { id: 'lantern', title: 'Lantern Pop', sub: 'Tokyo city pop', bpm: 112, chart: [
    ...phrase(12, 4, 'plane'),
    ...phrase(16, 4, 'plane heart plane heart robotR robotL hug sun'),
    ...phrase(48, 2, 'whooshR whooshL plane sun whooshR whooshL plane sun'),
    ...phrase(64, 2, 'dabR dabL dabR dabL heart sun heart . noodle plane noodle plane pokeR pokeL sky .'),
    ...phrase(128, 2, 'plane heart plane heart dabR dabL whooshR whooshL noodle sun noodle sun robotR robotL hug heart')] },
];

/** A real shuffle: random, but nothing comes round again until everything in `heard` has had its turn, and never the same song twice running. Adds its pick to `heard`. */
export function shuffled(heard, random = Math.random) {
  let left = SONGS.map((_, i) => i).filter((i) => !heard.includes(i)); if (!left.length) { const last = heard.at(-1); heard.length = 0; left = SONGS.map((_, i) => i).filter((i) => i !== last); }
  const i = left[Math.floor(random() * left.length)]; heard.push(i); return i;
}
