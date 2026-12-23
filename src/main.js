import '@fontsource/shrikhand'; import '@fontsource-variable/familjen-grotesk'; import './style.css';
import { World } from './world.js';
import { Avatar } from './avatar.js';
import { Audio } from './audio.js';
import { Tracker } from './tracking.js';
import { Net, LocalLink } from './net.js';
import { DanceGame, groove } from './dance.js';
import { TennisGame } from './tennis.js';
import { Ribbon } from './fx.js';
import { finale } from './drama.js';
import { Town } from './town.js';
import { Square } from '../shared/square.js';
import { isPhone, stayAwake, goFull, handsFree } from './phone.js';
import { LOOK, LOOK_LABEL, COLORS, COUNTRIES, EMOTES, REPORTS, cleanProfile, nameText, randomLook, randomName, randomProfile } from '../shared/catalog.js';
import { SONGS } from '../shared/songs.js';
import { MOVES, movePose, restPose } from '../shared/pose.js';

const FLAGS = import.meta.glob('../node_modules/flag-icons/flags/4x3/??.svg', { eager: true, query: '?url', import: 'default' });
const EARTH = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 48'><path fill='#2b2f6b' d='M0 0h64v48H0z'/><circle cx='32' cy='24' r='17' fill='#3aa0ff'/><path fill='#46cf7c' d='M22 15c5-6 11-3 10 2s-7 4-6 9-7 2-7-3 1-6 3-8zm14 8c5-3 10 0 9 5s-6 9-9 7-4-9 0-12z'/></svg>")}`;
const flag = (c) => (c === 'earth' ? EARTH : FLAGS[`../node_modules/flag-icons/flags/4x3/${c}.svg`]);
const names = new Intl.DisplayNames(['en'], { type: 'region' }), land = (c) => (c === 'earth' ? 'Planet Earth' : names.of(c.toUpperCase()));
const the = (c) => (/^(United|Netherlands|Philippines|Bahamas|Maldives|Comoros|Gambia|Dominican|Central African|Isle of|Falkland|Faroe|Cayman|Cook|Marshall|Solomon|Turks|British|US |U\.S\.|Seychelles)/.test(land(c)) ? 'the ' : '') + land(c);
const $ = (s, r = document) => r.querySelector(s), ui = $('#ui');
const store = (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch {} }, load = (k) => { try { return JSON.parse(localStorage[k]); } catch { return null; } };

