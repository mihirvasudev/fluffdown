import '@fontsource/shrikhand'; import '@fontsource-variable/familjen-grotesk'; import './style.css';
import { World } from './world.js';
import { Avatar, worn } from './avatar.js';
import { Audio } from './audio.js';
import { Tracker } from './tracking.js';
import './camcard.css'; import { CamCard, WAYS, letGo, question } from './camcard.js';
import { CamRest, idle, resting } from './camrest.js';
import { Net, LocalLink } from './net.js';
import { atHome } from './line.js'; import { twoSteps } from './newer.js'; import { watch } from './stats.js'; import { oops, safe } from './oops.js';
import { groove } from './groove.js'; import { early } from './start.js';
import { Ribbon } from './fx.js';
import { finale } from './drama.js';
import { Town } from './town.js';
import { Room } from './room.js';
import { Friends } from './friends.js';
import { act, picks, howFor } from './picks.js';
import { GAMES, isGame, tale } from '../shared/games.js';
import { Square } from '../shared/square.js';
import { earned, seedOf } from '../shared/ring.js';
import { XMAS } from './xmas.js';
import { LocalHome } from './localisle.js'; import { Visit, visitButton, awayText } from './visit.js'; import * as crossing from './crossing.js'; import { giftRow } from './gift.js'; import * as homeSet from './homeset.js'; import { piece } from './pieces.js';
import { isPhone, stayAwake, goFull, handsFree } from './phone.js';
import { LOOK, LOOK_LABEL, COLORS, COUNTRIES, EMOTES, REPORTS, FESTIVE, cleanProfile, nameText, randomLook, randomName, randomProfile } from '../shared/catalog.js';
import { SONGS, shuffled } from '../shared/songs.js';
import { MOVES, movePose, restPose } from '../shared/pose.js';
import { isRival, rivalOf, whom, played, tooEasy } from '../shared/rivals.js';

const FLAGS = import.meta.glob('../node_modules/flag-icons/flags/4x3/??.svg', { eager: true, query: '?url', import: 'default' });
const EARTH = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 48'><path fill='#2b2f6b' d='M0 0h64v48H0z'/><circle cx='32' cy='24' r='17' fill='#3aa0ff'/><path fill='#46cf7c' d='M22 15c5-6 11-3 10 2s-7 4-6 9-7 2-7-3 1-6 3-8zm14 8c5-3 10 0 9 5s-6 9-9 7-4-9 0-12z'/></svg>")}`;
const flag = (c) => (c === 'earth' ? EARTH : FLAGS[`../node_modules/flag-icons/flags/4x3/${c}.svg`]);
const names = new Intl.DisplayNames(['en'], { type: 'region' }), land = (c) => (c === 'earth' ? 'Planet Earth' : names.of(c.toUpperCase()));
const the = (c) => (/^(United|Netherlands|Philippines|Bahamas|Maldives|Comoros|Gambia|Dominican|Central African|Isle of|Falkland|Faroe|Cayman|Cook|Marshall|Solomon|Turks|British|US |U\.S\.|Seychelles)/.test(land(c)) ? 'the ' : '') + land(c);
const $ = (s, r = document) => r.querySelector(s), ui = $('#ui');
/** Every game is its own download, fetched while you look round the town. */
const LOAD = { dance: () => import('./dance.js').then((m) => m.DanceGame), tennis: () => import('./tennis.js').then((m) => m.TennisGame), zombies: () => import('./arena.js').then((m) => m.ArenaGame), fight: () => import('./fight.js').then((m) => m.FightGame), guide: () => import('./guide.js').then((m) => m.Guide), training: () => import('./training.js').then((m) => m.Training) }; LOAD.blast = LOAD.zombies;
/** Who teaches it: Coach Flump on his stage (dance, tennis), or the practice inside the real game (zombies, blasters, fight). */
const TEACH = { dance: 'guide', tennis: 'guide', zombies: 'training', blast: 'training', fight: 'training' };
const got = {}, bring = (g) => { const k = g === 'blast' ? 'zombies' : g; return (got[k] ||= (async () => { for (let n = 0; ; n++) try { return await LOAD[k](); } catch (e) { if (n > 1) { got[k] = null; throw e; } await new Promise((r) => setTimeout(r, 500 + n * 1200)); } })()); };
const tune = (g, song) => GAMES[g].music || SONGS[song].id;
const store = (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch {} }, load = (k) => { try { return JSON.parse(localStorage[k]); } catch { return null; } };

const app = window.__app = {
  world: (() => { try { return new World($('#c')); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="modal"><div class="panel"><h2>No graphics here</h2><p>This browser can’t draw Fluffdown. Update it, turn on hardware acceleration in its settings, or try another browser.</p></div></div>'); throw e; } })(), audio: new Audio(), tracker: new Tracker(), hud: $('#hud'), seat: 0, cam: load('fd_cam') === 'off' && !load('fd_camoff') ? null : load('fd_cam'), /* how you play: 'on' with the camera, 'off' with fingers or keys, null not asked yet (decide). Earlier versions also wrote "off" after a refusal, without fd_camoff: that was no choice, so it is asked */ game: null, link: null, wait: null, choice: 'dance', song: 0, muted: false, mode: 'home', mine: new LocalHome(undefined, () => net.keeps), isle: null, bound: '', code: '', landings: 0, gift: null, // mine: your hand and your garden while the page is on its own. isle: the floating island you are on, code: the friend it belongs to, if it is not yours; bound: the same while you are on your way. gift: the seed the last match gave
  profile: (() => { const p = load('fd_profile'); if (p) return cleanProfile(p); const r = randomProfile(); if (r.look.hat >= FESTIVE) r.look.hat = 0; /* it would still be on in summer; at Christmas a bare head gets a Santa hat anyway */ const c = (navigator.language.split('-')[1] || '').toLowerCase(); if (COUNTRIES.includes(c)) r.country = c; return r; })(),
  heard: (load('fd_heard') || []).filter((i) => SONGS[i]), next() { this.song = shuffled(this.heard); store('fd_heard', this.heard); }, // remembered, so a new visit carries on the shuffle
  save() { store('fd_profile', this.profile); store('fd_cam', this.lent === 'bare' ? '' : this.lent ? 'on' : this.cam); /* lent: the camera broke down, so fingers fill in for now. That was nobody's choice, so it is never remembered */ },
  plate: (i, p) => `<div class="plate${i ? '' : ' you'}"><img class="flag" src="${flag(p.country)}" alt="${land(p.country)}"><span>${i ? '' : '<em>You</em> '}${nameText(p.name)}${p.bot ? ' (robot)' : ''}</span><b>0</b></div>`,
  pop(av, text, cls) { const [x, y] = this.world.project(av.headWorld()), d = document.createElement('div'); d.className = `pop ${cls}`; d.textContent = text; d.style.left = `${Math.max(100, Math.min(innerWidth - 100, x))}px`; d.style.top = `${Math.max(150, y - 85)}px`; $('#pops').append(d); setTimeout(() => d.remove(), 900); },
  bubble(av, i) { const d = document.createElement('div'); d.className = 'bubble'; d.textContent = EMOTES[i]; $('#pops').append(d); const f = () => { if (!d.isConnected) return; const [x, y] = this.world.project(av.headWorld()); d.style.left = `${Math.max(90, Math.min(innerWidth - 90, x))}px`; d.style.top = `${Math.max(140, y - 50)}px`; requestAnimationFrame(f); }; f(); setTimeout(() => d.remove(), 2600); this.audio.fx('emote'); },
  closeVersus(ms) { setTimeout(() => { const v = $('.versus'); if (v) { v.classList.add('out'); setTimeout(() => v.remove(), 400); } }, Math.max(0, ms)); },
};
const { world, audio, tracker, profile } = app; app.next();
const net = app.net = new Net(onNet); app.tally = watch(app);
const screen = (html, cls = '') => { ui.innerHTML = html; if (cls) ui.firstElementChild.classList.add(cls); return ui.firstElementChild; };
const dialog = (html) => { $('.modal')?.remove(); $('.toast')?.remove(); /* an old hint never lies on a window */ ui.insertAdjacentHTML('beforeend', `<div class="modal" role="dialog" aria-modal="true"><div class="panel">${html}</div></div>`); const m = $('.modal'); m.setAttribute('aria-label', $('h2', m)?.textContent || 'Fluffdown'); $('button,input', m)?.focus({ preventScroll: true }); return m; };
const closeDialog = () => $('.modal')?.remove();
/** where: 'low' leaves the buttons at the top of the town free. */
let unseen = null; // a page opened behind another one says its hint when somebody looks
function toast(t, ms = 4200, where = '') { if (document.hidden) { unseen = [t, ms, where]; return; } $('.toast')?.remove(); ui.insertAdjacentHTML('beforeend', `<div class="toast panel ${where}" role="status">${t}</div>`); const e = $('.toast'); setTimeout(() => e.remove(), ms); }
document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b) { audio.unlock(); audio.fx(b.dataset.back !== undefined ? 'back' : 'pop'); setTimeout(() => app.mode !== 'game' && lounge()); /* a moment later: this tap may have picked a game, and then the town's music is not fetched (audio.off) */ } }, true);

