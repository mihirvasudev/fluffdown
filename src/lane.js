import { Avatar } from './avatar.js';
import { glyphImg } from './glyph.js';
import { MOVES, movePose } from '../shared/pose.js';
/**
 * What to do, readable in half a second: one big bright card is the move to do now, a small one marked Next is what follows. A ring closes on the big card and lands on the beat.
 * When a move is done its card flies into your score and the next one leaps over to take its place, so it is always clear which is which.
 */
export const HUE = { ArrowLeft: '#ff6fae', ArrowUp: '#b9e33c', ArrowDown: '#a784ff', ArrowRight: '#ff9433' };
/** 'Now!' comes so many beats before the beat: as long as it takes to read it and to tap. */
export const NOW = 0.7;
const PX = 320, art = new Map(), $el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
const sheet = (look) => { const k = JSON.stringify(look); if (!art.has(k)) { if (art.size > 3) art.delete(art.keys().next().value); art.set(k, {}); } return art.get(k); };
/** A die-cut sticker: ink line, white edge, you. */
function cut(pic) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = PX; return c; }, a = mk(), g = a.getContext('2d');
  for (const [r, col] of [[14, '#1a1220'], [9, '#fffdf4']]) { const c = mk(), h = c.getContext('2d'); for (let i = 0; i < 20; i++) h.drawImage(pic, Math.cos(i * 0.3142) * r, Math.sin(i * 0.3142) * r); h.globalCompositeOperation = 'source-in'; h.fillStyle = col; h.fillRect(0, 0, PX, PX); g.drawImage(c, 0, 0); } g.drawImage(pic, 0, 0); return a.toDataURL();
}
export class Lane {
  /** cards: [{ b: beat, m: move, k: arrow key, i }] */
  constructor(app, host, cards, arrow) {
    Object.assign(this, { app, cards, host, arrow, live: new Map(), word: '', wait: 0, first: 14 }); this.art = sheet(app.profile.look); this.todo = [...new Set(cards.map((c) => c.m))].filter((m) => !this.art[m]);
    host.innerHTML = '<div class="rays"></div><div class="ring"></div><div class="run"></div><div class="boom"></div><div class="say now"></div><div class="say then">Next</div>'; const q = (s) => host.querySelector(s); this.$ = { ring: q('.ring'), run: q('.run'), boom: q('.boom'), now: q('.now'), then: q('.then') };
    this.size = () => this.layout(); addEventListener('resize', this.size); this.layout();
  }
  layout() {
    const w = innerWidth, h = innerHeight, cam = this.app.tracker.see === 'body', tall = w <= 980 && h > 560, W = this.W = tall ? Math.min(w * (cam ? 0.56 : 0.47), h * (cam ? 0.31 : 0.235)) : h <= 560 ? Math.min(w * 0.22, h * 0.46) : Math.min(w * 0.21, h * 0.36), base = this.base = tall ? (cam ? 26 : 116) : h <= 560 ? 14 : 34, x = tall ? 16 + W / 2 : Math.max(26, w * 0.035) + W / 2, n = tall ? 0.56 : 0.54;
    this.at = [{ x, s: 1 }, { x: x + W * (0.5 + n / 2) + (tall ? Math.min(30, w * 0.07) : 40), s: n }, { x: x + W * 0.05, y: W * 0.2, s: 0.94, r: 8 }]; const st = this.host.style; st.setProperty('--W', `${W}px`); st.setProperty('--x', `${x}px`); st.setProperty('--y', `${base}px`); st.setProperty('--nx', `${this.at[1].x}px`); st.setProperty('--n', n); for (const e of this.live.values()) this.put(e, e.slot);
  }
  /** One portrait a frame while the match opens, so nobody ever feels it. */
  paint() {
    const m = this.todo.shift(); if (!m) { if (this.av) { this.av.dispose(); this.av = null; } return; } const a = (this.av ||= new Avatar(this.app.profile.look)); a.snap = true; a.groove = 0; a.setFace('happy', 9); a.setPose(movePose(m)); a.root.rotation.y = 0; for (let k = 0; k < 4; k++) { a.time = 1; a.update(0.08, 0); }
    this.art[m] = cut(this.app.world.portrait(a, 'pose', PX)); for (const e of this.live.values()) if (e.c.m === m) e.img.src = this.art[m];
  }
  add(c, slot) {
    const d = $el('mv', '<i></i>'), img = this.art[c.m] ? Object.assign(new Image(), { src: this.art[c.m] }) : glyphImg(c.m, '#f4402c'); img.alt = ''; d.style.setProperty('--c', HUE[c.k]); d.append(img); d.insertAdjacentHTML('beforeend', `<b>${MOVES[c.m][0]}</b><em>${this.arrow(c.k)}</em>${c.b >= 128 ? '<u>×2</u>' : ''}`); this.$.run.append(d);
    const e = { c, d, img, slot }; this.live.set(c.i, e); this.put(e, slot); d.animate([{ scale: 0.3, opacity: 0 }, { scale: 1.08, opacity: 1 }, { scale: 1 }], { duration: 240, easing: 'ease-out' }); return e;
  }
  tf(slot) { const p = this.at[slot]; return `translate(${p.x}px,${-this.base - (p.y || 0)}px) translate(-50%,0) scale(${p.s})${p.r ? ` rotate(${p.r}deg)` : ''}`; }
  put(e, slot) { const was = e.slot, from = this.tf(was); e.slot = slot; e.d.style.transform = this.tf(slot); e.d.classList.toggle('cur', !slot); e.d.classList.toggle('late', slot === 2); if (was === 1 && !slot) { const A = this.at[1], B = this.at[0]; e.d.animate([{ transform: from }, { transform: `translate(${(A.x + B.x) / 2}px,${-this.base - this.W * 0.34}px) translate(-50%,0) scale(.86) rotate(-9deg)`, offset: 0.5, easing: 'ease-in' }, { transform: `${this.tf(0)} scale(1.1,.86)`, offset: 0.82 }, { transform: this.tf(0) }], { duration: 300, easing: 'ease-out' }); } }
  /** Your solo has a card too: it waits as the next one, then it is the big one, and it shows another move on every beat, so there is always something to copy. */
  wild(left, slot) {
    if (left === null) { if (this.free) { this.free.d.remove(); this.free = null; } return; }
    if (!this.free) { const d = $el('mv free', '<i></i><img alt=""><b>Go wild!</b>'); d.style.setProperty('--c', '#ffd21f'); this.$.run.append(d); this.free = { d, img: d.querySelector('img'), slot, c: {} }; d.style.transform = this.tf(slot); } const e = this.free; if (e.slot !== slot) this.put(e, slot);
    const b = Math.floor(left); if (b !== e.b) { e.b = b; const L = this.show ||= [...new Set(this.cards.map((c) => c.m))], m = L[Math.abs(b * 3) % L.length]; e.img.src = this.art[m] || glyphImg(m, '#f4402c').src; }
  }
  /** next: the first card not judged yet. big: the one to do now; it moves up on the beat, and one that is still open waits behind it. solo: beats until your solo, below 0 while it lasts, or null. soon: its button has been tapped already, before the light came on, or the camera has already seen the move. */
  update(beat, on, next, big = next, solo = null, soon = false) {
    if (this.todo.length || this.av) if (++this.wait % 2) this.paint(); const host = this.host, cur = on ? this.cards[big] : null, show = cur && cur.b - beat < (big ? 14 : this.first) ? cur : null, after = show && this.cards[big + 1]?.b - show.b < 9 ? this.cards[big + 1] : null, off = !show && solo === null; if (off !== this.off) { this.off = off; host.classList.toggle('hide', off); } this.wild(solo, show ? 1 : 0); if (!show !== this.bare) { this.bare = !show; host.classList.toggle('bare', !show); }
    for (const [i, e] of this.live) if ((!show && !(on && i < big)) || i < next || i > big + 1) { e.d.remove(); this.live.delete(i); } else if (i < big && e.slot !== 2) this.put(e, 2); if (show) { const e = this.live.get(big); if (!e) this.add(show, 0); else if (e.slot) this.put(e, 0); } if (after && !this.live.has(big + 1)) this.add(after, 1); this.$.then.style.opacity = after || (show && solo !== null) ? 1 : 0; if (!show) return;
    const d = show.b - beat, got = soon || this.held === big, word = got ? 'Got it!' : d < NOW ? 'Now!' : 'Get ready', hot = got || d < NOW, f = ((beat % 1) + 1) % 1, k = Math.max(0, 1 - f * 5); if (word !== this.word) { this.word = word; this.$.now.textContent = word; host.classList.toggle('hot', hot); }
    this.$.ring.style.transform = `translateX(-50%) scale(${(1 + Math.max(0, Math.min(2, d)) * 0.1).toFixed(3)})`; this.$.ring.style.opacity = d < 2 ? 1 : 0; const e = this.live.get(big); if (e) e.img.style.transform = `translateX(-50%) scale(${1 + k * 0.05},${1 - k * 0.05})`; host.style.setProperty('--h', HUE[show.k]);
  }
  /** Tapped early: this card is as good as done, and it says so. */
  hold(i) { this.held = i; const e = this.live.get(i); if (e) { e.d.classList.add('held'); e.d.animate([{ scale: 1.12 }, { scale: 0.92 }, { scale: 0.96 }], { duration: 180, easing: 'ease-out' }); } }
  /** Judged. Good ones shrink first and then fly up into your score, so they never lie over a face; bad ones fall off the drum. quiet: everybody is asleep, so it just floats away. */
  hit(i, q, heat, quiet = false) {
    const e = this.live.get(i) || this.add(this.cards[i], 0), d = e.d, W = this.W; this.live.delete(i); d.style.zIndex = 20; if (!q && quiet) { d.animate([{ opacity: 1 }, { opacity: 0, translate: '0 -40px' }], { duration: 700, fill: 'forwards' }).onfinish = () => d.remove(); return; } const home = this.tf(e.slot === 2 ? 2 : 0), to = document.querySelector('.plate.you b')?.getBoundingClientRect(), tx = to ? to.left + to.width / 2 : 60, ty = to ? innerHeight - to.bottom : innerHeight;
    const a = q ? d.animate([{ transform: home }, { transform: `${home} scale(${1.06 + q * 0.06}) rotate(${q === 3 ? -7 : -3}deg)`, offset: 0.22, easing: 'ease-in' }, { transform: `${home} translate(0,${-W * 0.5}px) scale(.34) rotate(${q === 3 ? 60 : 12}deg)`, offset: 0.52, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${tx}px,${-ty}px) translate(-50%,50%) rotate(${q === 3 ? 380 : 40}deg) scale(.1)` }], { duration: q === 3 ? 600 : 500, fill: 'forwards' })
      : d.animate([{ transform: home }, { transform: `${home} rotate(-12deg)`, offset: 0.2 }, { transform: `${home} translate(-${W * 0.2}px,${innerHeight * 0.5}px) rotate(-70deg)`, easing: 'ease-in' }], { duration: 520, fill: 'forwards' });
    if (!q) d.classList.add('flop'); a.onfinish = () => d.remove(); this.host.dataset.heat = heat >= 20 ? 3 : heat >= 10 ? 2 : heat >= 5 ? 1 : 0;
    if (q) { const n = [0, 5, 8, 14][q], h = HUE[this.cards[i].k], B = this.$.boom; for (let k = 0; k < n; k++) { const s = $el('bit'), an = Math.PI * (k + 0.5) / n + (Math.random() - 0.5) * 0.3, R = this.W * (0.55 + Math.random() * 0.35 + q * 0.06); s.style.background = [h, '#ffd21f', '#fffdf4'][k % 3]; B.append(s); s.animate([{ transform: 'translate(0,0) scale(.3)' }, { transform: `translate(${Math.cos(an) * R}px,${-Math.sin(an) * R}px) rotate(${200 + Math.random() * 300}deg) scale(${0.8 + Math.random() * 0.7})`, offset: 0.55, easing: 'ease-in' }, { transform: `translate(${Math.cos(an) * R * 1.15}px,${-Math.sin(an) * R + this.W * 0.4}px) rotate(700deg) scale(0)` }], { duration: 560 + Math.random() * 200 }).onfinish = () => s.remove(); } }
  }
  dispose() { removeEventListener('resize', this.size); this.av?.dispose(); this.av = null; this.todo = []; this.host.innerHTML = ''; }
}