const app = window.__app = {
  world: (() => { try { return new World($('#c')); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="modal"><div class="panel"><h2>No graphics here</h2><p>This browser can’t draw Fluffdown. Update it, turn on hardware acceleration in its settings, or try another browser.</p></div></div>'); throw e; } })(), audio: new Audio(), tracker: new Tracker(), hud: $('#hud'), seat: 0, input: load('fd_input') || 'camera', game: null, choice: 'dance', song: 0, muted: false, mode: 'home',
  profile: (() => { const p = load('fd_profile'); if (p) return cleanProfile(p); const r = randomProfile(); const c = (navigator.language.split('-')[1] || '').toLowerCase(); if (COUNTRIES.includes(c)) r.country = c; return r; })(),
  save() { store('fd_profile', this.profile); store('fd_input', this.input); },
  plate: (i, p) => `<div class="plate${i ? '' : ' you'}"><img class="flag" src="${flag(p.country)}" alt="${land(p.country)}"><span>${i ? '' : '<em>You</em> '}${nameText(p.name)}${p.bot ? ' (robot)' : ''}</span><b>0</b></div>`,
  pop(av, text, cls) { const [x, y] = this.world.project(av.headWorld()), d = document.createElement('div'); d.className = `pop ${cls}`; d.textContent = text; d.style.left = `${Math.max(100, Math.min(innerWidth - 100, x))}px`; d.style.top = `${Math.max(150, y - 85)}px`; $('#pops').append(d); setTimeout(() => d.remove(), 900); },
  bubble(av, i) { const d = document.createElement('div'); d.className = 'bubble'; d.textContent = EMOTES[i]; $('#pops').append(d); const f = () => { if (!d.isConnected) return; const [x, y] = this.world.project(av.headWorld()); d.style.left = `${Math.max(90, Math.min(innerWidth - 90, x))}px`; d.style.top = `${Math.max(140, y - 50)}px`; requestAnimationFrame(f); }; f(); setTimeout(() => d.remove(), 2600); this.audio.fx('emote'); },
  closeVersus(ms) { setTimeout(() => { const v = $('.versus'); if (v) { v.classList.add('out'); setTimeout(() => v.remove(), 400); } }, Math.max(0, ms)); },
};
const { world, audio, tracker, profile } = app;
const net = app.net = new Net(onNet);
const screen = (html, cls = '') => { ui.innerHTML = html; if (cls) ui.firstElementChild.classList.add(cls); return ui.firstElementChild; };
const dialog = (html) => { $('.modal')?.remove(); ui.insertAdjacentHTML('beforeend', `<div class="modal" role="dialog" aria-modal="true"><div class="panel">${html}</div></div>`); const m = $('.modal'); $('button,input', m)?.focus({ preventScroll: true }); return m; };
const closeDialog = () => $('.modal')?.remove();
function toast(t) { $('.toast')?.remove(); ui.insertAdjacentHTML('beforeend', `<div class="toast panel" role="status">${t}</div>`); const e = $('.toast'); setTimeout(() => e.remove(), 4200); }
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { audio.unlock(); audio.fx(b.dataset.back !== undefined ? 'back' : 'pop'); if (app.mode !== 'game') lounge(); } }, true);

// ---------- backdrop avatars for the menus ----------
let cast = [];
function setCast(list) { cast.forEach((c) => { world.scene.remove(c.av.root); c.av.dispose(); }); cast = list.map((c) => { const av = new Avatar(c.look, { twos: c.twos }); av.root.position.set(...c.at); av.root.scale.setScalar(c.s || 1); world.scene.add(av.root); return { ...c, av }; }); }
const lounge = () => { if (audio.on && audio.playing?.mode !== 'lounge') audio.play('lounge', undefined, 'lounge'); };

// ---------- screens ----------
let part = 'hat', invite = new URLSearchParams(location.search).get('room'); if (invite) history.replaceState(null, '', location.pathname);
const LOGO = `<h1 class="logo" aria-label="Fluffdown">${[...'Fluffdown'].map((c, i) => `<span style="--i:${i}" aria-hidden="true">${c}</span>`).join('')}</h1>`;
/** The dressing room: you, big, and every outfit. Done takes you back to the town. */
function dressing() {
  closeTown(); net.send({ t: 'untown' }); app.game?.dispose(); app.game = null; app.mode = 'home'; $('#hud').innerHTML = $('#pops').innerHTML = $('#game-ui').innerHTML = '';
  world.setMode('dance'); world.setPalette(SONGS[app.song].id); world.hype = 0.45; world.lines = 0; setCast([{ look: profile.look, at: [0, 0, 1.6], me: true }]);
  const el = screen(`<div class="home" data-v="look"><section class="panel look"><div class="tabs" role="group" aria-label="Wardrobe">${Object.keys(LOOK).map((k) => `<button data-p="${k}">${LOOK_LABEL[k]}</button>`).join('')}</div><div class="opts"></div><div class="stack row"><button class="btn small" id="rand">Surprise me</button><button class="btn go" id="done">Done</button></div></section></div>`);
  const press = (sel, key, val) => el.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', b.dataset[key] === String(val)));
  const relook = () => { const c = cast[0]; c.av.setLook(profile.look); c.av.hop(2.8); c.av.setFace('happy', 1); app.save(); };
  const parts = () => { press('.tabs button', 'p', part); { const t = $(`.tabs [data-p=${part}]`, el), b = t.parentElement; b.scrollTo({ left: t.offsetLeft - b.clientWidth / 2 + t.offsetWidth / 2, behavior: 'smooth' }); } const isC = part[0] === 'c' && part.length === 2, o = $('.opts', el); o.className = `opts${isC ? ' cols' : ''}`; o.innerHTML = LOOK[part].map((v, i) => (isC ? `<button class="opt sw" style="--c:${v}" aria-label="Colour ${i + 1}" data-o="${i}"></button>` : `<button class="opt" data-o="${i}">${v}</button>`)).join(''); press('.opt', 'o', profile.look[part]); homeCam(); if (!isC) sketch(el, part); };
  el.onclick = (e) => { const d = e.target.closest('button')?.dataset; if (!d) return; if (d.p) { part = d.p; parts(); } if (d.o) { profile.look[part] = +d.o; press('.opt', 'o', d.o); relook(); } };
  $('#rand').onclick = () => { profile.look = randomLook(); parts(); relook(); world.burst(cast[0].av.headWorld(), 1.4); }; $('#done').onclick = () => { sketchId++; home(); };
  drag.y = 0; parts(); homeCam(); world.cut();
}
// ---------- the town square: where the game opens and where every match ends ----------
function closeTown() { if (!app.town) return; app.town.dispose(); app.town = null; }
/** Everything is here: two enormous buttons that start a game, and a town full of people to challenge. Without the server you still get the town, with its robots. */
async function home() {
  if (app.town) { closeDialog(); return; } app.game?.dispose(); app.game = null; app.rival = null; app.pending = null; app.seeking = false; app.placed = false; setCast([]); ui.innerHTML = ''; $('#hud').innerHTML = $('#pops').innerHTML = ''; app.mode = 'town'; stayAwake(false); document.body.classList.remove('playing', 'cammode'); $('#hud').classList.remove('done'); lounge(); if (audio.on) audio.load(SONGS[app.song].id);
  let sq, me, tries = 0; const T = app.town = new Town(app, { flag, land, toast, report, settings, friend, go, LOGO, invite: invite && (() => { const k = invite; invite = null; goFull(); joinRoom(k); }),
    send: (m) => { if (!sq) return net.send(m); if (m.t === 'walk') sq.walk(me, m.x, m.z); if (m.t === 'say') sq.say(me, m.i); if (m.t === 'act') sq.act(me, m.i); if (m.t === 'lolly') sq.lolly(me); },
    robot: (g, p) => setTimeout(() => { if (app.town !== T) return; app.choice = g; withInput(() => robot(true, p)); }, 900), use: (k) => (k === 'ranks' ? ranking() : dressing()) }); app.tag = T.tag; T.tag();
  // The town is never empty: on a slow line the robots come out first, and real people join as soon as the server answers.
  const alone = () => { if (sq || app.town !== T) return; sq = T.local = new Square({ now: () => performance.now() }); me = sq.join({ ...profile }, (m) => T.msg(m)); }, early = net.up ? 0 : setTimeout(alone, 600);
  const reach = async () => { const ok = await online(true); clearTimeout(early); if (app.town !== T) return ok; if (ok) { sq?.stop(); sq = T.local = null; net.send({ t: 'town' }); if (tries) toast('You’re back online!'); } else { alone(); if (!tries++) toast('Can’t reach other players right now, so it’s you and the robots.'); setTimeout(() => app.town === T && reach(), Math.min(30000, 1500 * 1.5 ** tries) * (0.7 + Math.random() * 0.6)); } return ok; };
  const up = await reach(); if (app.town !== T) return;
  if (!app.warmed) { app.warmed = true; if (up) toast(isPhone ? 'Tap to walk. Tap someone to challenge them!' : 'Click or use the arrow keys to walk. Click someone to challenge them!'); setTimeout(() => { if (!app.game) world.warm([0, 1, 2, 3, 4, 5].map((i) => new Avatar({ ...randomLook(), species: i, top: i, legs: i % 4, back: i })), [new Ribbon('#fff').mesh]).catch(() => {}); draw(profile.look, 'hero', 900); }, 1600); }
}
const back = home;
/** The whole journey from the front page: tap, get in view, play. */
function go(g) { app.choice = g; goFull(); if (audio.on) audio.load(g === 'dance' ? SONGS[app.song].id : 'court'); withInput(findSomeone); }
function settings() {
  const opts = [...COUNTRIES].sort((a, b) => land(a).localeCompare(land(b))), seg = (l, k, v, cur) => `<label>${l}</label><div class="seg">${v.map(([id, t]) => `<button data-${k}="${id}" aria-pressed="${String(id) === String(cur)}">${t}</button>`).join('')}</div>`;
  const d = dialog(`<h2 id="nm">${nameText(profile.name)}</h2><button class="btn small sun" id="reroll">New name</button><div class="set"><label for="ctry">Flag other players see</label><select id="ctry"><option value="earth">Planet Earth (private)</option>${opts.map((c) => `<option value="${c}">${land(c)}</option>`).join('')}</select>${seg('Next song', 's', SONGS.map((s, i) => [i, s.title]), app.song)}${seg('Play with', 'i', [['camera', 'Your body'], ['keys', isPhone ? 'Buttons' : 'Keyboard']], app.input)}</div><div class="acts"><button class="btn small" id="sd">Dress up</button><button class="btn small" id="sr">Ranking</button><button class="btn go" id="n">Done</button></div><a class="link" href="/privacy.html" target="_blank" rel="noopener">Privacy and safety</a>`), was = JSON.stringify(profile);
  $('#sd', d).onclick = dressing; $('#sr', d).onclick = ranking; $('#ctry', d).value = profile.country; $('#ctry', d).onchange = (e) => { profile.country = e.target.value; app.tag(); }; $('#reroll', d).onclick = () => { profile.name = randomName(); $('#nm').textContent = nameText(profile.name); app.tag(); }; $('#n', d).onclick = () => { closeDialog(); if (JSON.stringify(profile) !== was && app.town && !app.town.local) { net.connect(profile).then(() => net.send({ t: 'town' })).catch(() => {}); } };
  d.addEventListener('click', (e) => { const b = e.target.closest('.seg button'); if (!b) return; b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); if (b.dataset.s) { app.song = +b.dataset.s; if (audio.on) audio.load(SONGS[app.song].id); } else { app.input = b.dataset.i; app.save(); if (app.input === 'keys') tracker.stop(); } });
}
// Each wardrobe button gets a small drawing of you wearing it, one per frame so the menu never stalls.
let model = null, sketchId = 0;
const VIEW = { species: 'head', pattern: 'head', eyes: 'head', hat: 'head', face: 'head', build: 'body', top: 'top', legs: 'legs', back: 'back' };
const draw = (look, view, size) => { model ? model.setLook(look) : (model = new Avatar(look)); model.setPose(restPose()); model.root.rotation.y = 0; model.update(0.016, 0.5); return world.portrait(model, view, size); };
function sketch(el, p) { const id = ++sketchId; let i = 0; const step = () => { if (id !== sketchId || !el.isConnected || app.game) return; const b = el.querySelector(`.opts [data-o="${i}"]`); if (!b) return; b.querySelector('canvas')?.remove(); b.prepend(draw({ ...profile.look, ...(p === 'species' ? { hat: 0, face: 0 } : p === 'eyes' ? { face: 0 } : {}), [p]: i }, VIEW[p], 160)); i++; requestAnimationFrame(step); }; requestAnimationFrame(step); }
function homeCam() {
  const look = $('.home')?.dataset.v === 'look', close = look && ['hat', 'face', 'eyes', 'species', 'pattern'].includes(part), w = innerWidth, h = innerHeight;
  if (!look) return world.tall ? world.aim([0, 1.2, 7.4], [0, 0.52, 1.6], 4) : world.aim([0, 1.5, 7.2], [0, 1.42, 1.6], 4);
  if (world.tall) world.aim([0, 1.2, close ? 5.4 : 6.6], [0, close ? 1.05 : 0.25, 1.6], 4);
  else if (w < 980 || h < 560) world.aim([1, 1.4, 6.4], [1.35, 1.1, 1.6], 4);
  else world.aim(close ? [-0.6, 1.9, 5.4] : part === 'back' ? [-0.3, 1.6, 6.4] : [-0.6, 1.5, 6.6], close ? [-0.8, 1.55, 1.6] : [-0.9, 1.12, 1.6], 4);
}
addEventListener('resize', () => app.mode === 'home' && homeCam());