/** The match is over or abandoned: everything it put on the page goes with it. */
function drop() { const l = app.link; safe(() => app.game?.dispose()); /* whatever breaks while it is taken down, nobody is ever locked into a match */ app.game = app.link = app.wait = null; if (l?.local) l.send({ t: 'leave' }); l?.close?.(); $('#hud').innerHTML = $('#pops').innerHTML = $('#game-ui').innerHTML = ''; $('#hud').className = ''; document.body.classList.remove('playing', 'cammode'); }
const busy = () => !!app.wait || !!(app.game && !app.game.over);

// ---------- backdrop avatars for the menus ----------
let cast = [];
function setCast(list) { cast.forEach((c) => { world.scene.remove(c.av.root); c.av.dispose(); }); cast = list.map((c) => { const av = new Avatar(c.look, { twos: c.twos }); av.root.position.set(...c.at); av.root.scale.setScalar(c.s || 1); world.scene.add(av.root); return { ...c, av }; }); }
const lounge = () => { if (audio.on && audio.playing?.mode !== 'lounge') audio.play('lounge', undefined, 'lounge'); };
/** From the moment a game is picked nothing is fetched any more that is only for later: src/audio.js asks before it brings the town's Christmas tune or the other games' sounds. */
audio.off = () => app.mode === 'game' || app.mode === 'guide' || !!app.seeking || !!$('.modal') || performance.now() < (app.going || 0); const going = (secs) => { app.going = performance.now() + secs * 1000; }; // going: on the way into a game there are moments without a window, too

