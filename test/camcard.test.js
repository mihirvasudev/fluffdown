// The camera card must not lie over things that are said only once. Measured in the browser (24 Dec); this keeps the rules from getting lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
/** The content of every @media block with exactly this condition. */
const media = (s, q) => s.split('\n').filter((l) => l.startsWith(`@media ${q}{`)).join('\n');
const wide = '(min-width:981px) and (min-height:561px)', low = '(max-height:560px)', tall = '(max-width:980px) and (min-height:561px)';

test('the big fight words begin below the camera card, or beside it on a phone held sideways', () => {
  const f = css('fight.css'), card = 'body.playing:not(.training):has(.camcard) .ft .ft-word.xl:not(.ko)', top = (q) => +(media(f, q).split(card)[1]?.match(/^\{top:calc\((\d+)px/)?.[1] || 0);
  assert.ok(top(wide) >= 206, 'wide screens: the card ends at 188 px, and the word is turned a little'); assert.ok(top(tall) >= 262, 'upright phones: it ends at 254 px'); assert.match(media(f, low).split(card)[1] || '', /^\{left:calc\(\d+px/);
});
test('on a phone held sideways the funfair characters stand below the preview, the card and the little camera button', () => {
  const rule = media(css('camcard.css'), low).match(/([^{}]*\.ar-folk)\{top:calc\((\d+)px/); assert.ok(rule); assert.ok(+rule[2] >= 152); for (const s of ['#selfie.on', '.camcard', '.camchip']) assert.ok(rule[1].includes(`:has(${s})`), s);
});
test('dance: the big words stay beside the camera picture on an upright phone, and above the verdict on a phone held sideways', () => {
  const s = css('dance.css'), upright = s.slice(s.indexOf(`@media ${tall}{`), s.indexOf(`@media ${low}{`)), size = (l, k) => +(l.split(k)[1]?.match(/^\{[^}]*?font-size:([\d.]+)v/)?.[1] || 99), px = (l, k, p) => +(l.split(k)[1]?.match(new RegExp(`^\\{[^}]*?${p}:(?:calc\\()?(\\d+)`))?.[1] || 0);
  assert.ok(px(upright, 'body:has(#selfie.on) .dg .bigmsg:not(.count)', 'right') >= 96, 'the picture is 84 px wide and 12 px from the edge');
  const l = media(s, low), H = 390, end = (H * px(l, '.dg .bigmsg:not(.count)', 'top')) / 100 + (H * size(l, '.dg .bigmsg:not(.count)')) / 100, start = H - px(l, 'body:has(#hud.dg) .verdict', 'bottom') - 34 - (H * size(l, 'body:has(#hud.dg) .verdict b')) / 100; assert.ok(end + 40 < start, `${end} ${start}`);
});
test('tennis on a phone held sideways: their shot stands beside the round buttons, and the big words beside the camera card', () => {
  const l = media(css('tennis.css'), low); assert.ok(+l.match(/\.tg \.shot\.them\{right:calc\((\d+)px/)?.[1] >= 68, 'the buttons end 64 px from the edge'); assert.ok(+l.match(/body:has\(\.camcard\) \.tg \.bigmsg\{left:calc\((\d+)px/)?.[1] >= 350, 'the card ends at 348 px'); assert.match(css('arena.css'), /body:has\(\.camcard\) \.ar-word\.wave\.first\{left:calc\(280px/, 'and the first wave');
});
test('nothing lies on the menus and windows of a match, neither the card nor the little button', () => {
  const s = css('camcard.css').split('}').filter((r) => /\{visibility:hidden$/.test(r)).map((r) => r.replace(/\/\*[^]*?\*\//g, '')).join(','); for (const q of ['body.playing:has(.modal)', 'body:has(#game-ui .menu)']) assert.ok(s.includes(`${q} :is(.camcard,.camchip)`), q); assert.match(css('main.js'), /insertAdjacentHTML\('beforeend', `<div class="menu panel">/, 'the menu is still called that');
});
test('upright phones: a card with a button beside the preview is a small one; sideways, the lessons have it under Skip, away from the big words', () => {
  const s = css('camcard.css'), at = s.indexOf('.camcard.aside:has(button){gap'); assert.ok(at > s.indexOf(`@media ${tall}{`), 'after the rule it makes smaller'); assert.match(s.slice(s.lastIndexOf('@media', at), at), /max-width:560px\) and \(min-height:561px/);
  const l = media(s, low).split('.guiding .camcard,.training .camcard,.guiding .camchip,.training .camchip')[1] || ''; assert.match(l, /^\{left:auto;right:calc\(\d+px/); assert.ok(+l.match(/top:calc\((\d+)px/)[1] >= 70, 'Skip ends at 66 px');
});
test('an offline match that is over does not turn down the next one: Play again after the server came back', () => {
  const s = css('main.js'), busy = s.match(/const busy = \(\) => (.*);/)[1], no = s.match(/if \(m\.t === 'match'\) \{ if \((.*?)\) return net\.send\(\{ t: 'leave' \}\)/)[1], refuses = (app) => !!new Function('app', 'isGame', 'm', `const busy = () => ${busy}; return ${no}`)({ link: { local: true }, ...app }, () => true, { game: 'dance' });
  assert.ok(!refuses({ game: { over: true } }), 'its results are up'); assert.ok(refuses({ game: { over: false } }), 'in the middle of it'); assert.ok(refuses({ wait: {} }), 'about to begin'); assert.ok(!refuses({ link: null, game: { over: false } }));
});
test('a dance match takes its floor discs and spotlights with it', () => { const d = css('dance.js').match(/\n  dispose\(\) \{.*/)[0]; assert.match(d, /\[\.\.\.this\.pads, \.\.\.this\.spot\]\) \{ m\.geometry\.dispose\(\); m\.material\.dispose\(\)/); });