// ---------- camera set-up ----------
function withInput(next, back = closeDialog) {
  if (app.input === 'keys' || (tracker.state === 'on' && (!isPhone || app.placed))) return next();
  if (tracker.state === 'on') return spot(next, back);
  const m = dialog(`<h2>Your body is the controller!</h2><p>Your character copies your moves. Nobody ever sees you: the video never leaves this device.</p><div class="acts"><button class="btn go" id="on">Turn on camera</button><button class="btn" id="keys">No camera? Use ${isPhone ? 'buttons' : 'the keyboard'}</button></div><button class="link" id="no" data-back>Back</button>`);
  $('#no', m).onclick = back; $('#keys', m).onclick = () => useKeys(next); $('#on', m).onclick = () => spot(next, back);
}
function useKeys(next) { app.input = 'keys'; app.save(); closeDialog(); next(); }
/** Get into position. Nobody has to walk back to the screen: holding a hand up starts the game. */
async function spot(next, back) {
  stayAwake(true);
  const d = dialog(`<h2>${isPhone ? 'Prop up your phone' : 'Find your spot'}</h2><div class="camw"><canvas class="cam" width="640" height="480"></canvas></div><div class="side"><p class="hint" role="status">Waking up the camera…</p><div class="acts"><button class="btn go" id="ok" disabled>I'm ready</button><button class="btn" id="no" data-back>Back</button></div></div>`); d.classList.add('spot');
  let live = true, good = 0, was = 0, at = performance.now(); const cv = $('.cam', d), ok = $('#ok', d), done = () => { live = false; closeDialog(); }; $('#no', d).onclick = () => { done(); back(); }; ok.onclick = () => { done(); app.placed = true; next(); };
  const tick = () => { if (!live || !d.isConnected) return; const v = tracker.video; if (v?.videoWidth) { const h = Math.round(640 * v.videoHeight / v.videoWidth); if (cv.height !== h) cv.height = h; } tracker.draw(cv, true); let t = tracker.state === 'model' ? 'Learning to dance… (first time only)' : ''; if (tracker.state === 'on') { const now = performance.now(), dt = Math.min(0.25, (now - at) / 1000); at = now; good = tracker.ok ? Math.min(1, good + dt) : Math.max(0, good - dt * 2); ok.disabled = good < 0.4; const w = tracker.why; t = good >= 0.4 && w !== 'close' ? 'Got you! Hold one hand up to start' : { nobody: isPhone ? 'Lean it on something, then take two big steps back' : 'Step into view so we can see your shoulders', close: 'Take a big step back', arms: 'Nearly: fit your arms and hips in' }[w] || 'Hold it there…'; if (good >= 0.4 && was < 0.4) audio.fx('grade', 2); was = good; } if (t && $('.hint', d).textContent !== t) $('.hint', d).textContent = t; requestAnimationFrame(tick); }; tick(); handsFree(ok, tracker, 0.9);
  try { await tracker.start(); if (!live) tracker.stop(); } catch (e) {
    if (!live) return; live = false; const why = { NotAllowedError: 'Camera access is blocked. Allow it in your browser’s site settings, then try again.', NotFoundError: 'No camera found. Plug one in, or play with buttons.', NotReadableError: 'Another app is using your camera. Close it and try again.', Insecure: 'Cameras only work over a secure (https) link or on localhost.' }[e.name] || 'The body tracker could not load. Check your connection and try again.';
    console.warn('camera', e); const f = dialog(`<h2>No camera yet</h2><p>${why}</p><div class="acts"><button class="btn go" id="re">Try again</button><button class="btn" id="keys">Use buttons</button></div>`); $('#re', f).onclick = () => spot(next, back); $('#keys', f).onclick = () => useKeys(next);
  }
}

