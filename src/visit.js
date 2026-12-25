import './visit.css';
/** Visiting friends: the way there, what both see, and why a door may stay shut. Who may do what is decided by server/isles.js. */
import { nameText } from '../shared/catalog.js';
import { doorPic } from './doorpic.js';
/** In the row of a friend who has an island: their purple door. One tap and you are there. */
export const visitButton = (f) => (f.isle ? `<button class="visitb" data-visit="${f.code}" aria-label="Visit ${nameText(f.name)}’s island">${doorPic}<b>Visit</b></button>` : '');
/** Why the door did not open, or why we had to go. Nobody is told that somebody has blocked or removed them. */
export const awayText = (why) => ({ no: 'Only friends can visit.', nohome: 'Nothing grows there yet. Try again soon!', full: 'Full house! Try again in a bit.', moved: 'You opened your island in another window.', gone: 'The door is shut now. Back to town!', later: 'The door is stuck. Try again in a moment.' }[why] || 'The door is stuck. Try again in a moment.');
/** One line for each piece of news from friends: { e: 'guest', n: [pots], from: { name, country, look } }. */
export const guestText = (m) => `${nameText(m.from.name)} watered your garden!`;
/** The island we are on, as the server last described it. */
let here = null;
/** Tapping somebody on an island. p: { id, name, country, look, host }. Only friends can be here: on your own island everybody is one already, on theirs the host is, and the other guests may still become one. */
export function personCard(ui, p) {
  const known = p.host || here?.mine, d = ui.dialog(`<img class="vface" src="${ui.face(p.look)}" alt=""><h2>${nameText(p.name)}</h2><p><img class="flag" src="${ui.flag(p.country)}" alt=""> ${ui.land(p.country)}</p>${known ? '' : '<button class="btn sun" data-a="befriend">Add friend</button>'}<button class="btn go" data-back>Back</button><div class="safe"><button data-a="block">Block</button><button data-a="report">Report</button></div>`); d.classList.add('vcard');
  d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; ui.closeDialog(); const { a } = b.dataset; if (a === 'report') ui.report(p.id); else if (a) ui.send({ t: a, id: p.id }); }; return d;
}
/** Whose island this is, and who comes and goes. Made and fed by src/main.js beside the island itself, so it needs nothing from it. */
export class Visit {
  constructor({ box, face, audio }) { Object.assign(this, { box, face, audio, ps: new Map(), T: 0, el: null }); }
  get host() { return [...this.ps.values()].find((p) => p.host); }
  /** Everything that is said to the page while it is on an island. Changes nothing, only looks. again: we never left, only the line did. */
  msg(m, again) {
    if (m.t === 'isle') { here = this.m = m; this.ps = new Map(m.all.map((p) => [p.id, p])); this.rest(); if (again) return; const l = m.all.filter((p) => p.id !== m.you); if (m.mine && l.length && !m.news?.length) this.show(l[0].look, l.length > 1 ? 'Your friends are here!' : `${nameText(l[0].name)} is here!`, 3600); return; }
    if (!this.m) return; const p = this.ps.get(m.id);
    if (m.t === 'in') { this.ps.set(m.p.id, m.p); this.show(m.p.look, m.p.host ? `${nameText(m.p.name)} is home!` : `${nameText(m.p.name)} is here!`, 3600); this.audio.toy('bell', { semi: 5, vol: 0.8 }); }
    else if (m.t === 'out' && p) { this.ps.delete(m.id); if (this.m.mine || p.host) this.show(p.look, `Bye, ${nameText(p.name)}!`, 2400); }
    else if (m.t === 'grow' && p && m.id !== this.m.you && !p.host && m.e.some((e) => e.e === 'water')) this.show(p.look, this.m.mine ? `${nameText(p.name)} watered your garden!` : `${nameText(p.name)} watered, too!`, 3600);
  }
  /** On a friend's island a small sign stays: whose it is, and whether they are in. */
  rest() { const { m } = this; if (m.mine) return this.el?.remove(); const h = this.host; this.show(m.of.look, `<b>${nameText(m.of.name)}’s island</b><small class="${h ? 'in' : ''}">${h ? 'At home' : 'Out just now'}</small>`); }
  show(look, html, ms = 0) { clearTimeout(this.T); if (!this.el?.isConnected) { this.el = document.createElement('div'); this.el.setAttribute('role', 'status'); this.box().append(this.el); } this.el.className = `vsign${ms ? ' hop' : ''}`; this.el.innerHTML = `<img src="${this.face(look)}" alt=""><span>${html}</span>`; if (ms) this.T = setTimeout(() => this.rest(), ms); }
  dispose() { clearTimeout(this.T); this.el?.remove(); this.m = null; here = null; }
}