// ---------- screens ----------
let part = 'hat', invite = new URLSearchParams(location.search).get('room');
const LOGO = `<h1 class="logo" aria-label="Fluffdown">${[...'Fluffdown'].map((c, i) => `<span style="--i:${i}" aria-hidden="true">${c}</span>`).join('')}</h1>`;
/** The dressing room: you, big, and every outfit. Done takes you back to the town. */
function dressing() {
  closeTown(); net.send({ t: 'untown' }); drop(); app.mode = 'home';
  world.setMode('dance'); world.setPalette(SONGS[app.song].id); world.hype = 0.45; world.lines = 0; setCast([{ look: profile.look, at: [0, 0, 1.6], me: true }]);
  const el = screen(`<div class="home" data-v="look"><section class="panel look"><div class="tabs" role="group" aria-label="Wardrobe">${Object.keys(LOOK).map((k) => `<button data-p="${k}">${LOOK_LABEL[k]}</button>`).join('')}</div><div class="opts"></div><div class="stack row"><button class="btn small" id="rand">Surprise me</button><button class="btn go" id="done">Done</button></div></section></div>`);
  const press = (sel, key, val) => el.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', b.dataset[key] === String(val)));
  const relook = () => { const c = cast[0]; c.av.setLook(profile.look); c.av.hop(2.8); c.av.setFace('happy', 1); app.save(); };
  const parts = () => { press('.tabs button', 'p', part); { const t = $(`.tabs [data-p=${part}]`, el), b = t.parentElement; b.scrollTo({ left: t.offsetLeft - b.clientWidth / 2 + t.offsetWidth / 2, behavior: 'smooth' }); } const isC = part[0] === 'c' && part.length === 2, o = $('.opts', el); o.className = `opts${isC ? ' cols' : ''}`; o.innerHTML = LOOK[part].map((v, i) => (isC ? `<button class="opt sw" style="--c:${v}" aria-label="Colour ${i + 1}" data-o="${i}"></button>` : `<button class="opt" data-o="${i}">${v}</button>`)).join(''); press('.opt', 'o', part === 'hat' ? worn(profile.look) : profile.look[part]); homeCam(); if (!isC) sketch(el, part); };
  el.onclick = (e) => { const d = e.target.closest('button')?.dataset; if (!d) return; if (d.p) { part = d.p; parts(); } if (d.o) { profile.look[part] = +d.o; if (part === 'hat') { if (+d.o) delete profile.look.bare; else profile.look.bare = true; } press('.opt', 'o', d.o); relook(); } };
  $('#rand').onclick = () => { profile.look = randomLook(); parts(); relook(); world.burst(cast[0].av.headWorld(), 1.4); }; $('#done').onclick = () => { sketchId++; home(); };
  drag.y = 0; parts(); homeCam(); world.cut();
}
// ---------- the town square: where the game opens and where every match ends ----------
function closeTown() { closeIsle(); if (!app.town) return; safe(() => app.town.dispose()); app.town = null; }
// ---------- the floating islands ----------
const ferry = piece(() => import('./islandplay.js').then((m) => m.IslandPlay));
function closeIsle() { const i = app.isle; if (!i) return; app.isle = null; if (i.mine && i.home && app.gate) app.gate.things = Object.keys(i.home.things).length; /* the little island over the door knows what we have just seen, also when the line is gone */ app.visit?.dispose(); app.visit = null; app.mine.close(); i.dispose(); $('#game-ui').innerHTML = $('#pops').innerHTML = ''; }
/** Through a purple door (src/crossing.js): the picture closes, one place is swapped for the other behind it, and it opens when the new one stands. */
const swallow = (at) => crossing.shut({ at, face: face(profile.look), calm: world.calm, audio }), letOut = () => crossing.open(() => !world.fresh && !world.prep && (app.mode !== 'town' || !!app.town?.me));
/** To your own island, or with a friend's code to theirs. The town stays until the server has let you in; whoever is not let in falls out of the same door again. Without the server you still have your own. */
async function toIsle(code) {
  if (app.sailing || busy()) return; app.sailing = true; const n = app.landings, no = (why) => { letOut(); if (why) toast(why); }, stuck = 'The door is stuck. Try again in a moment.'; try {
    const demo = app.mine.demo, [P, up] = await Promise.all([ferry(), !demo && online(true), swallow(code ? null : app.town?.door?.rect())]); if (busy() || app.guide) return no(); if (!P) return no(stuck);
    if (up) { aboard(code); setTimeout(() => crossing.between() && app.landings === n && no(stuck), 7000); return; } if (code && !demo) return no('Can’t reach your friend’s island right now.'); if (app.mine.shut) return no('Can’t reach your island right now. It’s safe! Try again in a moment.'); app.mine.open({ ...profile }, (m) => { if (m.t === 'isle' && !app.isle) landed(m, (x) => app.mine.send(x)); else { app.isle?.msg(m); app.visit?.msg(m); if (m.t === 'isle') { closeDialog(); app.landings++; letOut(); } } });
  } catch { no(stuck); } finally { app.sailing = false; }
}
const aboard = (code) => { app.bound = code || ''; net.send({ t: 'isle', ...(code ? { code } : {}) }); };
/** The line broke while we are on an island. Nothing is lost, so nothing happens on the screen: we find our way back meanwhile, and the server's next picture goes on where we are (renew in src/islandplay.js). Only if that takes longer than ten seconds we leave, and then through the door. A phone that was asleep does not count those seconds. */
async function hold() {
  const i = app.isle; if (i.lost) return; i.lost = true; let left = 40, on = null; const lost = () => app.isle === i && i.lost, T = setInterval(() => {
    if (!lost()) { clearInterval(T); if (app.isle === i && net.up && left < 30) toast('You’re back!', 1800); return; } if (document.hidden) return;
    if (--left === 29) toast('Hang on, getting you back in…', 9000); if (left < 1) { clearInterval(T); i.lost = false; fromIsle('Connection lost. Reconnecting…'); }
  }, 250);
  for (let n = 0; lost(); n++) { if ((net.up || (await online(true))) && lost() && net.line !== on) { on = net.line; aboard(app.code); } await new Promise((r) => setTimeout(r, Math.min(1500, 250 * 1.5 ** n))); }
}
/** Back to the square, out of its purple door. say: why, if it was not your own idea. */
async function fromIsle(say, n = app.landings) {
  if (!app.isle || n !== app.landings) return; if (app.sailing) return typeof say === 'string' && void setTimeout(() => fromIsle(say, n), 500); app.sailing = true; const i = app.isle, v = world.cam.position.clone(), [x, y] = world.project(v.set(-3.02, 0.05, 0.62)), [x2] = world.project(v.set(-2.2, 0.05, 0.4));
  await swallow(x > 0 && x < innerWidth && y < innerHeight ? [x, y, x2 - x] : null); app.sailing = false; if (app.isle === i) { app.out = true; home(); } letOut(); if (say) toast(say);
}
/** The door has opened: m is the first picture of the island. */
async function landed(m, send) {
  const P = await ferry(); if (!P) return home(); if (busy()) return; app.room?.leave(); app.room = null; closeDialog(); closeTown(); drop(); setCast([]); ui.innerHTML = ''; app.mode = 'isle'; app.rival = null; app.seeking = false; stayAwake(false); lounge();
  app.isle = new P(app, { send, flag, land, toast, report, settings, friend, together, dialog, closeDialog, face, LOGO, home: () => { if (XMAS) app.eager ||= true; fromIsle(); }, play: (k) => { app.eager = k || true; fromIsle(); }, visit: toIsle, local: !!app.mine.on }); app.visit = new Visit({ box: () => $('#game-ui'), face, audio }); app.landings++; app.tag = () => app.save(); try { app.isle.msg(m); app.visit.msg(m); world.cut(); } finally { letOut(); }
}
/** The next dance song comes over in advance, but only for somebody who has been in town for a while. Straight after a lesson it was a megabyte and a half in front of the first ball. */
const ahead = (T) => setTimeout(() => { if (app.town === T && audio.on && !audio.off()) audio.load(SONGS[app.song].id, true); }, 5000);
/** Everything is here: two enormous buttons that start a game, and a town full of people to challenge. Without the server you still get the town, with its robots. */
async function home() {
  app.room?.leave(); if (app.town) { closeDialog(); return; } closeIsle(); drop(); app.rival = null; app.seeking = false; setCast([]); ui.innerHTML = ''; app.mode = 'town'; camRest.tick(); stayAwake(false); lounge();
  let sq, me, tries = 0; const T = app.town = new Town(app, { flag, land, face, toast, report, settings, friend, go: (g) => (g === 'zombies' ? monsters() : go(g)), lesson: (g, next) => decide().then((ok) => ok && lesson(g, next, () => { app.choice = g; camera(); robot(); })), LOGO, send: (m) => { if ((m.t === 'ask' || (m.t === 'answer' && m.yes)) && !app.cam) return void first(m); /* before anybody waits for you: a match never begins behind the question */ if (!sq) return net.send(m); if (m.t === 'walk') sq.walk(me, m.x, m.z); if (m.t === 'say') sq.say(me, m.i); if (m.t === 'act') sq.act(me, m.i); if (m.t === 'lolly') sq.lolly(me); if (m.t === 'plant') sq.plant(me, m.i, m.k); },
    robot: (g, p) => setTimeout(() => { if (app.town !== T) return; app.choice = g; camera(); robot(true, p); }, 900), use: (k) => (k === 'door' ? toIsle() : k === 'ranks' ? ranking() : dressing()) }); app.tag = T.tag; T.tag(); if (audio.on) ahead(T);
  // The town is never empty: on a slow line the robots come out first, and real people join as soon as the server answers.
  const alone = () => { if (sq || app.town !== T) return; sq = T.local = new Square({ now: () => performance.now(), note: (k, p, x) => app.mine.note(k, x, (m) => T.msg(m)) }); sq.eyes = app.eyes || 0; me = sq.join({ ...profile }, (m) => T.msg(m), app.mine.spot(), { seeds: app.mine.home.seeds }); T.msg(app.mine.gate(app.gate)); }, early = net.up ? 0 : setTimeout(alone, 600);
  const reach = async () => { const ok = await online(true); clearTimeout(early); if (app.town !== T) return ok; if (ok) { sq?.stop(); sq = T.local = null; net.send({ t: 'town' }); if (tries) toast('You’re back online!'); } else { alone(); if (!tries++) toast('Can’t reach other players right now, so it’s you and the robots.'); setTimeout(() => app.town === T && reach(), Math.min(30000, 1500 * 1.5 ** tries) * (0.7 + Math.random() * 0.6)); } return ok; };
  const up = await reach(); if (app.town !== T) return;
  if (!app.greeted) { app.greeted = true; const hint = isPhone ? 'Tap to walk. Tap people to play!' : 'Click or arrow keys to walk. Click people to play!'; if (up && XMAS) toast(hint, 4200, 'low'); else if (up) app.hint = hint; } // the seed comes first: src/plot.js says it when the first show is over
  pals.waiting(); warm(); stock();
}
/** The question comes before you ask somebody or say yes to them. Whoever asked you hears at once that you are getting ready ('soon'), and their question stays open for you. So you may take your time; only after 43 seconds they are told not to wait. */
async function first(m) {
  const yes = m.t === 'answer'; let late = 0; if (yes) { net.send({ t: 'soon', id: m.id }); late = setTimeout(() => { late = 0; net.send({ ...m, yes: false }); }, 43000); }
  const ok = await decide(); if (!yes) return ok && net.send(m); if (!late) return ok && app.town && toast('They had to move on. Tap them to ask back!'); clearTimeout(late); net.send(ok ? m : { ...m, yes: false });
}
/** While you walk about, fetch the games one after another, the one you played last first. Never during a match, and never on a data saver. */
async function stock() {
  if (app.stocked || navigator.connection?.saveData) return; app.stocked = true; const idle = () => new Promise((r) => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 4000 }) : r()), 900)); const calm = async () => { while (['game', 'isle'].includes(app.mode) || crossing.between() || document.hidden) await new Promise((r) => setTimeout(r, 2000)); await idle(); }; await new Promise((r) => setTimeout(r, 2600));
  await calm(); menu(); if (!(await ferry())) app.stocked = false; // what is behind the purple door comes first, so that it opens even when the line is bad
  for (const g of [...new Set(['guide', 'training', app.last, 'dance', 'tennis', 'zombies', 'fight'])]) { if (!g) continue; await calm(); await bring(g).catch(() => { app.stocked = false; }); }
  rouse();
}
/** Prepare every outfit's drawing while nothing is happening, so the first match never stutters. */
function warm() { if (app.warmed) return; app.warmed = true; setTimeout(() => { if (!app.game && !app.wait) world.warm([0, 1, 2, 3, 4, 5].map((i) => new Avatar({ ...randomLook(), species: i, top: i, legs: i % 4, back: i })), [new Ribbon('#fff').mesh]).catch(() => {}); draw(profile.look, 'hero', 900); }, 1600); }
const back = () => (app.room ? roomScreen() : home());
/** Open a room, or walk into one. */
function enterRoom(o) { app.room?.leave(); app.room = new Room(app, { net, online, home, setCast, cast: () => cast, camera, decide, report, songs, pals: () => pals, toast, flag, closeDialog, warm: () => { warm(); stock(); }, needs, learn, bring, howTo }, o); roomScreen(); }
function roomScreen() { closeTown(); drop(); app.rival = null; app.seeking = false; setCast([]); ui.innerHTML = ''; lounge(); app.room.show(); }
/** The whole journey from the front page: tap, get in view, play. The lesson and the game come over while the question is read: asked for after it, they stand behind a megabyte of sounds. */
async function go(g) { app.choice = g; going(10); goFull(); audio.clear(tune(g, app.song)); for (const x of [TEACH[g], g]) bring(x).catch(() => {}); if (!(await decide())) { going(0); return audio.more(); } app.choice = g; wakeUp(g); if (audio.on) audio.load(tune(g, app.song)); const play = (f) => { app.choice = g; camera(); f(); }; lesson(g, () => play(findSomeone), () => play(SIX.includes(g) ? robot : findSomeone)); } // the coach of the lesson is the first of the six: he is there at once
/** Zombies: which of them? The menu is a piece of its own (src/monsters.js), because it grows with every new world and nobody needs it before the town stands. If it does not come, the oldest game of them all begins: it never needed a menu. */
const menu = piece(() => import('./monsters.js').then((m) => m.monsters));
async function monsters() {
  bring('zombies').catch(() => {}); going(9); const T = app.town; let d; const slow = setTimeout(() => { d = dialog(`<h2>One moment…</h2>${dots}`); }, 250), M = await menu(); clearTimeout(slow); d?.remove(); going(0); if (app.town !== T || busy() || app.seeking) return; if (M) M({ dialog, closeDialog, go, act }); else go('zombies');
}
// ---------- learning to play ----------
/** Is this the very first time somebody plays this? On a slow line we wait three seconds for the guide at most, then just play. */
async function needs(g) { if (!TEACH[g]) return false; let d; const show = setTimeout(() => { d = dialog(`<h2>One moment…</h2>${dots}`); }, 250); try { const G = await Promise.race([bring(TEACH[g]), new Promise((r) => setTimeout(r, 3000))]); return !!G?.needed(g); } catch { return false; } finally { clearTimeout(show); d?.remove(); } }
/** First time: the hands-on guide, then `after`. Otherwise straight on with `next`. */
async function lesson(g, next, after) { const T = app.town, need = await needs(g); if (app.town !== T || app.wait || app.game) return; if (!need) return next(); if (await learn(g)) after(); }
/** The guide needs the whole screen, so the town or the room steps aside and comes back afterwards. */
async function learn(g) {
  if (!(await decide())) return false; const R = app.room; closeDialog(); closeTown(); if (!R) net.send({ t: 'untown' }); drop(); setCast([]); if (R) { R.el?.remove(); R.el = null; } ui.innerHTML = ''; app.mode = 'guide'; app.choice = g; const id = app.lessonId = (app.lessonId || 0) + 1; stayAwake(true); goFull(); camera();
  let guide; try { const [G] = await Promise.all([bring(TEACH[g]), TEACH[g] === 'training' ? bring(g) : 0]); if (app.lessonId !== id || app.mode !== 'guide') return false; guide = new G(app, g); app.guide = guide; await guide.run(); } catch (e) { oops(e); }
  if (app.guide === guide) app.guide = null; if (app.lessonId !== id || app.mode !== 'guide' || app.room !== R) return false; $('#hud').innerHTML = $('#pops').innerHTML = $('#game-ui').innerHTML = ''; $('#hud').className = ''; going(5); if (!R) await home(); else roomScreen(); return true;
}
/** What the rules should talk about: how you are playing right now, or without a match, whether there is a camera to play with. */
const rules = (g) => { const w = app.game?.inp || app.game?.mode || (app.cam !== 'on' || tracker.trouble === 'refused' ? (isPhone ? 'touch' : 'keys') : ''); return howFor(g, w); };
/** The rules in a few short lines, with the picture. For games that teach as they go, and in the middle of a match. again: the hands-on lesson, which ends that match, so it is only ever offered. */
function howTo(g, again) { const how = rules(g), d = dialog(`<h2>${GAMES[g].name}</h2><div class="howto ${g}">${act(g)}<ol>${how.map((l) => `<li>${l}</li>`).join('')}</ol></div>${how === GAMES[g].how ? '<p>No camera? Taps and keys do it all too.</p>' : ''}<button class="btn go" id="n">Got it!</button>${again ? '<button class="link" id="pr">Practice instead (ends this match)</button>' : ''}`); $('#n', d).onclick = closeDialog; if (again) $('#pr', d).onclick = () => { closeDialog(); again(); }; }
function settings() {
  const opts = [...COUNTRIES].sort((a, b) => land(a).localeCompare(land(b))), seg = (l, k, v, cur) => `<label>${l}</label><div class="seg">${v.map(([id, t]) => `<button data-${k}="${id}" aria-pressed="${String(id) === String(cur)}">${t}</button>`).join('')}</div>`;
  const d = dialog(`<h2 id="nm">${nameText(profile.name)}</h2><button class="btn small sun" id="reroll">New name</button><div class="set"><label for="ctry">Flag other players see</label><select id="ctry"><option value="earth">Planet Earth (private)</option>${opts.map((c) => `<option value="${c}">${land(c)}</option>`).join('')}</select><label>Next song</label><button class="btn small" id="sng">${SONGS[app.song].title}</button>${seg('Play with', 'i', [['on', WAYS.on.name], ['off', WAYS.off.name]], app.cam)}<small>The video never leaves this device. ${isPhone ? 'Tapping always works' : 'Keys always work'} too.</small></div><h3>How to play</h3>${picks('how')}<div class="acts"><button class="btn small" id="sd">Dress up</button><button class="btn small" id="sr">Ranking</button><button class="btn go" id="n" data-back>Done</button></div>${homeSet.row(net)}<a class="link" href="/privacy.html" target="_blank" rel="noopener">Privacy and safety</a>`), was = JSON.stringify(profile);
  $('#sng', d).onclick = () => songs(app.song, (i) => { app.song = i; settings(); }, settings); $('#sd', d).onclick = dressing; $('#sr', d).onclick = ranking; $('#ctry', d).value = profile.country; $('#ctry', d).onchange = (e) => { profile.country = e.target.value; app.tag(); }; $('#reroll', d).onclick = () => { profile.name = randomName(); $('#nm').textContent = nameText(profile.name); app.tag(); }; $('#n', d).onclick = () => { closeDialog(); if (JSON.stringify(profile) === was) return; if (app.town && !app.town.local) net.connect(profile).then(() => net.send({ t: 'town' })).catch(() => {}); else if (app.isle) app.isle.redress(); };
  homeSet.wire(d, { net, dialog, closeDialog, settings, toast, online });
  d.addEventListener('click', (e) => { const h = e.target.closest('[data-how]')?.dataset.how; if (h) return TEACH[h] ? learn(h) : howTo(h); const b = e.target.closest('.seg button'); if (!b) return; b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); setWay(b.dataset.i); });
}
/** Every song as a record. Tap one to hear its best bit. */
function songs(now, pick, no) {
  let on = now; const d = dialog(`<h2>Pick a song</h2><div class="discs">${SONGS.map((s, i) => `<button data-s="${i}" aria-pressed="${i === now}" style="--a:${world.colours(s.id).sky2};--b:${world.colours(s.id).b}"><i></i><span><b>${s.title}</b>${s.sub}</span></button>`).join('')}</div><div class="acts"><button class="btn go" id="y">Use this song</button><button class="btn" id="n" data-back>Back</button></div>`);
  $('.discs', d).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; on = +b.dataset.s; d.querySelectorAll('.discs button').forEach((x) => x.setAttribute('aria-pressed', x === b)); audio.preview(SONGS[on].id); }; $('#y', d).onclick = () => { closeDialog(); pick(on); }; $('#n', d).onclick = no || closeDialog;
}
// Each wardrobe button gets a small drawing of you wearing it, one per frame so the menu never stalls.
let model = null, sketchId = 0;
const VIEW = { species: 'head', pattern: 'head', eyes: 'head', hat: 'hat', face: 'head', build: 'body', top: 'top', legs: 'legs', back: 'back' };
const draw = (look, view, size) => { model ? model.setLook(look) : (model = new Avatar(look)); model.setPose(restPose()); model.root.rotation.y = 0; model.update(0.016, 0.5); return world.portrait(model, view, size); };
/** One of the six with the thing that is his. What dresses him comes with the game, never with the first page, so the card shows him bare for a moment if the line is slow. */
const grand = async (p) => { const who = rivalOf(p), { Rival, lookOf } = await import('./rivals.js'), av = new Avatar(lookOf(who, p.look, profile.look)), r = new Rival(av, who); if (who !== 'flump' && who !== 'dozy') { av.root.scale.setScalar(0.86); av.root.position.y = 0.1; } av.setPose(restPose()); for (let i = 0; i < 30; i++) av.update(0.016, 0.5); const c = world.portrait(av, 'hero', 900); r.dispose(); av.dispose(); return c; };
function sketch(el, p) { const id = ++sketchId; let i = 0; const step = () => { if (id !== sketchId || !el.isConnected || app.game || app.wait) return; const b = el.querySelector(`.opts [data-o="${i}"]`); if (!b) return; b.querySelector('canvas')?.remove(); b.prepend(draw({ ...profile.look, ...(p === 'species' ? { hat: 0, face: 0 } : p === 'eyes' ? { face: 0 } : {}), [p]: i, bare: true }, VIEW[p], 160)); i++; requestAnimationFrame(step); }; requestAnimationFrame(step); }
function homeCam() {
  const look = $('.home')?.dataset.v === 'look', close = look && ['hat', 'face', 'eyes', 'species', 'pattern'].includes(part), w = innerWidth, h = innerHeight;
  if (!look) return world.tall ? world.aim([0, 1.2, 7.4], [0, 0.52, 1.6], 4) : world.aim([0, 1.5, 7.2], [0, 1.42, 1.6], 4);
  if (world.tall) world.aim([0, 1.2, close ? 5.4 : 6.6], [0, close ? 1.05 : 0.25, 1.6], 4);
  else if (w < 980 || h < 560) world.aim([1, 1.4, 6.4], [1.35, 1.1, 1.6], 4);
  else world.aim(close ? [-0.6, 1.9, 5.4] : part === 'back' ? [-0.3, 1.6, 6.4] : [-0.6, 1.5, 6.6], close ? [-0.8, 1.55, 1.6] : [-0.9, 1.12, 1.6], 4);
}
addEventListener('resize', () => { if (app.mode === 'home') homeCam(); if (app.room) { app.room.castKey = ''; app.room.cam(); app.room.draw(true); } });

