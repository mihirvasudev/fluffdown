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
];