// ---------- finding a rival ----------
async function online(quiet) { try { await net.connect(profile); net.send({ t: 'hello', token: net.token(), profile }); return true; } catch { if (quiet) return false; dialog(`<h2>Can't reach the party</h2><p>The game server isn't answering. You can still play a robot.</p><div class="acts"><button class="btn go" id="r">Play a robot</button><button class="btn" id="n" data-back>Back</button></div>`); $('#r').onclick = () => robot(true); $('#n').onclick = closeDialog; return false; } }
const dots = '<div class="dots" aria-hidden="true"><i></i><i></i><i></i></div>';
/** Look for a person, but never leave anyone waiting: a robot steps in after a few seconds. */
async function findSomeone() {
  app.seeking = true; const m = dialog(`<h2>Finding someone…</h2>${dots}<p id="cd">Robot steps in after 8 seconds</p><div class="acts"><button class="btn go" id="r">Play a robot now</button><button class="btn" id="n" data-back>Cancel</button></div>`), quit = () => { app.seeking = false; clearInterval(t); net.send({ t: 'leave' }); }; let left = 8, t = 0;
  $('#r', m).onclick = () => { quit(); robot(); }; $('#n', m).onclick = () => { quit(); closeDialog(); };
  const ok = await online(true); if (!m.isConnected || !app.seeking) return; if (!ok) { quit(); robot(true); return toast('Can’t reach other players right now, so here’s a robot!'); } net.send({ t: 'queue', game: app.choice });
  t = setInterval(() => { if (!m.isConnected || !app.seeking) return clearInterval(t); if (--left <= 0) { quit(); robot(); } else $('#cd', m).textContent = `Robot steps in after ${left} second${left > 1 ? 's' : ''}`; }, 1000);
}
async function friend() {
  if (!(await online())) return;
  const m = dialog(`<h2>Play a friend</h2><div class="duo"><button class="btn go" data-mk="dance">Dance!</button><button class="btn sun" data-mk="tennis">Tennis!</button></div><p>Pick one and you’ll get a link to send them.</p><form id="jf"><label for="cd">Got a code?</label><div class="row"><input id="cd" autocomplete="off" autocapitalize="characters" placeholder="MANGO-TEAPOT-42"><button class="btn small" style="flex:none">Join</button></div></form><button class="link" id="n" data-back>Back</button>`);
  m.querySelectorAll('[data-mk]').forEach((b) => { b.onclick = () => { app.choice = b.dataset.mk; net.send({ t: 'create', game: app.choice, song: app.song }); }; }); $('#jf', m).onsubmit = (e) => { e.preventDefault(); joinRoom($('#cd').value); }; $('#n', m).onclick = closeDialog;
}
async function joinRoom(code) { if (await online()) net.send({ t: 'join', code }); }
/** Robots are refereed by the server too, so beating one counts for your country. Offline, the page referees and nothing counts. */
async function robot(offline, who) {
  closeDialog(); if (offline !== true && (await online(true))) return net.send({ t: 'robot', game: app.choice, song: app.song });
  net.send({ t: 'untown' }); const link = new LocalLink(app.choice, app.song, (m) => app.game?.link === link && play(m)); begin({ game: app.choice, song: app.song, you: 0, rival: { ...(who || randomProfile()), bot: true } }, link);
}
/** The world table: this week and all time. */
async function ranking() {
  let data; try { data = await (await fetch('/ranks', { cache: 'no-store' })).json(); } catch { return toast('The ranking isn’t answering. Try again in a moment.'); }
  const days = Math.max(1, Math.ceil((data.ends - Date.now()) / 864e5)), d = dialog(`<h2>World ranking</h2><div class="seg"><button data-w="now">This week</button><button data-w="all">All time</button></div><ol class="table"></ol><p>Beat a person: 3 points for your flag. Lose to one: 1. Beat a robot: 1.<br>New week in ${days} day${days > 1 ? 's' : ''}.</p><button class="btn go" id="n">Done</button>`); d.classList.add('ranks');
  const show = (w) => { const l = data[w], top = l[0]?.[1] || 1, mine = l.findIndex(([c]) => c === profile.country), row = ([c, p], i) => `<li class="${c === profile.country ? 'me' : ''}"><b>${i + 1}</b><img class="flag" src="${flag(c)}" alt=""><span>${land(c)}<i style="width:${Math.max(4, p / top * 100)}%"></i></span><b>${p.toLocaleString()}</b></li>`; d.querySelectorAll('[data-w]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === w)); $('.table', d).innerHTML = l.slice(0, 20).map(row).join('') + (mine >= 20 ? row(l[mine], mine) : '') + (mine < 0 ? `<li class="me none"><img class="flag" src="${flag(profile.country)}" alt=""><span>${l.length ? `No points for ${the(profile.country)} yet. Go and win some!` : `Nobody has scored yet. Be the first, for ${the(profile.country)}!`}</span></li>` : ''); };
  d.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => show(b.dataset.w); }); $('#n', d).onclick = closeDialog; show('now');
}