// ---------- camera set-up ----------
/**
 * One question in a player's life, before the browser asks for the camera: play with it, or with fingers (keys)? Every way into a game goes through decide(). app.cam holds the answer, and nothing else may ask for the camera:
 * without a yes there is no camera, no sign about it and no download for it. Taps, swipes and keys work in either case, and one tap changes it anywhere (.camsw).
 * With the camera nobody waits for it: it joins in as soon as it is awake and works out what it can see. Whatever goes wrong, the tracker says so (src/camcard.js), the game goes on with fingers, and it tries again by itself.
 */
async function decide() { mend(); if (app.cam) return true; if (bare()) { app.tally?.once('cam:none'); setWay('off', 'bare'); return true; } const w = await question(dialog); if (w) setWay(w); return !!w; }
/** The browser inside another app often has no camera to give at all. Then there is nothing to choose: straight on with fingers or keys. Nobody said no, so the question is still open for the next visit. */
const bare = () => !!globalThis.isSecureContext && !navigator.mediaDevices?.getUserMedia;
/** 'on' or 'off' from now on, also in the middle of a match. lent: nobody chose it, the tracking cannot go on (health.why): only for this visit, and after breakdowns only for this match. */
function setWay(w, lent = '') {
  app.cam = w; app.lent = w === 'off' ? lent : ''; if (!app.lent) store('fd_camoff', w === 'off'); app.save(); if (w === 'off') { tracker.stop(); if (tracker.trouble === 'refused') tracker.trouble = ''; letGo(app.game); app.game?.newWay?.(); return; }
  app.game?.newWay?.('hand'); camCard.again(); if (!busy() && !app.guide && !app.seeking) { tracker.trouble = ''; return; } camRest.fresh(); wakeUp(app.game ? app.last : app.choice); tracker.ask().catch(() => {});
}
/** It broke down again and again in the last match: the next one may try afresh. */
function mend() { if (app.lent === 'breaks' && !(app.game && !app.game.over)) { app.cam = 'on'; app.lent = ''; } }
function camera() { if (app.cam !== 'on') return; wakeUp(app.choice); camRest.fresh(); tracker.start().catch(() => {}); }
/** The models are big and slow to set up. Loading starts with the first tap on a game, or in the quiet of the town if the camera has been allowed before. */
function wakeUp(g) { if (app.cam === 'on' && !['refused', 'unable'].includes(tracker.trouble) && !navigator.connection?.saveData) tracker.prepare(g === 'zombies' || g === 'blast' ? 'play' : ''); }
async function rouse() { if (app.roused || app.cam !== 'on') return; app.roused = true; let ok = true; try { ok = (await navigator.permissions.query({ name: 'camera' })).state === 'granted'; } catch {} if (!ok) return; while (app.mode !== 'town' || document.hidden) { if (tracker.wanted) return; await new Promise((r) => setTimeout(r, 2000)); } wakeUp(app.last || app.choice); }
const camCard = new CamCard(app, () => { tracker.ask().catch(() => {}); }, setWay);
/** The camera never stays on while you just walk about town. The whole rule is in src/camrest.js; nothing else has to remember it. */
const camRest = app.camRest = new CamRest(app); setInterval(() => camRest.tick(), 1000);

