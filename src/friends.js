import './friends.css';
import { nameText } from '../shared/catalog.js';
import { GAMES, isGame } from '../shared/games.js';
import { act } from './picks.js';
import { isPhone, buzz } from './phone.js';
/** Friends: a list of people you both agreed to keep. One box takes either kind of code, one tap invites someone wherever they are. */
const $ = (s, r = document) => r.querySelector(s), WAS = { here: 'Online now', playing: 'In a match', '': 'Not here right now' };
export class Friends {
  constructor(app, ui) { Object.assign(this, { app, ui, list: [], asks: [], code: '', late: null }); }
  watch() { if (this.on) return; this.on = true; this.ui.net.send({ t: 'friends' }); }
  /** The code of a friend who stands beside us on an island. We know their name and face from there; the list knows the code that belongs to them. Nothing if it does not say so soon. */
  async codeOf(p) { const who = (f) => JSON.stringify([f.name, f.country, f.look]), find = () => this.list.find((f) => who(f) === who(p))?.code; if (!find()) this.watch(); for (let n = 0; n < 15 && !find(); n++) await new Promise((r) => setTimeout(r, 100)); return find(); }
  async open() {
    if (!(await this.ui.online())) return; this.on = false;
    const m = this.ui.dialog(`<h2>Friends</h2><button class="btn go rgo" id="mk">Play with a friend</button><p class="under">Makes a room and a link to send them.</p><form id="jf"><label for="cd">Got a code? Room codes and friend codes both work here.</label><div class="row"><input id="cd" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" maxlength="40" placeholder="MANGO-TEAPOT-4207"><button class="btn small sun" style="flex:none">Go</button></div></form><div class="pals"></div><div class="mine"></div><button class="link" id="n" data-back>Back</button>`); m.classList.add('fr'); this.m = m;
    $('#mk', m).onclick = () => this.ui.enterRoom({ game: this.app.choice }); $('#n', m).onclick = this.ui.closeDialog; $('#jf', m).onsubmit = (e) => { e.preventDefault(); const code = $('#cd', m).value.trim(); if (!code) return; if (/\d{4}\W*$/.test(code)) { this.ui.net.send({ t: 'befriend', code, any: true }); $('#cd', m).value = ''; } else this.ui.enterRoom({ code }); };
    m.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const { yes, no, call, cut, sure, share, visit } = b.dataset, net = this.ui.net; if (visit) return this.ui.visit(visit); if (yes) net.send({ t: 'accept', code: yes, yes: true }); if (no) net.send({ t: 'accept', code: no, yes: false }); if (call) this.ui.enterRoom({ game: this.app.choice, call }); if (cut) { b.outerHTML = `<button class="cut" data-sure="${cut}">Remove?</button>`; } if (sure) net.send({ t: 'unfriend', code: sure }); if (share !== undefined) this.share(b); });
    this.draw(); this.watch();
  }
  async share(b) { const text = `Add me on Fluffdown! My friend code is ${this.code}`; if (isPhone && navigator.share) { try { await navigator.share({ text, url: location.origin }); } catch {} return; } try { await navigator.clipboard.writeText(this.code); b.textContent = 'Copied!'; } catch {} }
  row(f, tail) { const { ui } = this; return `<li class="${f.on ? 'on' : ''}"><img class="face" src="${ui.face(f.look)}" alt=""><span><b>${nameText(f.name)}</b><img class="flag" src="${ui.flag(f.country)}" alt="${ui.land(f.country)}"> ${WAS[f.on]}</span>${tail}</li>`; }
  draw() {
    const m = this.m; if (!m?.isConnected) return; const asks = this.asks.map((f) => this.row(f, `<span class="yn"><button class="btn small go" data-yes="${f.code}">Accept</button><button class="cut" data-no="${f.code}">No</button></span>`)).join(''), all = this.list.map((f) => this.row(f, `<span class="yn">${f.on ? `<button class="btn small go" data-call="${f.code}">Invite</button>` : ''}${this.ui.visitButton(f)}<button class="cut" data-cut="${f.code}" aria-label="Remove ${nameText(f.name)}">✕</button></span>`)).join('');
    $('.pals', m).innerHTML = `${asks ? `<h3>Wants to be friends</h3><ul>${asks}</ul>` : ''}${all ? `<h3>Your friends</h3><ul>${all}</ul>` : '<p class="none">No friends here yet. Swap friend codes, or tap “Add friend” on anyone you meet or play.</p>'}`; $('.mine', m).innerHTML = this.code ? `<span>Your friend code</span><b>${this.code}</b><button class="btn small" data-share>${isPhone && navigator.share ? 'Share' : 'Copy'}</button>` : '';
  }
  /** Friends who are around, as buttons, for an empty room. */
  here() { const l = this.list.filter((f) => f.on).slice(0, 4); return l.length ? `<ul class="hereabouts">${l.map((f) => this.row(f, `<button class="btn small sun" data-call="${f.code}">Invite</button>`)).join('')}</ul>` : ''; }
  badge() { const b = $('#tf'); if (b) b.dataset.n = this.asks.length || ''; }
  card(html, yes, no) {
    $('.ping')?.remove(); const d = document.createElement('div'); d.className = 'invite panel ping'; d.setAttribute('role', 'alert'); d.innerHTML = `${html}<i></i>`; $('#ui').append(d); this.app.audio.fx('super'); buzz([60, 50, 120]); const t = setTimeout(() => d.remove(), 15000); d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; clearTimeout(t); d.remove(); b.dataset.y ? yes() : no(); };
  }
  invited(m) { const g = isGame(m.game) ? m.game : 'dance'; this.card(`${act(g)}<b>${GAMES[g].ask}</b><span>Your friend ${nameText(m.from.name)} is waiting for you!</span><div class="duo"><button class="btn go" data-y="1">Let’s go!</button><button class="btn">Not now</button></div>`, () => { this.late = null; this.ui.enterRoom({ code: m.room }); }, () => { this.late = null; this.ui.net.send({ t: 'nope', code: m.from.code }); }); }
  /** An invitation that came mid-match is shown when the match is over. */
  waiting() { this.badge(); const l = this.late; this.late = null; if (l && performance.now() - l.at < 240000) setTimeout(() => !this.app.game && this.invited(l), 600); }
  msg(m) {
    const { toast, withDone } = this.ui, name = m.from ? nameText(m.from.name) : Array.isArray(m.name) ? nameText(m.name) : '';
    if (m.t === 'offline') { this.on = false; return false; }
    if (m.t === 'friends') { this.list = m.list; this.asks = m.asks; this.code = m.code; this.badge(); this.draw(); const waiting = this.app.room && !this.app.room.pal; if (waiting && this.app.mode === 'room') this.app.room.draw(); if (!this.m?.isConnected && !waiting && this.on) { this.on = false; this.ui.net.send({ t: 'friends', open: false }); } return true; }
    if (m.t === 'door') { if (!withDone()) this.ui.enterRoom({ code: m.code }); return true; } // it was the code of a room
    if (m.t === 'friended') { toast({ self: 'That’s your own code! Send it to a friend.', nocode: 'Nobody has that code. Check it and try again.', already: 'You’re already friends!', full: 'That didn’t work: one of you can’t add more friends right now.', sent: 'Friend request sent!', now: `You and ${name} are friends now!` }[m.state]); if (m.state === 'now') this.app.audio.fx('super'); return true; }
    if (m.t === 'called') { toast({ sent: 'Invite sent! They’ll pop up here when they join.', playing: 'They’re in a match. They’ll see your invite when it ends.', away: 'They’re not here right now. Send them the link instead.', no: `${name} can’t play right now.`, nocode: 'You can only invite friends.' }[m.state]); return true; }
    if (m.t === 'wants') { if (withDone()) toast(`${name} wants to be friends. Answer after your match.`); else if (!this.m?.isConnected) this.card(`<b>Friends?</b><span>${name} wants to be your friend.</span><div class="duo"><button class="btn go" data-y="1">Yes!</button><button class="btn">Not now</button></div>`, () => this.ui.net.send({ t: 'accept', code: m.from.code, yes: true }), () => {}); return true; }
    if (m.t === 'invited') { if (withDone()) { this.late = { ...m, at: performance.now() }; toast(`${name} invited you to play. We’ll show you after this match.`); } else this.invited(m); return true; }
    return false;
  }
}
