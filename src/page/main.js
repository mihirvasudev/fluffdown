// YOUR TURN: the loop. Rules: shared/page.js. Eyes: view.js. Drawing: look.js. Fingers and camera: hands.js. Sound: sound.js. What they say to each other: design/PAGE-CONTRACT.md.
import { start, step, input, TUNE } from '../../shared/page.js';
import { newView, see } from './view.js';
import { createLook } from './look.js';
import { createHands, HAND } from './hands.js';
import { createSound } from './sound.js';
import { WAYS, SPOKEN } from './words.js';
import { stayAwake } from '../phone.js';
import { REST } from '../camrest.js';
import { safe } from '../oops.js';
const $ = (s) => document.querySelector(s), canvas = $('#c'), front = $('#front'), q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion:reduce)').matches || q.has('calm');
/** No graphics, no notebook: one drawn man who is sorry, and the way back to the game. */
function sorry(e) { console.warn('no graphics', e?.message); document.body.classList.add('pg-sorry'); $('#front').innerHTML = `<h1>YOUR TURN</h1><svg viewBox="0 0 120 150" aria-hidden="true" fill="none" stroke="#2140ad" stroke-width="4" stroke-linecap="round"><circle cx="60" cy="42" r="26"/><path d="M51 40v3M69 40v3M52 56q8-6 16 0M55 15l-4-9M60 14V4M65 15l5-8M60 68c-16 0-20 20-19 38h38c1-18-3-38-19-38M42 78q-20 10-8 24M78 78q20 10 8 24M52 106v30h-9M68 106v30h9"/></svg><a href="/" aria-label="${SPOKEN.back}">&larr; Fluffdown</a>`; }
let look; try { look = createLook(canvas, { calm }); } catch (e) { sorry(e); throw e; }
const hands = createHands({ canvas, hud: $('#hud') }), sound = createSound(), V = newView(); let S = start(1, { calm }), run = false, last = 0, n = 0, way = 'fingers', paused = false, bot = null, hold = false;
$('#go').innerHTML = HAND; const ways = $('#ways'); ways.innerHTML = `<button data-w="fingers" class="on">${matchMedia('(pointer:coarse)').matches ? WAYS.thumb : WAYS.mouse}</button><button data-w="camera">${WAYS.camera}</button>`;
const mark = (w) => { way = w; for (const x of ways.children) { x.classList.toggle('on', x.dataset.w === w); x.setAttribute('aria-pressed', x.dataset.w === w); } }; mark('fingers'); try { if (JSON.parse(localStorage.fd_cam || '""') === 'on') mark('camera'); } catch { /* no memory here */ } // chosen in the game already? Then the same here, and Play is all there is to press
/** Whoever takes the thumb instead has the camera off at once. And if it was still being asked for, he does not wait any longer: it begins. */
ways.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; mark(b.dataset.w); if (way === 'camera') return; const was = skip; if (hands.way !== 'fingers') hands.use('fingers'); was?.(); };
const mute = document.createElement('button'); mute.className = 'pg-mute'; mute.textContent = '♪'; mute.setAttribute('aria-label', SPOKEN.mute); mute.setAttribute('aria-pressed', 'false'); mute.onclick = () => { const m = mute.getAttribute('aria-pressed') !== 'true'; mute.setAttribute('aria-pressed', m); sound.mute(m); }; $('#hud').append(mute); const home = document.createElement('a'); home.className = 'pg-home'; home.href = '/'; home.setAttribute('aria-label', SPOKEN.back); home.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#17161c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20 20 7l14 13M10 17v16h20V17M17 33v-9h6v9"/></svg>'; $('#hud').append(home);
const IDLE = input(); let skip = null, away = false, restT = 0;
/** With the camera the game waits until it can see: at most 25 s, or until somebody presses again or takes the thumb. With fingers it starts at once. */
async function begin() {
  if (run) return; if (skip) return skip(); clearTimeout(restT); sound.start(); const want = way;
  if (want === 'camera') { if (hands.way !== 'camera' || !hands.tracker?.wanted) { let bored = false; $('#go').classList.add('wait'); await Promise.race([hands.use('camera'), new Promise((r) => { const no = () => { bored = true; r(); }, t = setTimeout(no, 25000); skip = () => { clearTimeout(t); no(); }; })]); skip = null; $('#go').classList.remove('wait'); if (bored) hands.use('fingers'); } } else if (hands.way !== want) hands.use(want);
  const no = way === 'camera' && hands.way !== 'camera'; if (hands.way !== way) mark(hands.way);
  S = start(+q.get('seed') || (Date.now() % 1e6) + n, { calm, again: n }); n++; Object.assign(V, newView()); look.reset?.(S); hands.start(); if (no) hands.nocam(); stayAwake(true); front.classList.add('off'); run = true; document.activeElement?.blur?.();
}
/** The camera may see one raised hand more ("again"), and is off 20 seconds after the end at the latest, as public/privacy.html promises. */
function finish() { run = false; hands.stop(); stayAwake(false); front.classList.remove('off'); $('#go').setAttribute('aria-label', SPOKEN.again); clearTimeout(restT); if (hands.way === 'camera') restT = setTimeout(() => { if (!run) hands.rest(); }, REST - 2000); }
$('#go').onclick = begin; addEventListener('keydown', (e) => { if (!run && !e.repeat && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') && !e.target.closest?.('button')) { e.preventDefault(); begin(); } });
/** One picture of the game: dt may be long after a hiccup, the rules get it in small bites. */
function advance(dt) {
  const inp = bot && run ? bot(S, dt) : hands.read(dt); if (bot) $('.pg-hand')?.classList.toggle('on', run && !!inp.hand); // in films one sees the button being pressed
  if (run) for (let left = Math.min(dt, 0.25); left > 1e-6; left -= 0.05) { step(S, inp, Math.min(left, 0.05)); for (const e of S.ev) { safe(() => look.event(e, S)); safe(() => sound.event(e, S)); if (e.k === 'end') setTimeout(finish, 0); } } else if (S.phase === 'done') step(S, IDLE, Math.min(dt, 0.05)); // the last picture settles behind the button
  if (away !== (S.phase === 'old' || (S.phase === 'land' && S.pt > 1))) { away = !away; $('.pg-hand')?.classList.toggle('away', away); } /* he has landed: nothing to press any more */ hands.sync(S.me.yaw, S.me.pitch); hands.hint(run ? S.hint : ''); hands.progress(run && S.phase === 'empty' ? S.empty.hold / TUNE.stay : null); safe(() => sound.tick(S, dt)); see(V, S, innerWidth / innerHeight, dt);
}
function frame(t) { requestAnimationFrame(frame); const dt = Math.min((t - last) / 1000, 0.25); last = t; if (paused || hold || dt <= 0) return; safe(() => advance(dt)); safe(() => look.draw(S, V, dt)); } // one broken part never stops the pictures
addEventListener('resize', () => look.resize()); document.addEventListener('visibilitychange', () => { paused = document.hidden; sound.pause(paused); last = performance.now(); /* a page nobody looks at sees nobody either */ if (paused) hands.rest(); else if (run) hands.wake(); }); look.resize(); requestAnimationFrame((t) => { last = t; frame(t); });
if (import.meta.env.DEV || q.has('test')) window.__page = { get S() { return S; }, V, look, hands, begin, set bot(b) { bot = b; }, set hold(h) { hold = h; }, /** for films: so many seconds at once, then one picture */ go(sec, fps = 60, to = null) { hold = true; for (let i = 0; i < sec * fps && !to?.(S); i++) { advance(1 / fps); look.tick?.(S, V, 1 / fps); } look.draw(S, V, 0.0001); return S.t; } };
// Phones sometimes take the graphics away from a page in the background. If they don't come back, start again.
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const check = () => { if (document.hidden) return setTimeout(check, 1000); setTimeout(() => { if (look.lost()) location.reload(); }, 2500); }; check(); });