// ---------- finding a rival ----------
async function online(quiet) { try { await net.connect(profile); net.send({ t: 'hello', token: net.token(), profile }); return true; } catch { if (quiet) return false; dialog(`<h2>Can't reach the party</h2><p>The game server isn't answering. You can still play a robot.</p><div class="acts"><button class="btn go" id="r">Play a robot</button><button class="btn" id="n" data-back>Back</button></div>`); $('#r').onclick = () => robot(true); $('#n').onclick = closeDialog; return false; } }
const dots = '<div class="dots" aria-hidden="true"><i></i><i></i><i></i></div>';
/** Look for a person, but never leave anyone waiting: a robot steps in after a few seconds. */
async function findSomeone(again) { if (!(await decide())) return; // again: the last one walked out before it had begun. Then we look on by ourselves, and the robot still comes when it was going to
  app.seeking = true; if (again !== true) app.robotAt = performance.now() + 8000; let left = Math.max(2, Math.ceil((app.robotAt - performance.now()) / 1000)), t = 0; const m = dialog(`<h2>Finding someone…</h2>${dots}<p id="cd">Robot steps in after ${left} seconds</p><div class="acts"><button class="btn go" id="r">Play a robot now</button><button class="btn" id="n" data-back>Cancel</button></div><p class="camsay" role="status"></p><button class="link camsw"></button>`), quit = () => { app.seeking = false; clearInterval(t); net.send({ t: 'leave' }); };
  app.search = m; $('#r', m).onclick = () => { quit(); robot(); }; $('#n', m).onclick = () => { quit(); closeDialog(); };
  const ok = await online(true); if (!m.isConnected || !app.seeking) return; if (!ok) { quit(); robot(true); return toast('Can’t reach other players right now, so here’s a robot!'); } net.send({ t: 'queue', game: app.choice });
  t = setInterval(() => { if (!m.isConnected || !app.seeking) return clearInterval(t); if (--left <= 0) { quit(); robot(); } else $('#cd', m).textContent = `Robot steps in after ${left} second${left > 1 ? 's' : ''}`; }, 1000);
}
const faces = new Map(), face = (look) => { const k = JSON.stringify(look); if (!faces.has(k)) faces.set(k, draw(look, 'head', 160).toDataURL()); return faces.get(k); };
const pals = new Friends(app, { net, online, dialog, closeDialog, toast, flag, land, face, enterRoom, withDone: busy, visitButton, visit: toIsle });
function friend() { pals.open(); }
/** The games in which the robot in the other seat is one of the six (shared/rivals.js). How far you have got with them stays on this device: { tennis: { step, won, last, lost } }. */
const SIX = ['tennis', 'fight', 'dance'], met = () => { const all = load('fd_six'); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; };
/** Whom to ask for. again: straight from the end of a match, so against the same face the first ball comes sooner. */
function foe(again) { if (!SIX.includes(app.choice)) return null; const { step, who } = whom(met()[app.choice], { cam: app.cam === 'on' }), T = app.trial, id = T?.who || who; return { who: id, pride: T?.pride ?? step, fast: again === true && id === rivalOf(app.rival) }; }
/** After a match against one of them. Somebody who has left has not lost. */
function learnt(m) { const who = rivalOf(app.rival), g = app.last; if (who && SIX.includes(g) && m.gone === undefined && m.winner >= 0 && !app.trial) { const all = met(); store('fd_six', { ...all, [g]: played(all[g], who, m.winner === app.seat, tooEasy(g, m.scores[1 - app.seat])) }); } }
/** Who comes if you beat this one: his files are fetched before you need them (src/tennis.js). */
app.nextOne = () => { const who = rivalOf(app.rival); return who && SIX.includes(app.last) ? whom(played(met()[app.last], who, true), { cam: app.cam === 'on' }).who : ''; };
/** Only on this computer, for looking at things: /?rival=blip&pride=2 always brings him, and &gag= with the names of some gags plays these first, in this order, with the referee in the page. It knows then whether his flaw costs him the ball or saves it. */
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { const q = new URLSearchParams(location.search), who = q.get('rival'); if (isRival(who)) app.trial = { who, pride: Math.max(0, Math.min(5, q.get('pride') | 0)), gags: (q.get('gag') || '').split(',').filter(Boolean) }; }
/** "Play together" on an island: a room for the two of you, and they are asked at once. p: the friend who is there. */
async function together(p) { const i = app.isle, call = app.code || (await pals.codeOf(p)); if (app.isle !== i || busy()) return; if (call) enterRoom({ game: app.choice, call }); else friend(); }
/** Robots are refereed by the server too, so beating one counts for your country. Offline, the page referees and nothing counts. */
async function robot(offline, who, again) {
  if (!(await decide())) return; const ask = who ? null : foe(again), T = app.trial; going(10); closeDialog(); camera(); if (offline !== true && !T?.gags.length && (await online(true))) return net.send({ t: 'robot', game: app.choice, song: app.song, ...ask });
  if (ask && !T && app.choice !== 'fight' && app.here?.size && !app.here.has(ask.who)) ask.who = [...app.here].filter(isRival).at(-1) || ask.who; /* no line, so his files cannot come: then somebody whose files are here. In the ring everybody's are */ net.send({ t: 'untown' }); const link = new LocalLink(app.choice, app.song, (m) => { if (app.link !== link) return; const k = seedOf(app.last); if (m.t === 'end' && k && earned(link.m, 0)) app.gift = app.mine.won(k); play(m); }, ask); if (T) link.r.must = () => { const l = app.game?.show?.piles || {}; return Object.keys(l).find((k) => l[k].some((g) => g.id === T.gags[0])); }; begin({ game: app.choice, song: app.song, you: 0, rival: { ...(link.rival || who || randomProfile()), bot: true } }, link);
}
/** The world table: this week and all time. */
async function ranking() {
  let data; try { data = await (await fetch(atHome('/ranks'), { cache: 'no-store' })).json(); } catch { return toast('The ranking isn’t answering. Try again in a moment.'); }
  const days = Math.max(1, Math.ceil((data.ends - Date.now()) / 864e5)), d = dialog(`<h2>World ranking</h2><div class="seg"><button data-w="now">This week</button><button data-w="all">All time</button></div><ol class="table"></ol><p>Beat a person: 3 points for your flag. Lose to one: 1. Beat a robot: 1.<br>New week in ${days} day${days > 1 ? 's' : ''}.</p><button class="btn go" id="n">Done</button>`); d.classList.add('ranks');
  const show = (w) => { const l = data[w], top = l[0]?.[1] || 1, mine = l.findIndex(([c]) => c === profile.country), row = ([c, p], i) => `<li class="${c === profile.country ? 'me' : ''}"><b>${i + 1}</b><img class="flag" src="${flag(c)}" alt=""><span>${land(c)}<i style="width:${Math.max(4, p / top * 100)}%"></i></span><b>${p.toLocaleString()}</b></li>`; d.querySelectorAll('[data-w]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === w)); $('.table', d).innerHTML = l.slice(0, 20).map(row).join('') + (mine >= 20 ? row(l[mine], mine) : '') + (mine < 0 ? `<li class="me none"><img class="flag" src="${flag(profile.country)}" alt=""><span>${l.length ? `No points for ${the(profile.country)} yet. Go and win some!` : `Nobody has scored yet. Be the first, for ${the(profile.country)}!`}</span></li>` : ''); };
  d.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => show(b.dataset.w); }); $('#n', d).onclick = closeDialog; show('now');
}

