import './room.css';
import { EMOTES, nameText } from '../shared/catalog.js';
import { SONGS } from '../shared/songs.js';
import { GAMES, isGame } from '../shared/games.js';
import { picks } from './picks.js';
import { isPhone, buzz, stayAwake } from './phone.js';
/** A room with a friend. The server says what the room looks like and this draws it: who is here, who is ready, and when it starts. */
const $ = (s, r = document) => r.querySelector(s), nap = (ms) => new Promise((r) => setTimeout(r, ms)), TITLE = document.title;
const SVG = { note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="6" cy="18" r="3.500" fill="currentColor"/><circle cx="17" cy="16" r="3.500" fill="currentColor"/></svg>', ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 6L20 5" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
export class Room {
  /** ui: { net, online, home, setCast, cast, withInput, begin, toast, flag, dialog, closeDialog } */
  constructor(app, ui, { code = null, make = false, game = 'dance', call = null } = {}) { Object.assign(this, { app, ui, code, make, game, call, song: app.song, m: null, live: false, el: null, played: new Set() }); this.vis = () => { if (!document.hidden) { document.title = TITLE; ui.net.poke(); } }; document.addEventListener('visibilitychange', this.vis); this.reach(); }
  get link() { return `${location.origin}/?room=${this.code}`; }
  get pal() { return this.m?.all[1 - this.m.me]; }
  get mine() { return this.m?.all[this.m.me]; }
  /** Keep trying until we are in. The code never changes, so everyone finds their way back to the same place. */
  async reach() { if (this.busy || this.gone) return; this.busy = true; this.live = false; this.draw(); for (let n = 0; !this.gone; n++) { if (await this.ui.online(true)) { if (!this.gone) this.ui.net.send(this.code ? { t: 'join', code: this.code, make: this.make, game: this.game, song: this.song } : { t: 'create', game: this.game, song: this.song }); break; } await nap(Math.min(6000, 700 * 1.6 ** n)); } this.busy = false; }
  lost() { this.live = false; this.stopCount(); this.reach(); }
  leave() { if (this.gone) return; this.gone = true; this.stopCount(); clearInterval(this.T); document.removeEventListener('visibilitychange', this.vis); document.title = TITLE; history.replaceState(null, '', location.pathname); this.ui.net.send({ t: 'quit' }); this.app.room = null; this.el?.remove(); }
  /** The server's picture of the room. */
  hear(m) {
    const was = this.m, had = was?.all[1 - was.me], back = !this.live; this.m = m; this.live = true; this.code = m.code; this.make = true; this.game = isGame(m.game) ? m.game : 'dance'; this.song = m.song; if (this.pal) this.ui.bring(this.game).catch(() => {}); this.at = performance.now(); if (new URLSearchParams(location.search).get('room') !== m.code) history.replaceState(null, '', `?room=${m.code}`);
    if (this.call) { this.ui.net.send({ t: 'call', code: this.call, game: this.game }); this.call = null; } if (!this.pal) this.ui.pals().watch();
    const pal = this.pal, { app, ui } = this, nm = pal && nameText(pal.name), playing = app.mode === 'game';
    if (pal?.here && !had?.here && was) { app.audio.fx('super'); app.audio.fx('cheer', 0.5); buzz([80, 60, 160]); if (document.hidden) document.title = '★ Your friend is here!'; if (playing) ui.toast(`${nm} is back in the room.`); else this.arrived = true; }
    else if (had?.here && !pal?.here) { app.audio.fx('back'); if (!pal) ui.toast(`${nameText(had.name)} left the room.`); }
    else if (playing && pal?.s === 2 && had?.s !== 2) ui.toast(`${nm} wants to play again!`); else if (!playing && pal?.s === 2 && had?.s !== 2) app.audio.fx('grade', 2);
    if (this.want === 2 && back && this.mine.s === 0) this.say(2); // we were ready before the line dropped
    m.go ? this.startCount(m.go) : this.stopCount(); if (!playing) this.draw();
  }
  say(s) { this.want = s; this.ui.net.send({ t: 'rdy', s }); }
  /** First dance or tennis ever, and your friend is not already waiting? Then learn it now, unless a match of it has been played in this room (`played`): nobody is taught what they have just done. They see "Learning the moves" and nobody has to choose anything. */
  async ready() { const { app, ui } = this; if (!(await ui.decide()) || this.gone) return; app.choice = this.game; app.song = this.song; if (this.pal?.s !== 2 && !this.taught && !this.played.has(this.game) && (await ui.needs(this.game)) && !this.gone && app.mode === 'room' && this.pal?.s !== 2) { this.taught = true; return this.learn(this.game, 2); } if (this.gone) return; ui.camera(); this.say(2); }
  /** The guide borrows the screen. The room stays open, and `then` is what we tell the others afterwards. */
  async learn(g, then = 0) { if (!(await this.ui.decide()) || this.gone) return; this.say(1); await this.ui.learn(g); if (!this.gone && this.app.mode === 'room') then ? this.ready() : this.say(0); }
  startCount(ms) { this.stopCount(); const end = performance.now() + ms; let last = 9; const f = () => { const n = Math.max(1, Math.ceil((end - performance.now()) / 1000)); if (n !== last) { last = n; this.app.audio.fx('count', n); const h = $('.rcount', this.el || document); if (h) { h.textContent = n; h.classList.remove('bump'); void h.offsetWidth; h.classList.add('bump'); } } }; this.CT = setInterval(f, 60); setTimeout(f); }
  stopCount() { clearInterval(this.CT); this.CT = null; }
  async share() { const text = `${GAMES[this.game].team ? 'Fight zombies with' : `${GAMES[this.game].name}`} me on Fluffdown!`; if (isPhone && navigator.share) { try { await navigator.share({ title: 'Fluffdown', text, url: this.link }); } catch {} return; } this.copy(); }
  async copy() { const b = $('[data-r=copy]', this.el) || $('[data-r=share]', this.el); try { await navigator.clipboard.writeText(this.link); if (b) { b.textContent = 'Copied! Now send it'; setTimeout(() => b.isConnected && this.draw(true), 2200); } } catch { const c = $('.code', this.el); if (c) c.textContent = this.link; } }
  /** Show the room (again): when it opens, and after every match. */
  show() { const { app, ui } = this; stayAwake(true); this.el?.remove(); this.el = null; this.castKey = ''; app.mode = 'room'; app.world.setMode('dance'); app.world.setPalette(SONGS[this.song].id); app.world.hype = 0.35; app.world.lines = 0; this.draw(true); this.cam(); app.world.cut(); ui.warm(); }
  cam() { const W = this.app.world, h = innerHeight; if (this.app.mode !== 'room') return; if (W.tall) W.aim([0, 1.4, 8.6], [0, -0.62, 1.4], 4); else if (h < 560) W.aim([0, 1.5, 6.6], [1.75, 1.05, 1.4], 4); else W.aim([0, 1.7, 7], [1.7, 1.15, 1.4], 4); }
  status(s) { return !s ? '' : !s.here ? 'Coming back…' : s.s === 2 ? `${SVG.ok} Ready!` : s.s === 1 ? 'Learning the moves…' : 'Not ready yet'; }
  draw(force) {
    const { app, ui } = this; if (app.mode !== 'room' || this.gone) return; const m = this.m, pal = this.pal, me = this.mine, nm = pal && nameText(pal.name), e = (t) => `<img class="flag" src="${ui.flag(t.country)}" alt="">`;
    if (!this.el?.isConnected) { $('#ui').insertAdjacentHTML('afterbegin', `<div class="room"><div class="rbar"><button class="btn small" data-r="leave" data-back>Leave</button><span class="rtag"></span></div><div class="rwho"></div><section class="panel rpanel"></section></div>`); this.el = $('#ui .room'); this.el.onclick = (ev) => this.click(ev); this.key = ''; }
    const st = !this.live ? 'off' : m.go ? 'go' : !pal ? 'wait' : !pal.here ? 'away' : me.s === 2 ? 'ready' : 'pick', key = JSON.stringify([st, m?.all, m?.game, m?.song, m?.friend, st === 'wait' && this.ui.pals().here()]); if (key === this.key && !force) return; this.key = key;
    this.el.dataset.s = st; $('.rtag', this.el).textContent = this.code ? `Room ${this.code}` : ''; const wins = m && pal && (me.wins || pal.wins);
    $('.rwho', this.el).innerHTML = [me || { ...app.profile, here: true }, pal].map((p, i) => `<div class="rp ${i ? 'them' : 'you'} ${p?.s === 2 ? 'ok' : ''} ${p && !p.here ? 'away' : ''}">${p ? `<b>${i ? nameText(p.name) : 'You'}</b><span>${e(p)}${wins ? `<em>${p.wins} win${p.wins === 1 ? '' : 's'}</em>` : ''}</span><i>${this.live ? this.status(p) : i ? '' : 'Reconnecting…'}</i>` : '<b>Your friend</b><i>Not here yet</i>'}</div>`).join('');
    const choose = () => `<div class="rset">${picks('g', m.game)}${m.game === 'dance' ? `<button class="song" data-r="song">${SVG.note}<b>${SONGS[m.song].title}</b><span>${SONGS[m.song].sub}</span><u>Change</u></button>` : ''}</div>`, chat = `<div class="rsay">${[0, 4, 2, 6].map((i) => `<button data-e="${i}">${EMOTES[i]}</button>`).join('')}</div><div class="duo2">${m?.friend ? '' : '<button class="link" data-r="add">Add as friend</button>'}<button class="link" data-r="rep">Report or block</button></div>`;
    const invite = (big) => `<div class="acts"><button class="btn ${big ? 'go' : 'sun small'}" data-r="share">${isPhone && navigator.share ? 'Send the link' : 'Copy the link'}</button></div>`;
    $('.rpanel', this.el).innerHTML = {
      off: () => `<h2 role="status">${m ? 'Reconnecting…' : 'Opening your room…'}</h2><div class="dots" aria-hidden="true"><i></i><i></i><i></i></div><p>${m ? 'Your room is still open and your place is saved.' : 'One moment.'}</p>`,
      wait: () => `<h2 role="status">Invite your friend</h2>${this.ui.pals().here()}${invite(true)}<p>Or they tap <b>Friends</b> and type this code:</p><div class="code">${this.code}</div><p class="soft">They’ll pop up here the moment they join. Go and message them: this room stays open.</p>`,
      away: () => `<h2 role="status">${nm} will be right back</h2><div class="dots" aria-hidden="true"><i></i><i></i><i></i></div><p>They switched apps or lost signal. Their place is saved, and the same link brings them back.</p>${invite(false)}`,
      pick: () => `<h2 role="status">${pal.s === 2 ? `${nm} is ready!` : this.arrived ? 'Your friend is here!' : 'Pick a game'}</h2>${choose()}<button class="btn go rgo" data-r="ready">I’m ready!</button><div class="duo2"><button class="link" data-r="how">How to play</button></div>${chat}`,
      ready: () => `<h2 role="status">You’re ready!</h2><div class="dots" aria-hidden="true"><i></i><i></i><i></i></div><p>${pal.s === 1 ? `${nm} is learning the moves.` : `Waiting for ${nm} to tap “I’m ready”.`} It starts by itself.</p><button class="btn small" data-r="wait">Wait, not yet</button>${chat}`,
      go: () => `<h2 role="status">${GAMES[m.game].name} in…</h2><div class="rcount" aria-live="assertive">${Math.max(1, Math.ceil((m.go - (performance.now() - this.at)) / 1000))}</div><button class="btn small" data-r="wait">Wait, not yet</button>` }[st]();
    this.people();
  }
  /** Both characters stand on the stage. The friend's side is empty until they are really here. */
  people() {
    const { app, ui } = this, pal = this.pal?.here ? this.pal : null, key = JSON.stringify([app.profile.look, pal?.look]); if (key !== this.castKey) { this.castKey = key; const t = app.world.tall, x = t ? 0.82 : 1.05; ui.setCast([{ look: app.profile.look, at: [-x, 0, 1.4], s: t ? 0.68 : 0.9 }, ...(pal ? [{ look: pal.look, at: [x, 0, 1.4], s: t ? 0.68 : 0.9 }] : [])]); }
    if (pal && this.arrived && !this.hi) { this.hi = true; const a = ui.cast()[1].av; a.hop(4.4); a.setFace('happy', 3); ui.cast()[0].av.setFace('happy', 3); app.world.burst(a.headWorld(), 2); app.world.rain(160); app.world.flash(); } if (!pal) this.hi = this.arrived = false;
  }
  emote(i, mine) { const c = this.ui.cast()[mine ? 0 : 1]; if (c && this.app.mode === 'room') this.app.bubble(c.av, i); }
  click(ev) {
    const b = ev.target.closest('button'); if (!b) return; const { r, g, s, e } = b.dataset, net = this.ui.net;
    if (r === 'leave') { this.leave(); this.ui.home(); } if (r === 'share') this.share(); if (r === 'ready') this.ready(); if (r === 'how') GAMES[this.game].guide ? this.learn(this.game) : this.ui.howTo(this.game); if (r === 'wait') this.say(0); if (r === 'rep') this.ui.report(); if (r === 'add') { net.send({ t: 'befriend' }); b.remove(); } if (r === 'song') this.ui.songs(this.song, (i) => net.send({ t: 'set', song: i })); if (b.dataset.call) { net.send({ t: 'call', code: b.dataset.call, game: this.game }); b.disabled = true; b.textContent = 'Asked'; } if (g) net.send({ t: 'set', game: g }); if (s !== undefined) net.send({ t: 'set', song: +s }); if (e !== undefined && performance.now() - (this.lastE || -9e3) > 2000) { this.lastE = performance.now(); net.send({ t: 'emote', i: +e }); this.emote(+e, true); }
  }
}
