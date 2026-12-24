// Camera or fingers: which of the two plays, how that is asked (once), changed (one tap, anywhere) and what is said when the camera has trouble.
// Nothing here ever lies over the game. There is one small place for the camera, the slot (its size and spot for every screen: camcard.css). It holds the little picture of you or, when there is none, one small sign
// with two or three words. Tapping the sign opens the card with the whole story and its buttons. Games keep their big words away from the slot while body.camslot is set. Reads tracker.health (src/tracking.js).
const isPhone = !!globalThis.matchMedia?.('(pointer:coarse)').matches, I = '#26202f', cam = (x = '') => `<path d="M6 16h30a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z" fill="#ff8f7f" stroke="${I}" stroke-width="4" stroke-linejoin="round"/><path d="m42 27 14-8v24l-14-8z" fill="#ffd21f" stroke="${I}" stroke-width="4" stroke-linejoin="round"/>${x}`, svg = (x) => `<svg viewBox="0 0 64 56" aria-hidden="true">${x}</svg>`;
const eyes = (o) => (o ? `<circle cx="17" cy="30" r="4" fill="${I}"/><circle cx="30" cy="30" r="4" fill="${I}"/><path d="M18 38q5.500 5 11 0" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/>` : `<path d="M13 30q4 4 8 0m5 0q4 4 8 0" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/>`), slash = `<path d="M8 52 54 8" stroke="${I}" stroke-width="11" stroke-linecap="round"/><path d="M8 52 54 8" stroke="#ff4438" stroke-width="5" stroke-linecap="round"/>`;
const finger = `<path d="M25 52c-6-4-9-10-12-15-2-4 3-7 6-4l5 5V13a5 5 0 0 1 10 0v13l11 3c4 1 6 4 5 8l-3 15z" fill="#fff6e4" stroke="${I}" stroke-width="4" stroke-linejoin="round"/><path class="cc-tap" d="M15 13a14 14 0 0 1 28 0" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 7"/>`;
const keys = [[24, 5], [4, 29], [24, 29], [44, 29]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><rect width="17" height="20" rx="4" fill="${i ? '#fff6e4' : '#ffd21f'}" stroke="${I}" stroke-width="4"/><path d="M8.500 6v8m-3-5 3-3 3 3" transform="rotate(${[0, -90, 180, 90][i]} 8.500 10)" fill="none" stroke="${I}" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('');
const PIC = {
  sleep: svg(cam(eyes(0) + `<g class="cc-z" fill="none" stroke="${I}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M42 3h8l-8 9h8"/></g>`)), happy: svg(cam(eyes(1))), off: svg(cam() + slash), busy: svg(cam(eyes(0)) + `<g><circle cx="50" cy="13" r="10" fill="#fff" stroke="${I}" stroke-width="3.500"/><path d="M50 7v6l4 3" fill="none" stroke="${I}" stroke-width="3.500" stroke-linecap="round"/></g>`),
  none: svg(cam() + `<path d="M17 24q0-6 6-6t6 6q0 4-6 6v3m0 6v1" transform="translate(-1 3)" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`), dark: svg(`<path d="M32 5v6M12 13l4 4M52 13l-4 4M5 30h6M53 30h6" class="cc-pt" stroke="${I}" stroke-width="4" stroke-linecap="round"/><path d="M20 30a12 12 0 1 1 24 0c0 6-5 8-5 13H25c0-5-5-7-5-13z" fill="#ffd21f" stroke="${I}" stroke-width="4"/><path d="M26 50h12" stroke="${I}" stroke-width="5" stroke-linecap="round"/>`),
  where: svg(`<rect x="4" y="5" width="56" height="46" rx="9" fill="#3a3147" stroke="${I}" stroke-width="4"/><g class="cc-look" fill="none" stroke="#fff3dc" stroke-width="3.500" stroke-dasharray="6 5" stroke-linecap="round"><circle cx="32" cy="22" r="8"/><path d="M16 47c0-11 7-15 16-15s16 4 16 15"/></g>`), slow: svg(cam(eyes(0)) + `<path d="M46 50a9 9 0 1 1 13-8" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`),
  up: svg(`<rect x="3" y="4" width="58" height="17" rx="8" fill="#fff" stroke="${I}" stroke-width="4"/><circle cx="14" cy="12.500" r="3.500" fill="#ff6f59"/><path d="M24 12.500h28" stroke="#cfc4d8" stroke-width="4" stroke-linecap="round"/><path class="cc-pt" d="M14 54V31m-8 8 8-9 8 9" fill="none" stroke="${I}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
};
/** The two ways to play. The same words and pictures in the question, on the button and in the settings. */
export const WAYS = { on: { name: 'Camera', sub: 'Move your body', use: 'Use camera', pic: PIC.happy }, off: isPhone ? { name: 'Touch', sub: 'Tap and swipe', use: 'Use touch', pic: svg(finger) } : { name: 'Keys', sub: 'Use the keyboard', use: 'Use keys', pic: svg(keys) } };
/** state: [picture, words on the small sign, the whole story, button, how long it has to last before we say it (ms), how long it stays (ms; 0 = as long as it is so), looks bad?]. */
const SAY = {
  asking: ['up', 'Tap “Allow”', isPhone ? 'Tap “Allow” to play with the camera' : 'Tap “Allow” up there', '', 900, 0], waking: ['sleep', 'Waking up', 'Camera waking up', '', 200, 0], nobody: ['where', 'Where are you?', 'I can’t see you', '', 2000, 6000], dark: ['dark', 'Too dark', 'Too dark to see you', '', 900, 7000], edge: ['where', 'Half hidden', 'Half of you is hiding', '', 0, 4000], stuck: ['busy', 'Camera stuck', 'Camera got stuck', 'Try again', 0, 6500, 1], slow: ['slow', 'Camera slow', 'Camera is slow today', '', 0, 6000],
  refused: ['off', 'Camera off', 'Camera is off', 'Turn on', 0, 6500, 1], blocked: ['off', 'Camera off', 'Allow the camera in your browser', 'Try again', 0, 6500, 1], busy: ['busy', 'Camera busy', 'Another app has the camera', 'Try again', 0, 6500, 1], missing: ['none', 'No camera', 'No camera found', 'Try again', 0, 6500, 1], insecure: ['none', 'No camera', 'Camera needs https', '', 0, 6500, 1], models: ['sleep', 'Camera asleep', 'Tracking didn’t load', 'Try again', 0, 6500, 1], unable: ['off', 'No camera', 'No tracking on this device', '', 0, 6500, 1],
};
/** What to show: pure, so that it can be tested. h: health, t: now, m: { hello: until when "I see you!" stands, told: the troubles that have been said already }. '' for nothing, 'chip' for the sign without words, or the name of a message. */
export function cardOf(h, t, m = {}) {
  if (h.state === 'seeing') { if (h.dim && t - h.dim > 1200 && t - h.dim < 7000) return 'dark'; if (t < (m.hello || 0)) return 'hello'; if (h.edge && !m.edged && t - h.edge > 2500) return 'edge'; return ''; }
  const k = keyOf(h), s = SAY[k]; if (!s) return ''; if (m.told?.size && (k === 'asking' || k === 'waking')) return 'chip'; /* it is only trying again */ const age = t - Math.max(h.since, m.from || 0); return age < s[4] ? '' : m.told?.has(k) || (s[5] && age > s[4] + s[5]) ? (s[6] ? 'chip' : '') : k;
}
/** 'refused' has two stories: the browser can still ask, or it will not any more. */
const keyOf = (h) => (h.state === 'refused' && h.blocked ? 'blocked' : h.state);
/** The camera does not play any more: the game that is running goes on with fingers or keys at once, and talks about them. */
export function letGo(g) { if (!g) return; if (g.inp === 'hand') g.use_?.(isPhone ? 'touch' : 'keys'); if (g.way === 'cam') g.way = ''; if (g.bodyAt > 0) g.bodyAt = -9e9; if (g.G) letGo(g.G); }
/** The one question. Resolves with 'on', 'off' or '' (closed without an answer). box: opens a window. */
export function question(box) {
  return new Promise((ok) => {
    const d = box(`<h2>How do you want to play?</h2><div class="two ways">${['on', 'off'].map((w) => `<button class="huge w-${w}" data-w="${w}"><span class="wpic">${WAYS[w].pic}</span><b>${WAYS[w].name}</b><i>${WAYS[w].sub}</i></button>`).join('')}</div><p>The video never leaves this device.</p><button class="btn small" data-back>Back</button>`), end = (w) => { removeEventListener('keydown', esc, true); clearInterval(iv); d.remove(); ok(w); };
    const esc = (e) => { if (e.key === 'Escape') end(''); if (e.key !== 'Tab') return; e.preventDefault(); e.stopPropagation(); const l = [...d.querySelectorAll('button')], i = l.indexOf(document.activeElement); l[i < 0 ? (e.shiftKey ? l.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); } /* Tab goes round inside the window */, iv = setInterval(() => { if (!d.isConnected) end(''); }, 400); // another window or a match took its place
    d.classList.add('way'); const h = d.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); /* the question itself: neither answer is the one we would like, and a screen reader reads it out */ addEventListener('keydown', esc, true); d.onclick = (e) => { const b = e.target.closest('button'); if (b || e.target === d) end(b?.dataset.w || ''); };
  });
}
export class CamCard {
  /** ask: try the camera again. way: play with 'on' or 'off' from now on. */
  constructor(app, ask, way) {
    this.app = app; this.ask = ask; this.way = way; this.m = { hello: 0, from: 0, told: new Set() }; this.now_ = ''; this.last = 'off'; this.S = document.querySelector('#selfie');
    document.addEventListener('click', (e) => { const b = e.target.closest('.camsw'); if (!b) return; b.blur(); this.shut(); this.way(app.cam === 'on' ? 'off' : 'on'); this.update(); });
    addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.camsw,.camsign,.camcard')) e.stopImmediatePropagation(); }, true); // these keys press the button they stand on, and are not a punch
    for (const t of ['pointerdown', 'touchstart']) document.addEventListener(t, (e) => { if (e.target.closest?.('.camsw,.camsign,.camcard')) return void (t === 'pointerdown' && e.stopPropagation()); if (t === 'pointerdown') this.shut(); }, true);
  }
  /** A new match: greet again, look out again. What was wrong with the camera has been said once and stays a small sign. */
  fresh() { Object.assign(this.m, { hello: 0, from: performance.now(), edged: false, edgeAt: 0 }); this.greet = true; }
  update() {
    const { app, m } = this, T = app.tracker, h = T.health, t = performance.now(), play = app.mode === 'game' || app.mode === 'guide', on = play || app.seeking, now = on !== this.on; this.on = on; if (now && on) this.fresh(); this.sync(play);
    if (h.state !== this.last) { if (!['seeing', 'nobody', 'dark'].includes(h.state)) this.greet = true; if (h.state === 'seeing') { m.told.clear(); this.said = ''; this.shut(); } this.last = h.state; document.body.classList.toggle('camseen', h.state === 'seeing'); }
    if (T.state !== 'on' && t - h.since > 600 && play) letGo(app.game); if (!on || app.cam !== 'on') { this.pic(false); document.body.classList.remove('camseen'); return this.show(''); } if (h.state === 'seeing') this.seenAt = t;
    if (this.greet && h.state === 'seeing' && t - h.since > 160 && !T.making) { this.greet = false; if (t > (m.hello || 0) + 5000) { m.hello = t + 1700; if (app.mode === 'game') app.audio.fx('pop'); } } const over = app.game?.over || !!document.querySelector('.modal.res'); this.pic(play && !over && T.state === 'on' && !h.dim && t - T.picAt < 1000 && ['seeing', 'nobody', 'slow', 'waking'].includes(h.state)); /* also when nobody is seen: a dotted outline shows where to be, for as long as it takes */ if (over) return this.show('');
    const k = cardOf(h, t, m); if (k === 'edge') { m.edgeAt ||= t; if (t - m.edgeAt > 4000) m.edged = true; } /* one friendly hint for each match, and the game goes on */ if (SAY[k]?.[6]) this.said = k; else if (this.said) { m.told.add((m.bad = this.said)); this.said = ''; } if (h.state === 'unable' && k === 'chip') return this.way('off', h.why || 'setup'); // it does not work here: say it once, and then it is simply a game for fingers or keys. Not remembered: the next visit may have better luck
    this.show((k === 'nobody' || k === 'dark') && document.querySelector('.ar-cam.on.no') ? '' : k); // zombies and blaster already say it next to their own little picture
  }
  /** The little picture of you: as long as the camera gives pictures and the models look at them. An empty dark box helps nobody. */
  pic(on) { this.S.classList.toggle('on', on); this.S.classList.toggle('seen', this.app.tracker.health.state === 'seeing'); const s = on && getComputedStyle(this.S); this.shown = !!s && s.display !== 'none' && s.visibility !== 'hidden'; this.room(); }
  /** Tells the games (dance.css, tennis.css, fight.css, arena.css, guide.css, training.css) that something is in the slot. */
  room() { document.body.classList.toggle('camslot', !!this.shown || !!this.el); }
  /** Every button that changes between camera and fingers shows where it leads. In a lesson it stands beside Skip. */
  sync(play) {
    const w = this.app.cam === 'on' ? 'off' : 'on', less = play && document.body.matches('.guiding,.training'); if (less !== !!this.sw) { this.sw?.remove(); this.sw = null; if (less) { this.sw = Object.assign(document.createElement('button'), { className: 'btn camsw less' }); document.body.append(this.sw); } }
    for (const b of document.querySelectorAll('.camsw')) if (b.dataset.to !== w) { b.dataset.to = w; b.innerHTML = `${WAYS[w].pic}<span>${WAYS[w].use}</span>`; b.setAttribute('aria-label', WAYS[w].use); }
  }
  show(k) {
    const line = document.querySelector('.camsay'); if (line) { const s = k === 'hello' ? 'I see you!' : k && k !== 'chip' ? SAY[k][2] : ''; if (line.textContent !== s) line.textContent = s; } if (this.app.seeking && this.app.mode !== 'game') k = ''; // the search window has a line of its own for it
    this.el?.classList.toggle('cap', !!this.shown); if (this.now_ === k) return; this.now_ = k; this.el?.remove(); this.el = null; if (!k) { this.shut(); return this.room(); }
    const e = (this.el = document.createElement('button')), h = this.app.tracker.health, key = k !== 'chip' ? k : SAY[keyOf(h)]?.[6] ? keyOf(h) : this.m.bad, [p, few, all, , , , bad] = k === 'hello' ? ['happy', 'I see you!', 'I see you!'] : SAY[key]; e.className = `camsign${k === 'hello' ? ' yes' : bad ? ' bad' : ''}${k === 'chip' ? ' chip' : ''}`; e.dataset.k = key; e.setAttribute('role', 'status'); e.setAttribute('aria-label', all);
    e.innerHTML = `${PIC[p]}${k === 'chip' ? '' : `<b>${few}</b>`}${bad && k !== 'chip' ? `<i>${isPhone ? 'Touch works!' : 'Keys work!'}</i>` : ''}`; e.onclick = () => { e.blur(); this.card ? this.shut() : k !== 'hello' && this.open(key); }; e.classList.toggle('cap', !!this.shown); document.body.append(e); this.room();
  }
  /** The whole story, because you asked for it: goes away when you tap anywhere else, and by itself as soon as you are seen. */
  open(k) {
    const [p, , all, btn] = SAY[k], c = (this.card = document.createElement('div')), safe = k === 'insecure' && location.hostname.includes('.') && !/^[\d.]+$/.test(location.hostname), label = safe ? 'Open safe page' : btn; c.className = 'camcard'; c.setAttribute('role', 'dialog'); c.innerHTML = `${PIC[p]}<b>${all}</b><div>${label ? `<button class="btn go" data-t>${label}</button>` : ''}<button class="btn camsw"></button></div>`; if (label) c.querySelector('[data-t]').onclick = () => (safe ? (location.protocol = 'https:') : this.press()); document.body.append(c); this.sync(this.on && !this.app.seeking);
  }
  shut() { this.card?.remove(); this.card = null; }
  /** Somebody wants the camera (again): whatever happens now is news. */
  again() { this.shut(); this.m.from = performance.now(); this.m.told.clear(); this.said = ''; this.greet = true; this.show(''); }
  press() { this.again(); this.ask(); }
}