/** A new version of the page, if page and home are changed one after the other. There it can be found at any moment and not only when a line opens, so it also waits for whoever is in a room, on an island or on the way into a game. */
const fresh = twoSteps(() => !app.game && !app.wait && app.mode !== 'guide' && !$('.modal') && !app.room && !app.isle && !app.sailing && !(performance.now() < app.going));
function onNet(m) {
  if (m.t === 'hello' && fresh) return m.v && fresh(m.v, m.js);
  if (m.t === 'hello') { if (m.v && app.build && m.v !== app.build && !app.game && !app.wait && app.mode !== 'guide' && !$('.modal')) return location.reload(); app.build ||= m.v; return; } // a newer version went live: pick it up while nobody is mid-match
  if (pals.msg(m)) return; if (homeSet.msg(m, { toast })) return;
  if (m.t === 'isle') { if (busy() || app.guide) { letOut(); return net.send({ t: 'untown' }); } app.code = m.mine ? '' : app.bound; if (app.isle) { const same = app.isle.lost && app.isle.renew(m); app.isle.lost = false; if (same) return app.visit?.msg(m, true); closeDialog(); app.landings++; app.isle.msg(m); app.visit?.msg(m); return letOut(); } return landed(m, (x) => net.send(x)); }
  if (m.t === 'away') { if (m.out) return app.isle && !app.mine.on ? fromIsle(m.why === 'gone' && app.visit?.m?.mine ? '' : awayText(m.why)) : undefined; /* your own home is only gone if you deleted it, and that is said by homeSet */ if (app.isle?.lost) { app.isle.lost = false; return fromIsle(awayText(m.why)); } letOut(); return toast(awayText(m.why)); } // out: we were on an island, and are not any more. Else we stay where we are
  if (m.t === 'notice' && m.code === 'slow' && crossing.between()) letOut(); if (app.isle && !app.mine.on) { app.visit?.msg(m); if (app.isle.msg(m)) return; if (m.t === 'offline') return void hold(); if (m.t === 'notice' && ['blocked', 'reported'].includes(m.code)) return toast('Done. You won’t see them again.'); }
  if (app.town && !app.town.local) { if (app.town.msg(m)) return; if (m.t === 'offline') { closeTown(); home(); return toast('Connection lost. Reconnecting…'); } if (m.t === 'notice' && ['blocked', 'reported'].includes(m.code)) return toast('Done. You won’t see them again.'); }
  if (m.t === 'ranks') { app.award = m; return; } if (m.t === 'seed') { app.gift = m; return; } // it came while the match is still on the screen: the town shows it when you are back
  if (m.t === 'hang') { if (busy()) toast(m.me ? (m.on ? 'Hang on, getting you back in…' : 'You’re back!') : m.on ? 'Hang on, they’re coming back!' : 'They’re back!', m.on ? 11000 : 1800); return; } // a line broke in mid-match: the seat is kept for ten seconds and the game goes on
  if (app.room) {
    if (m.t === 'room') { if (!app.room.gone) app.room.hear(m); return; }
    if (m.t === 'offline') { if (busy()) roomScreen(); app.room.lost(); return; }
    if (m.t === 'left') { if (app.game?.over) return; roomScreen(); return toast('Your friend had to stop. Your room is still open.'); }
    if (m.t === 'emote' && !app.game && !app.wait) { if (!app.muted) app.room.emote(m.i); return; }
    if (m.t === 'notice' && !['timeout'].includes(m.code)) { const T = { noroom: 'No room has that code. Check it, or ask your friend for the link.', full: 'That room already has two people in it.', moved: 'You opened this room somewhere else, so it closed here.', slow: 'Too many tries. Wait a moment.', busy: 'Too many rooms are open right now. Try again soon.' }; if (m.code === 'moved') app.room.gone = true, app.room = null, history.replaceState(null, '', location.pathname); home(); return toast(T[m.code] || 'Done. You won’t see them again.'); }
  } else if (m.t === 'room') return net.send({ t: 'quit' });
  if (m.t === 'match') { if ((app.link?.local && busy()) || !isGame(m.game)) return net.send({ t: 'leave' }); /* an offline match that is over is no reason to say no: begin() clears it away */ app.sought = app.seeking; app.began = 0; app.seeking = false; app.choice = m.game; begin(m, net.matchLink ? net.matchLink(m) : { send: (x) => net.send(x), now: () => net.now(), bot: !!m.rival.bot }); if (m.moved) toast('New server. Fresh start!'); mend(); return camera(); }
  if (m.t === 'notice') { const T = { slow: 'Too many tries. Wait a moment.', timeout: 'Several players reported you this week, so you can only play friends and robots for now.', blocked: 'Blocked. You will never be matched with them again.', reported: 'Thank you. Reported and blocked: you will never be matched again.' }; if (m.code === 'timeout') { app.seeking = false; closeDialog(); } if (['blocked', 'reported'].includes(m.code)) back(); toast(T[m.code]); return; }
  if (app.link && (app.game || app.wait) && !app.link.local) { // a lesson has no link. Whatever the town still had to say on a slow line is nothing to it, and neither is a line that breaks: when it is over, home() connects again
    if (m.t === 'start') app.began = performance.now();
    if (m.t === 'left' && app.sought && !app.game?.over && (!app.began || performance.now() - app.began < 6000)) { home(); camera(); findSomeone(true); return toast('They had to go. Looking for someone else…'); }
    if (m.t === 'left') { if (app.game?.over) { if (app.lastEnd?.gone === undefined) toast('They have gone home.'); app.rivalGone = true; const b = $('#again'); if (b) { b.disabled = false; b.textContent = app.last === 'zombies' ? 'One more night!' : 'Find someone new'; } } else { app.wait ? drop() : (app.game.over = true); $('.versus')?.remove(); audio.stop(); const d = dialog('<h2>They had to go</h2><p>Your rival left the match.</p><div class="acts"><button class="btn go" id="f">Find someone new</button><button class="btn" id="h" data-back>Back to town</button></div>'); $('#f', d).onclick = () => { home(); camera(); findSomeone(); }; $('#h', d).onclick = back; } return; }
    if (m.t === 'offline') { const over = app.game?.over; home(); if (!over) toast('Connection lost.'); return; }
    if (m.t === 'emote') { if (!app.muted && app.game) app.bubble(app.game.av[1], m.i); return; }
    if (m.t === 'again') return toast('They want to play again!');
    play(m);
  } else if (m.t === 'offline' && !app.guide) closeDialog();
}