function onNet(m) {
  if (m.t === 'hello') { if (m.v && app.build && m.v !== app.build && !app.game && !$('.modal')) return location.reload(); app.build ||= m.v; return; } // a newer version went live: pick it up while nobody is mid-match
  if (app.town && !app.town.local) { if (app.town.msg(m)) return; if (m.t === 'offline') { closeTown(); home(); return toast('Connection lost. Reconnecting…'); } if (m.t === 'notice' && ['blocked', 'reported'].includes(m.code)) return toast('Done. You won’t see them again.'); }
  if (m.t === 'ranks') { app.award = m; return; }
  if (m.t === 'match') { if (app.game?.link.local) return net.send({ t: 'leave' }); app.seeking = false; app.choice = m.game; const link = { send: (x) => net.send(x), now: () => net.now(), bot: !!m.rival.bot }; if (app.input === 'keys' || (tracker.state === 'on' && (!isPhone || app.placed))) return begin(m, link); app.pending = []; audio.fx('super'); return withInput(() => { const q = app.pending || []; app.pending = null; begin(m, link); q.forEach(play); }, () => { net.send({ t: 'leave' }); if (!app.town) return back(); closeDialog(); app.pending = null; net.send({ t: 'town' }); }); }
  if (app.pending && !app.game) { if (m.t === 'left' || m.t === 'offline') { if (m.t === 'left' && app.town) { closeDialog(); app.pending = null; net.send({ t: 'town' }); } else home(); toast(m.t === 'left' ? 'They had to go.' : 'Connection lost.'); } else if (m.t === 'start') app.pending.push(m); return; }
  if (m.t === 'room') { const url = `${location.origin}${location.pathname}?room=${m.code}`, d = dialog(`<h2>Your room is open</h2><p>Send this code or link to your friend.</p><div class="code">${m.code}</div>${dots}<div class="acts"><button class="btn sun" id="cp">${isPhone && navigator.share ? 'Share link' : 'Copy link'}</button><button class="btn" id="n" data-back>Close room</button></div>`); $('#cp', d).onclick = async () => { if (isPhone && navigator.share) { try { await navigator.share({ title: 'Fluffdown', text: 'Dance battle me!', url }); } catch {} return; } try { await navigator.clipboard.writeText(url); $('#cp').textContent = 'Copied!'; } catch { $('.code').textContent = url; } }; $('#n', d).onclick = () => { net.send({ t: 'leave' }); closeDialog(); }; return; }
  if (m.t === 'notice') { const T = { noroom: 'That room is closed or the code is wrong.', slow: 'Too many tries. Wait a moment.', timeout: 'Several players reported you this week, so you can only play friends and robots for now.', blocked: 'Blocked. You will never be matched with them again.', reported: 'Thank you. Reported and blocked: you will never be matched again.' }; if (m.code === 'timeout') closeDialog(); if (['blocked', 'reported'].includes(m.code)) back(); toast(T[m.code]); return; }
  if (app.game && !app.game.link.local) {
    if (m.t === 'left') { if (app.game.over) { toast('They have gone home.'); const b = $('#again'); if (b) b.disabled = true; app.rivalGone = true; } else { app.game.over = true; audio.stop(); const d = dialog('<h2>They had to go</h2><p>Your rival left the match.</p><div class="acts"><button class="btn go" id="f">Find someone new</button><button class="btn" id="h" data-back>Back to town</button></div>'); $('#f', d).onclick = () => { home(); withInput(findSomeone); }; $('#h', d).onclick = back; } return; }
    if (m.t === 'offline') { const over = app.game.over; home(); if (!over) toast('Connection lost.'); return; }
    if (m.t === 'emote') { if (!app.muted) app.bubble(app.game.av[1], m.i); return; }
    if (m.t === 'again') return toast('They want to play again!');
    play(m);
  } else if (m.t === 'offline') closeDialog();
}

