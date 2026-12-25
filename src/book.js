import './book.css';
import { book, model, plan } from '../shared/garden.js';
import { SEEDS } from '../shared/ring.js';
import { seedPic, SEED_NAME } from './seedpics.js';
import { skyPic, SKY } from './skypic.js';
import { nameOf, lineOf } from './thingwords.js';
import { thingPic } from './thingpic.js';
/** The book of the twelve. It is one table and one rule: the row says which two seeds, the column says which weather. So every recipe can be read off without a word, found or not; hints are free. Tap a picture for its page. Two dots on a found one: its two coats. */
const HOW = { dance: 'Dance', tennis: 'Play tennis', zombies: 'Fight zombies', fight: 'Have a super fight' }, two = (k) => `<span class="twin">${seedPic(k)}${seedPic(k)}</span>`, LEAF = '<svg class="leafy" viewBox="0 0 40 30" aria-hidden="true"><path d="M20 28C18 16 10 8 3 8c0 9 7 16 17 20zM20 28C21 14 28 4 37 3c1 11-6 21-17 25z" fill="#5fc05a" stroke="#241c2b" stroke-width="3" stroke-linejoin="round"/></svg>';
/** view: `home` of the last `isle` or `grow` message (your own). */
export function openBook(ui, view) {
  const W = window.__app.world, l = book(view), n = l.filter((p) => p.got).length, at = (g) => l.find((p) => p.g === g), tell = (p) => (p.got ? `${nameOf(p.g)}, ${p.got === 3 ? 'both coats' : 'one coat of two'}` : `Not found yet: two times ${SEED_NAME[p.k]}, and ${SKY[p.w]}`);
  const d = ui.dialog(`<h2>My book</h2><p class="bkn" aria-label="${n} of ${l.length} found">${l.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</p><div class="bk"><span></span>${[0, 1, 2].map((w) => `<span class="bkw">${skyPic(w)}</span>`).join('')}${SEEDS.map((k) => `<span class="bks">${two(k)}</span>${l.filter((p) => p.k === k).map((p) => `<button class="bkp${p.got ? ' got' : ''}" data-g="${p.g}" aria-label="${tell(p)}">${p.growing ? LEAF : ''}${p.got ? `<em class="wears" aria-hidden="true"><i class="${p.got & 1 ? 'on' : ''}"></i><i class="${p.got & 2 ? 'on' : ''}"></i></em>` : ''}</button>`).join('')}`).join('')}</div><div class="bkpage" aria-live="polite"></div><button class="btn go" data-back>Back</button>`); d.classList.add('bkm');
  const show = (g) => {
    const p = at(g), b = d.querySelector('.bkpage'); d.querySelectorAll('.bkp').forEach((x) => x.setAttribute('aria-pressed', x.dataset.g === g)); const how = `<span class="how">${seedPic(p.k)}<b>+</b>${seedPic(p.k)}<b>+</b>${skyPic(p.w)}</span>`;
    b.innerHTML = p.got ? `<div><h3>${nameOf(g)}</h3><p>${lineOf(g)}</p>${p.got === 3 ? '' : how}</div>` : `<div><h3>${p.growing ? 'Growing right now!' : 'Who is this?'}</h3>${how}<p>${p.growing ? 'It’s already in a pot.' : `${HOW[p.k]} to get these seeds.`}</p></div>`; b.prepend(thingPic(W, g, { size: 260, coat: worn(g), shape: !p.got })); if (p.got === 3) coats(b, g); else if (p.got) { const s = document.createElement('span'); s.className = 'next'; s.append(thingPic(W, g, { coat: 1, shape: true })); b.querySelector('.how').append(s); }
  };
  const worn = (g) => view.things[at(g).place]?.coat || 0;
  /** Both coats found: tap the one it should wear. */
  const coats = (b, g) => {
    const l = [0, 1].map((c) => thingPic(W, g, { coat: c })); if (l[0].toDataURL() === l[1].toDataURL()) return; const s = document.createElement('div'); s.className = 'coats'; l.forEach((c, i) => { const q = document.createElement('button'); q.setAttribute('aria-label', i ? 'Second coat' : 'First coat'); q.setAttribute('aria-pressed', worn(g) === i); q.append(c); q.onclick = () => { if (worn(g) === i) return; ui.send({ t: 'coat', g, n: i }); view.things[at(g).place] = { g, coat: i }; const cell = d.querySelector(`[data-g="${g}"]`); cell.querySelector('canvas')?.remove(); cell.prepend(thingPic(W, g, { coat: i })); show(g); }; s.append(q); }); b.lastElementChild.append(s);
  };
  d.addEventListener('click', (e) => { const c = e.target.closest('.bkp'); if (c) show(c.dataset.g); }); d.querySelector('[data-back]').onclick = ui.closeDialog;
  // one picture after the other, so that the book opens at once
  let i = 0; const next = () => { if (!d.isConnected || i >= l.length) return; const p = l[i++]; d.querySelector(`[data-g="${p.g}"]`).prepend(thingPic(W, p.g, { coat: p.got ? worn(p.g) : 0, shape: !p.got })); requestAnimationFrame(next); };
  const first = plan(model(view))?.g; show(first && !at(first).got ? first : (l.find((p) => !p.got) || l[0]).g); requestAnimationFrame(next); return d;
}