// ---------- match ----------
/** The game says it is ready; the referee hears it when the camera is, too, or after a few seconds at most. So the first punch counts. */
function patient(link) { const send = link.send; link.send = (x) => { if (x?.t !== 'ready') return send.call(link, x); tracker.settled().then(() => { if (app.link === link) send.call(link, x); }); }; }
/** Both faces go up at once and stay up while the game itself is fetched and built, so nobody ever looks at a stuck screen. Whatever the referee says meanwhile is kept and handed over. */
async function begin(m, link) {
  closeTown(); drop(); if (app.guide) { app.guide.stop?.(); app.guide = null; } setCast([]); app.link = link; patient(link); app.seat = m.you; app.rival = { ...m.rival, pal: m.friend }; app.rivalGone = false; app.award = app.lastEnd = app.gift = null; app.mode = 'game'; app.last = m.game; stayAwake(true); document.body.classList.add('playing');
  const g = GAMES[m.game], w = app.wait = { q: [] }, V = (p, s) => `<div class="vs"><p><img class="flag" src="${flag(p.country)}" alt=""><br>${nameText(p.name)}<small>${s}</small></p></div>`;
  screen(`<div class="versus ${m.game}${g.team ? ' team' : ''}">${V(profile, land(profile.country))}${V(m.rival, m.rival.bot ? 'Robot' : land(m.rival.country))}${g.team ? '<div class="horde" aria-hidden="true"><img src="/art/horde.png" alt=""></div><b>Team up!</b>' : '<b>VS</b>'}</div>`); document.querySelectorAll('.vs').forEach((v, i) => v.prepend(draw(i ? m.rival.look : profile.look, 'hero', 900))); app.art = null; if (rivalOf(m.rival)) grand(m.rival).then((c) => { if (app.link !== link) return; app.art = c; $('.versus .vs:nth-child(2) canvas')?.replaceWith(c); }).catch(oops); audio.fx('super'); if (g.team) audio.fx('groan');
  audio.clear(tune(m.game, m.song)); if (audio.on) audio.load(tune(m.game, m.song)); const slow = setTimeout(() => { if (app.wait !== w) return; $('.versus')?.insertAdjacentHTML('beforeend', `<div class="vslow" role="status">Getting ${g.name.toLowerCase()} ready…${dots}<button class="btn small" data-back>Back</button></div>`); const b = $('.vslow button'); if (b) b.onclick = () => { link.send({ t: 'leave' }); back(); }; }, 2500);
  try { const [Game] = await Promise.all([bring(m.game), new Promise((r) => requestAnimationFrame(() => setTimeout(r, 420)))]); if (app.wait !== w) return; app.game = new Game(app, { ...m, link }); }
  catch (e) { oops(e); if (app.wait !== w) return; link.send({ t: 'leave' }); drop(); $('.versus')?.remove(); const d = dialog('<h2>That didn’t load</h2><p>The line may be weak, or a new version just came out.</p><div class="acts"><button class="btn go" id="r">Try again</button><button class="btn" id="n" data-back>Back</button></div>'); $('#r', d).onclick = () => location.reload(); $('#n', d).onclick = () => back(); return; }
  finally { clearTimeout(slow); $('.vslow')?.remove(); }
  app.wait = null; world.cut(); gameBar(); for (const x of w.q) safe(() => play(x));
}
function gameBar() {
  const g = $('#game-ui'); g.innerHTML = '<div class="gbar"><button class="btn" id="em" aria-label="Say something"><svg viewBox="0 0 24 24"><path d="M12 3C6 3 2 6.5 2 11c0 2.600 1.300 4.700 3.500 6.200L5 22l5-3.200c.7.1 1.300.2 2 .2 6 0 10-3.500 10-8s-4-8-10-8z" fill="currentColor"/></svg><span>Say something</span></button><button class="btn" id="lv" aria-label="Leave or report"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/></svg><span>Leave or report</span></button><button class="btn camsw"></button></div>'; let menu = null; const close = () => { menu?.remove(); menu = null; };
  const open = (h) => { close(); g.insertAdjacentHTML('beforeend', `<div class="menu panel">${h}</div>`); menu = $('.menu', g); return menu; };
  $('#em', g).onclick = () => { if (menu) return close(); open(EMOTES.map((e, i) => `<button data-e="${i}">${e}</button>`).join('')).onclick = (e) => { const i = e.target.closest('[data-e]')?.dataset.e; /* closest: a browser that translates the page puts elements of its own inside our buttons */ if (i === undefined || performance.now() - (app.lastEm || -1e4) < 2000) return; app.lastEm = performance.now(); app.bubble(app.game.av[0], +i); app.link.send({ t: 'emote', i: +i }); close(); }; };
  $('#lv', g).onclick = () => { if (menu) return close(); const bot = app.link.bot; const mm = open(`<button data-x="leave">Leave match</button><button data-x="how">How to play</button>${bot ? '' : `<button data-x="mute">${app.muted ? 'Show' : 'Hide'} their messages</button><button data-x="block">Block</button><button data-x="report">Report</button>`}`); mm.onclick = (e) => { const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return; close(); if (x === 'leave') { app.link.send({ t: 'leave' }); back(); } if (x === 'how') { const g = app.last; howTo(g, bot && TEACH[g] ? () => { app.link.send({ t: 'leave' }); learn(g).then((ok) => { if (ok && !app.room) { app.choice = g; robot(); } }); } : null); } if (x === 'mute') app.muted = !app.muted; if (x === 'block') net.send({ t: 'block' }); if (x === 'report') report(); }; };
}
function report(id) { const d = dialog(`<h2>What happened?</h2><p>Reporting also blocks this player for good.</p><div class="opts2">${REPORTS.map((r, i) => `<button class="opt" data-r="${i}">${r}</button>`).join('')}</div><button class="link" id="n" data-back>Never mind</button>`); d.onclick = (e) => { const r = e.target.closest('[data-r]')?.dataset.r; if (r !== undefined) { net.send({ t: 'report', reason: +r, id }); if (id !== undefined) closeDialog(); } }; $('#n', d).onclick = () => { closeDialog(); if (app.lastEnd && app.game?.over) results(app.lastEnd); }; }
/** Two characters side by side, for a win you share. */
function duo(a, b) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1240; c.height = 900; g.drawImage(draw(a, 'hero', 900), 0, 0); g.translate(1240, 0); g.scale(-1, 1); g.drawImage(draw(b, 'hero', 900), 0, 0); return c; }
function play(m) {
  if (app.wait) return void app.wait.q.push(m); const g = app.game; if (!g) return; app.tally?.heard(m); if (m.t !== 'end') return g.msg(m); const show = safe(() => g.finish(m.winner)); safe(() => learnt(m)); /* the dance tells it with its figures first: { words, card } in ms, and what to say then */ app.lastEnd = m; if (app.slept(m)) return; if (m.gone !== undefined && !app.link.bot) toast(m.winner === -2 ? 'Your teammate had to go. Great work, both of you!' : 'They had to go, so the match ends here.'); const T = { ...tale(app.last, m, app.seat), ...(show?.words && show) }, good = T.res === 'win' || T.res === 'tie', team = m.winner === -2; $('#hud').classList.add('done'); $('#game-ui').innerHTML = ''; let out = false;
  setTimeout(() => { if (app.game !== g || out) return; if (!m.short) finale(T.res, /* the short evening has said it already */ team ? duo(profile.look, app.rival.look) : (!good && app.art) || draw(good ? profile.look : app.rival.look, 'hero', 900), T.line, T.word); $('#pops').querySelectorAll('.verdict,.edge,.splash').forEach((e) => e.remove()); audio.fx(good ? 'win' : 'lose'); audio.say(team ? (m.saved && !m.on ? 'saved' : 'over') : T.voice || T.res, true); if (good) { if (!team) world.flash(); /* the two of you come from a cut, and the big picture with its flying letters is flash enough */ world.punch = 2; world.rain(400); world.cannon(-5); world.cannon(5); } }, T.words || 250);
  const card = () => { if (app.game !== g || out) return; out = true; try { results(m); } catch (e) { oops(e); back(); } }; setTimeout(card, T.card || (m.short ? 1000 : app.last === 'fight' ? 1600 : 3000)); g.skip = card; // the end of a match always leads somewhere
}
function results(m) {
  app.room?.played.add(app.last); $('#game-ui').innerHTML = ''; const me = app.seat, T = tale(app.last, m, me), win = T.res === 'win', bot = app.link.bot, dance = app.last === 'dance', W = world, a = app.award; W.hype = 1; if (win) W.rain(320); if (dance) app.next(); if (audio.on) audio.load(tune(app.last, app.song));
  const box = (p, i) => `<div class="${m.winner === i || (m.winner === -2 && win) ? 'w' : ''}"><img class="flag" src="${flag(p.country)}" alt=""><b>${T.big[i].toLocaleString('en')}<small>${T.unit[i]}</small></b>${nameText(p.name)}</div>`, palm = tracker.see === 'hand', hand = tracker.see === 'body' || palm;
  const d = dialog(`<h2>${T.title}</h2><div class="scores">${box(profile, me)}${m.winner === -2 ? '<i class="plus" aria-hidden="true">+</i>' : ''}${box(app.rival, 1 - me)}</div><p>${(dance && !m.stats?.[me]?.best && rules('dance') !== GAMES.dance.how ? [isPhone ? 'Tap the arrow that lights up' : 'Press the arrow on the big picture'] : T.lines).join(', ')}</p>${a ? `<p class="award"><img class="flag" src="${flag(a.country)}" alt=""><span>${a.pts ? `<b>+${a.pts}</b> for ${the(a.country)}!${a.place > 0 ? ` Now number ${a.place} this week` : ''}` : a.bot && !win ? (m.winner === -2 ? `Reach wave 5 to score for ${the(a.country)}` : `Win to score for ${the(a.country)}`) : `${land(a.country)} thanks you! Daily points all used`}</span></p>` : ''}${app.gift ? giftRow(app.gift, !app.room) : ''}<div class="acts"><button class="btn go" id="again">${app.rivalGone ? (app.last === 'zombies' ? 'One more night!' : 'Find someone new') : 'Play again!'}</button><button class="btn sun" id="home">${app.room ? 'Back to room' : 'Back to town'}</button></div>${!win && TEACH[app.last] && (bot || app.room) ? '<button class="link" id="lrn">How to play</button>' : ''}${hand && !app.rivalGone ? `<p class="hfh">${palm ? 'Or hold up an open palm to play again' : 'Or hold one hand up high to play again'}</p>` : ''}${bot ? '' : `<div class="duo2">${app.rival.pal ? '' : '<button class="link" id="addf">Add as friend</button>'}<button class="link" id="rep">Report or block</button></div>`}`); d.classList.add('res'); if (app.last === 'zombies') d.classList.add('slow'); { const t = performance.now(); d.addEventListener('click', (e) => { if (e.isTrusted && performance.now() - t < 1000) { e.stopPropagation(); e.preventDefault(); } }, true); } /* whoever is still tapping has not seen the card yet */ if ($('#lrn', d)) $('#lrn', d).onclick = () => { const g = app.last; if (!app.room) app.link.send({ t: 'leave' }); learn(g).then((ok) => { if (ok && !app.room) { app.choice = g; camera(); robot(); } }); }; if (hand) handsFree($('#again', d), tracker, palm ? 1.5 : 1.2);
  $('#again', d).focus({ preventScroll: true }); $('#again', d).onclick = (e) => { if (app.room) { const R = app.room; roomScreen(); R.ready(); } else if (bot) { app.choice = app.last; robot(false, null, true); } else if (app.rivalGone) { home(); camera(); findSomeone(); } else { net.send({ t: 'again' }); e.target.disabled = true; e.target.textContent = 'Waiting for them…'; } }; $('#home', d).onclick = () => { if (!app.room) app.link.send({ t: 'leave' }); back(); }; if ($('#togarden', d)) $('#togarden', d).onclick = () => { app.link.send({ t: 'leave' }); toIsle(); }; if (!bot) $('#rep', d).onclick = () => report(); if ($('#addf', d)) $('#addf', d).onclick = (e) => { net.send({ t: 'befriend' }); e.target.remove(); };
}