// ---------- match ----------
function begin(m, link) {
  closeTown();  $('#hud').classList.remove('done'); $('#pops').innerHTML = '';  app.game?.dispose(); app.game = null; setCast([]); app.seat = m.you; app.rival = m.rival; app.rivalGone = false; app.award = null; app.mode = 'game'; app.last = m.game; stayAwake(true); document.body.classList.add('playing'); document.body.classList.toggle('cammode', app.input === 'camera'); $('#selfie').classList.toggle('on', app.input === 'camera');
  const V = (p, s) => `<div class="vs"><p><img class="flag" src="${flag(p.country)}" alt=""><br>${nameText(p.name)}<small>${s}</small></p></div>`;
  screen(`<div class="versus">${V(profile, land(profile.country))}${V(m.rival, m.rival.bot ? 'Robot' : land(m.rival.country))}<b>VS</b></div>`); document.querySelectorAll('.vs').forEach((v, i) => v.prepend(draw(i ? m.rival.look : profile.look, 'hero', 900))); audio.fx('super');
  audio.on && audio.load(m.game === 'dance' ? SONGS[m.song].id : 'court'); app.game = new (m.game === 'dance' ? DanceGame : TennisGame)(app, { ...m, link }); world.cut(); gameBar();
}
function gameBar() {
  const g = $('#game-ui'); g.innerHTML = '<div class="gbar"><button class="btn" id="em" aria-label="Say something"><svg viewBox="0 0 24 24"><path d="M12 3C6 3 2 6.5 2 11c0 2.600 1.300 4.700 3.500 6.200L5 22l5-3.200c.7.1 1.300.2 2 .2 6 0 10-3.500 10-8s-4-8-10-8z" fill="currentColor"/></svg><span>Say something</span></button><button class="btn" id="lv" aria-label="Leave or report"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/></svg><span>Leave or report</span></button></div>'; let menu = null; const close = () => { menu?.remove(); menu = null; };
  const open = (h) => { close(); g.insertAdjacentHTML('beforeend', `<div class="menu panel">${h}</div>`); menu = $('.menu', g); return menu; };
  $('#em', g).onclick = () => { if (menu) return close(); open(EMOTES.map((e, i) => `<button data-e="${i}">${e}</button>`).join('')).onclick = (e) => { const i = e.target.dataset.e; if (i === undefined || performance.now() - (app.lastEm || -1e4) < 2000) return; app.lastEm = performance.now(); app.bubble(app.game.av[0], +i); app.game.link.send({ t: 'emote', i: +i }); close(); }; };
  $('#lv', g).onclick = () => { if (menu) return close(); const bot = app.game.link.bot; const mm = open(`<button data-x="leave">Leave match</button>${bot ? '' : `<button data-x="mute">${app.muted ? 'Show' : 'Hide'} their messages</button><button data-x="block">Block</button><button data-x="report">Report</button>`}`); mm.onclick = (e) => { const x = e.target.dataset.x; if (!x) return; close(); if (x === 'leave') { app.game.link.send({ t: 'leave' }); back(); } if (x === 'mute') app.muted = !app.muted; if (x === 'block') net.send({ t: 'block' }); if (x === 'report') report(); }; };
}
function report(id) { const d = dialog(`<h2>What happened?</h2><p>Reporting also blocks this player for good.</p><div class="opts2">${REPORTS.map((r, i) => `<button class="opt" data-r="${i}">${r}</button>`).join('')}</div><button class="link" id="n" data-back>Never mind</button>`); d.onclick = (e) => { const r = e.target.dataset.r; if (r !== undefined) { net.send({ t: 'report', reason: +r, id }); if (id !== undefined) closeDialog(); } }; $('#n', d).onclick = () => { closeDialog(); if (app.lastEnd && app.game?.over) results(app.lastEnd); }; }
function play(m) { if (m.t === 'end') { const g = app.game; g.finish(m.winner); app.lastEnd = m; const me = m.winner === app.seat, tie = m.winner < 0, win = tie || me; document.querySelector('#hud').classList.add('done'); $('#game-ui').innerHTML = '';
    setTimeout(() => { if (app.game !== g) return; finale(tie ? 'tie' : me ? 'win' : 'lose', draw(tie || me ? profile.look : app.rival.look, 'hero', 900), tie ? 'Exactly the same score!' : me ? (app.last === 'dance' ? `by ${(m.scores[app.seat] - m.scores[1 - app.seat]).toLocaleString()} points` : `${m.scores[app.seat]} – ${m.scores[1 - app.seat]}`) : 'Get them next time!'); $('#pops').querySelectorAll('.verdict,.edge,.splash').forEach((e) => e.remove()); audio.fx(win ? 'win' : 'lose'); audio.say(tie ? 'tie' : me ? 'win' : 'lose', true); if (win) { world.flash(); world.punch = 2; world.rain(400); world.cannon(-5); world.cannon(5); } }, 250);
    setTimeout(() => app.game === g && results(m), 3000); } else app.game.msg(m); }
