// The player always knows what the camera sees. Reads tracker.health (src/tracking.js) and shows one small card: a picture, at most four words, and one button if a button can help.
// Trouble that stays shrinks to a little camera button after a while, so nobody who likes keys better is nagged; it never disappears without a trace.
const I = '#26202f', cam = (x = '') => `<path d="M6 16h30a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z" fill="#ff8f7f" stroke="${I}" stroke-width="4" stroke-linejoin="round"/><path d="m42 27 14-8v24l-14-8z" fill="#ffd21f" stroke="${I}" stroke-width="4" stroke-linejoin="round"/>${x}`, svg = (x) => `<svg viewBox="0 0 64 56" aria-hidden="true">${x}</svg>`;
const eyes = (o) => (o ? `<circle cx="17" cy="30" r="4" fill="${I}"/><circle cx="30" cy="30" r="4" fill="${I}"/><path d="M18 38q5.500 5 11 0" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/>` : `<path d="M13 30q4 4 8 0m5 0q4 4 8 0" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/>`), slash = `<path d="M8 52 54 8" stroke="${I}" stroke-width="11" stroke-linecap="round"/><path d="M8 52 54 8" stroke="#ff4438" stroke-width="5" stroke-linecap="round"/>`;
const PIC = {
  sleep: svg(cam(eyes(0) + `<g class="cc-z" fill="none" stroke="${I}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M42 3h8l-8 9h8"/></g>`)), happy: svg(cam(eyes(1))), off: svg(cam() + slash), busy: svg(cam(eyes(0)) + `<g><circle cx="50" cy="13" r="10" fill="#fff" stroke="${I}" stroke-width="3.500"/><path d="M50 7v6l4 3" fill="none" stroke="${I}" stroke-width="3.500" stroke-linecap="round"/></g>`),
  none: svg(cam() + `<path d="M17 24q0-6 6-6t6 6q0 4-6 6v3m0 6v1" transform="translate(-1 3)" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`), dark: svg(`<path d="M32 5v6M12 13l4 4M52 13l-4 4M5 30h6M53 30h6" class="cc-pt" stroke="${I}" stroke-width="4" stroke-linecap="round"/><path d="M20 30a12 12 0 1 1 24 0c0 6-5 8-5 13H25c0-5-5-7-5-13z" fill="#ffd21f" stroke="${I}" stroke-width="4"/><path d="M26 50h12" stroke="${I}" stroke-width="5" stroke-linecap="round"/>`),
  where: svg(`<rect x="4" y="5" width="56" height="46" rx="9" fill="#3a3147" stroke="${I}" stroke-width="4"/><g class="cc-look" fill="none" stroke="#fff3dc" stroke-width="3.500" stroke-dasharray="6 5" stroke-linecap="round"><circle cx="32" cy="22" r="8"/><path d="M16 47c0-11 7-15 16-15s16 4 16 15"/></g>`), slow: svg(cam(eyes(0)) + `<path d="M46 50a9 9 0 1 1 13-8" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`),
  up: svg(`<rect x="3" y="4" width="58" height="17" rx="8" fill="#fff" stroke="${I}" stroke-width="4"/><circle cx="14" cy="12.500" r="3.500" fill="#ff6f59"/><path d="M24 12.500h28" stroke="#cfc4d8" stroke-width="4" stroke-linecap="round"/><path class="cc-pt" d="M14 54V31m-8 8 8-9 8 9" fill="none" stroke="${I}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
};
/** state: [picture, words, button, how long it has to last before we say it (ms), how long it stays (ms; 0 = as long as it is so), looks bad?]. */
const SAY = {
  asking: ['up', 'Tap “Allow” up there', '', 900, 0], waking: ['sleep', 'Camera waking up', '', 200, 0], nobody: ['where', 'Where are you?', '', 2000, 6000], dark: ['dark', 'Too dark', '', 900, 7000], edge: ['where', 'Half of you is hiding', '', 0, 4000], stuck: ['busy', 'Camera got stuck', '', 0, 0, 1], slow: ['slow', 'Camera is slow today', '', 0, 6000],
  refused: ['off', 'Camera is off', 'Turn on', 0, 12000, 1], blocked: ['up', 'Allow it up there', 'Try again', 0, 14000, 1], busy: ['busy', 'Camera is busy', 'Try again', 0, 15000, 1], missing: ['none', 'No camera found', 'Try again', 0, 9000, 1], insecure: ['none', 'Camera needs https', '', 0, 9000, 1], models: ['sleep', 'Tracking didn’t load', 'Try again', 0, 12000, 1],
};
/** What to show: pure, so that it can be tested. h: health, t: now, m: { hello: until when "I see you!" stands, gone: this one has been tapped away }. Returns '' or the name of a card. */
export function cardOf(h, t, m = {}) {
  if (h.state === 'seeing') { if (h.dim && t - h.dim > 1200 && t - h.dim < 7000 && m.gone !== 'dark') return 'dark'; if (t < (m.hello || 0)) return 'hello'; if (h.edge && !m.edged && t - h.edge > 2500 && m.gone !== 'edge') return 'edge'; return ''; } const k = h.state === 'refused' && h.blocked ? 'blocked' : h.state, s = SAY[k]; if (!s) return ''; const age = t - Math.max(h.since, m.from || 0); return age < s[3] ? '' : m.gone === k || (s[4] && age > s[3] + s[4]) ? (s[5] ? 'chip' : '') : k;
}
export class CamCard {
  constructor(app, ask) { this.app = app; this.ask = ask; this.m = { hello: 0, from: 0, gone: '' }; this.now_ = ''; this.last = 'off'; }
  /** A new match: say everything again. */
  fresh() { this.m = { hello: 0, from: performance.now(), gone: '' }; this.greet = true; }
  update() {
    const { app, m } = this, T = app.tracker, h = T.health, t = performance.now(), on = app.mode === 'game' || app.mode === 'guide' || app.seeking, now = on !== this.on; this.on = on; if (now && on) this.fresh(); if (!on) { document.body.classList.remove('camseen'); return this.show(''); }
    if (h.state !== this.last) { if (h.state !== 'seeing' && h.state !== 'nobody' && h.state !== 'dark') this.greet = true; if (m.gone && h.state !== m.gone && h.state !== 'asking' && h.state !== 'off') m.gone = ''; this.last = h.state; document.body.classList.toggle('camseen', h.state === 'seeing'); }
    if (this.greet && h.state === 'seeing' && t - h.since > 160 && !T.making) { this.greet = false; if (t > (m.hello || 0) + 5000) { m.hello = t + 1700; if (app.mode === 'game') app.audio.fx('pop'); } } if (app.game?.over || document.querySelector('.modal.res')) return this.show('');
    const k = cardOf(h, t, m); if (k === 'edge') { m.edgeAt ||= t; if (t - m.edgeAt > 4000) m.edged = true; } /* one friendly hint for each match, and the game goes on */ this.show((k === 'nobody' || k === 'dark') && document.querySelector('.ar-cam.on.no') ? '' : k); // zombies and blaster already say it next to their own little picture
  }
  preview() { const s = document.querySelector('#selfie.on'), c = s && getComputedStyle(s); return !!c && c.display !== 'none' && c.visibility !== 'hidden'; }
  /** Beside the preview if there is one, otherwise in its place. */
  show(k) {
    const aside = !!k && k !== 'chip' && this.preview(); if (this.now_ === k && this.aside === aside) return; if (this.now_ === k) { this.aside = aside; return this.el?.classList.toggle('aside', aside); } this.now_ = k; this.aside = aside; this.el?.remove(); this.el = null; if (!k) return;
    const e = (this.el = document.createElement(k === 'chip' ? 'button' : 'div')); if (k === 'chip') { e.className = 'camchip'; e.setAttribute('aria-label', 'Turn the camera on'); e.innerHTML = PIC.off; e.onclick = () => this.press(); } else {
      const [p, words, btn] = k === 'hello' ? ['happy', 'I see you!', ''] : SAY[k]; e.className = `camcard${k === 'hello' ? ' yes' : SAY[k][5] ? ' bad' : ''}${aside ? ' aside' : ''}`; e.setAttribute('role', 'status'); e.dataset.k = k; e.innerHTML = `${PIC[p]}<b>${words}</b>`;
      const safe = k === 'insecure' && location.hostname.includes('.') && !/^[\d.]+$/.test(location.hostname), label = safe ? 'Open safe page' : btn; if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => (safe ? (location.protocol = 'https:') : this.press()); e.append(b); }
    e.onclick = (x) => { if (x.target.tagName !== 'BUTTON' && k !== 'hello') { this.m.gone = k; this.show(''); } }; } e.addEventListener('pointerdown', (x) => x.stopPropagation()); document.body.append(e);
  }
  press() { this.m.gone = ''; this.m.from = performance.now(); this.greet = true; this.show(''); this.el?.blur?.(); this.ask(); }
}