/** The card with a question on it (shared/arenaon.js). The same card as always, with other buttons. q: { end: what the referee would say now, ms, answer(1 or 0) }, or { too: name } when the other one has answered. */
app.dusk = (q) => {
  if (q.too) { const e = $('.modal.res .too'); if (e) e.textContent = `${q.too} wants to stay up!`; return; } const g = app.game; app.lastEnd = q.end; results(q.end); const d = $('.modal.res'); if (!d) return; d.querySelectorAll('.hfh,.duo2,#lrn').forEach((e) => e.remove()); const a = $('.acts', d), till = performance.now() + q.ms - 500; a.className = 'acts dusk'; a.innerHTML = '<button class="btn go" id="stay">Stay up!</button><button class="btn sun" id="bed">Go to bed <b></b></button>'; if (!app.link.bot) a.insertAdjacentHTML('beforebegin', '<p class="too" role="status"></p>');
  const s = $('#stay', a), b = $('#bed', a), tick = () => { if (!b.isConnected || app.game !== g) return; $('b', b).textContent = Math.max(0, Math.ceil((till - performance.now()) / 1000)); setTimeout(tick, 250); }; tick(); s.focus({ preventScroll: true }); s.onclick = () => { s.disabled = true; if (!app.link.bot) s.textContent = `Waiting for ${nameText(app.rival.name)}…`; q.answer(1); }; b.onclick = () => { s.disabled = b.disabled = true; q.answer(0); };
  if (tracker.see === 'hand' || tracker.see === 'body') { handsFree(s, tracker, tracker.see === 'hand' ? 1.5 : 1.2); a.insertAdjacentHTML('afterend', `<p class="hfh">${tracker.see === 'hand' ? 'Or hold up an open palm to stay up' : 'Or hold one hand up high to stay up'}</p>`); }
};
/** The ordinary card straight away, without what comes before it otherwise. */
app.slept = (m) => { const g = app.game; if (!g.dusk) return false; g.onceMore(0); setTimeout(() => { if (app.game === g) results(m); }, 450); return true; };
app.awake = () => { closeDialog(); app.lastEnd = null; $('#hud').classList.remove('done'); gameBar(); };
/** A robot sits in the other seat now. was: who has gone. */
app.seated = (was) => { app.sought = false; if (!app.game?.over) gameBar(); toast(`${was} had to go. A robot jumps in!`); };

// ---------- main loop ----------
let last = performance.now(), selfT = 0;
/** One picture of whatever is going on: the town, a match, a lesson, or the menus with their figures. */
function picture(dt, now) {
  if (app.town) return app.town.update(dt); if (app.isle) return app.isle.update(dt); if (app.game) return app.game.update(dt);
  const beat = audio.playing ? Math.max(0, (audio.c.currentTime - audio.playing.t0) * audio.playing.T.bpm / 60) : now / 560, ks = Object.keys(MOVES);
  cast.forEach((c, i) => { const live = c.me && tracker.state === 'on' && tracker.ok, b = Math.floor(beat / 2) + i * 3; c.av.setPose(live ? tracker.pose : b % 3 && $('.home')?.dataset.v === 'start' ? movePose(ks[(b * 7 + i) % ks.length]) : groove(beat)); if (c.me) c.av.yaw = part === 'back' && $('.home')?.dataset.v === 'look' ? 2.5 : drag.y; c.av.update(dt, beat); });
  world.update(dt, beat, audio.playing ? audio.kickNow() : Math.exp(-(beat % 1) * 5), audio.on ? audio.levels() : null);
}
/** If something in a picture breaks it is told (src/oops.js), and the world is drawn all the same: nobody ever sits in front of a frozen screen because of a word or a hat. */
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; app.fps = (app.fps || 60) * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05;
  const t = world.t; try { picture(dt, now); } catch (e) { oops(e); if (world.t === t) safe(() => world.update(dt, now / 560, 0, null)); }
  if ((selfT += dt) > 0.08) { selfT = 0; safe(() => { camCard.update(); if (camCard.shown) { const S = $('#selfie'), hit = tracker.pow.at(-1); S.classList.toggle('hit', !!hit && now - hit.t < 260); tracker.draw(S, false); } }); }
}
const drag = { y: 0 }; let dx = null, tap = 0; $('#c').addEventListener('pointerdown', (e) => { dx = tap = e.clientX; }); addEventListener('pointermove', (e) => { if (dx !== null && app.mode === 'home') { drag.y += (e.clientX - dx) * 0.011; dx = e.clientX; } }); addEventListener('pointerup', (e) => { if (dx !== null && app.mode === 'home' && Math.abs(e.clientX - tap) < 8) app.dress?.(); dx = null; }); // tapping your character opens the wardrobe
// Out of sight the camera is switched off (src/camrest.js), except in a match, which goes on. Coming back it starts again wherever it was running before and is still of use: a lesson, the results with their raised hand, a search.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { camRest.tick(); if (app.mode !== 'game') audio.stop(); return; }
  if (unseen) { toast(...unseen); unseen = null; } const was = camRest.back(); net.poke(); if (app.mode !== 'game') lounge(); if (!idle(app)) { tracker.wake(); camera(); } else if (was && !resting(app)) camera();
});
// Phones sometimes take the graphics away from a page in the background. If they don't come back, start again.
$('#c').addEventListener('webglcontextlost', () => { const check = () => { if (document.hidden) return setTimeout(check, 1000); setTimeout(() => { if (world.r?.getContext().isContextLost()) location.reload(); }, 2500); }; check(); });
invite ? enterRoom({ code: invite, make: true }) : early(app, (g) => (g === 'zombies' ? monsters() : go(g)), home, () => online(true)) || home(); requestAnimationFrame(frame);