function results(m) {
  $('#game-ui').innerHTML = ''; const me = app.seat, win = m.winner === me, tie = m.winner < 0, st = m.stats[me], bot = app.game.link.bot, dance = app.last === 'dance', W = world; W.hype = 1; if (win) W.rain(320); if (dance) app.song = (app.song + 1) % SONGS.length; if (audio.on) audio.load(dance ? SONGS[app.song].id : 'court');
  const box = (p, i) => `<div class="${m.winner === i ? 'w' : ''}"><img class="flag" src="${flag(p.country)}" alt=""><b>${m.scores[i].toLocaleString()}</b>${nameText(p.name)}</div>`;
  const d = dialog(`<h2>${tie ? 'A perfect tie!' : win ? 'You win!' : 'Beat them this time!'}</h2><div class="scores">${box(profile, me)}${box(app.rival, 1 - me)}</div><p>${dance ? `Best streak ${st.best}, ${st.perfect} perfects, ${st.supers} supers` : `Longest rally ${st.best} shots`}</p>${app.award ? `<p class="award"><img class="flag" src="${flag(app.award.country)}" alt=""><span>${app.award.pts ? `<b>+${app.award.pts}</b> for ${the(app.award.country)}! Now number ${app.award.place} this week` : app.award.bot && !win ? `Win to score for ${the(app.award.country)}` : `${land(app.award.country)} thanks you! Daily points all used`}</span></p>` : ''}<div class="acts"><button class="btn go" id="again" ${app.rivalGone ? 'disabled' : ''}>${app.input === 'camera' ? 'Hand up: again!' : 'Play again!'}</button><button class="btn sun" id="home">Back to town</button></div>${bot ? '' : '<button class="link" id="rep">Report or block this player</button>'}`); d.classList.add('res'); if (app.input === 'camera') handsFree($('#again', d), tracker, 1.2);
  $('#again', d).onclick = (e) => { if (bot) { app.choice = app.last; robot(); } else { net.send({ t: 'again' }); e.target.disabled = true; e.target.textContent = 'Waiting for them…'; } }; $('#home', d).onclick = () => { app.game.link.send({ t: 'leave' }); back(); }; if (!bot) $('#rep', d).onclick = () => report();
}

// ---------- main loop ----------
let last = performance.now(), selfT = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; app.fps = (app.fps || 60) * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05;
  if (app.town) app.town.update(dt); else if (app.game) app.game.update(dt); else {
    const beat = audio.playing ? Math.max(0, (audio.c.currentTime - audio.playing.t0) * audio.playing.T.bpm / 60) : now / 560, ks = Object.keys(MOVES);
    cast.forEach((c, i) => { const live = c.me && tracker.state === 'on' && tracker.ok, b = Math.floor(beat / 2) + i * 3; c.av.setPose(live ? tracker.pose : b % 3 && $('.home')?.dataset.v === 'start' ? movePose(ks[(b * 7 + i) % ks.length]) : groove(beat)); if (c.me) c.av.yaw = part === 'back' && $('.home')?.dataset.v === 'look' ? 2.5 : drag.y; c.av.update(dt, beat); });
    world.update(dt, beat, audio.playing ? audio.kickNow() : Math.exp(-(beat % 1) * 5), audio.on ? audio.levels() : null);
  }
  if ((selfT += dt) > 0.08 && app.mode === 'game' && app.input === 'camera') { selfT = 0; tracker.draw($('#selfie'), false); }
}
const drag = { y: 0 }; let dx = null, tap = 0; $('#c').addEventListener('pointerdown', (e) => { dx = tap = e.clientX; }); addEventListener('pointermove', (e) => { if (dx !== null && app.mode === 'home') { drag.y += (e.clientX - dx) * 0.011; dx = e.clientX; } }); addEventListener('pointerup', (e) => { if (dx !== null && app.mode === 'home' && Math.abs(e.clientX - tap) < 8) app.dress?.(); dx = null; }); // tapping your character opens the wardrobe
document.addEventListener('visibilitychange', () => { if (document.hidden && app.mode !== 'game') { tracker.stop(); audio.stop(); } else if (app.mode !== 'game') lounge(); });
// Phones sometimes take the graphics away from a page in the background. If they don't come back, start again.
$('#c').addEventListener('webglcontextlost', () => { const check = () => { if (document.hidden) return setTimeout(check, 1000); setTimeout(() => { if (world.r?.getContext().isContextLost()) location.reload(); }, 2500); }; check(); });
home(); requestAnimationFrame(frame);
