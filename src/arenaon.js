// The pictures for shared/arenaon.js: a question on the card, the row of lamps, a number the device keeps, and a robot who jumps in for somebody who had to go.
import { LAST_WAVE } from '../shared/arena.js';
import { STRING } from '../shared/arenaon.js';
import { nameText, randomProfile } from '../shared/catalog.js';
import { Avatar } from './avatar.js';
import { string } from './arenarun.js';
import './arenaon.css';
const best = () => { try { return +localStorage.fd_wave || 0; } catch { return 0; } }, keep = (w) => { try { if (w > best()) localStorage.fd_wave = w; } catch {} };
/** Everything finish() has set up goes. */
function wake(g) {
  const D = g.dawn_, { W } = g; if (D?.sun) { D.sun.geometry.dispose(); D.sun.material.dispose(); D.sun.removeFromParent(); for (const n in D.from) W.u[n].value.copy(D.from[n]); }
  g.dawn_ = null; g.row_ = null; g.guests = null; g.big = 0; g.party_ = 0; g.wide_ = false; delete g.party; delete g.trophies; g.over = g.won = false; g.wordT = 0; g.stg = null; g.$.bub.style.display = ''; g.$.end.classList.remove('on'); g.$.end.innerHTML = ''; g.root.classList.remove('over');
  g.keys.clear(); g.ptr.clear(); g.trig = false; g.stick.x = g.stick.y = 0; g.turnV = 0; const [a, b] = g.av; a.root.visible = false; for (const q of [a, b]) { q.root.scale.setScalar(1); q.setFace('happy', 0.1); } if (g.you.toy) g.you.toy.visible = true; g.mate(0.001, g.beat); W.fp = { x: g.me.x, y: 1.55, z: g.me.z, yaw: g.me.yaw, pitch: 0, roll: 0 }; W.fov = g.fov = g.wide(); W.cam.fov = W.fov; W.cut(); W.hype = 0.4;
}
export const hooks = {
  /** What a page may still hear while the card is up. */
  awake(g, k) { return k === 'bed' || k === 'stay' || k === 'on' || k === 'sub' || undefined; },
  on_bed(g, m) { keep(LAST_WAVE); g.dusk = { mine: false }; g.app.dusk?.({ end: m.end, ms: m.ms, answer: (n) => { if (n) g.dusk.mine = true; g.link.send({ t: 'ev', e: { k: 'bed', n } }); } }); return true; },
  on_stay(g, m) { if (g.who(m.who)) g.app.dusk?.({ too: nameText(g.app.rival.name) }); return true; },
  on_on(g, m) { g.dusk = null; g.went = true; g.last = Infinity; g.top = Math.max(best(), m.n); g.app.awake?.(); wake(g); string(g, m.n, STRING); g.snd('go'); g.word_('Here we go!', 'gold', 1600, '', null); return true; },
  did_wave(g, m) { if (!g.went) return; keep(m.n); if (m.n > g.top && !g.newBest) { g.newBest = true; setTimeout(() => { if (g.gone || g.over) return; g.word('New best!', 'gold small', 1500); g.snd('fanfare'); g.W.rain(160); }, 2300); } /* after the name of the wave */ },
  sum(g, E) { if (!g.went || g.wave <= g.top) return; const b = E.querySelector('b') || E.insertBefore(document.createElement('b'), E.firstChild); b.textContent = `New best: wave ${g.wave}!`; g.snd('fanfare'); g.W.rain(160); },
  /** From now on a robot sits there: somebody else, and everybody can see it. */
  on_sub(g, m) {
    if (!g.who(m.who)) return true; const was = nameText(g.app.rival.name), r = { ...randomProfile(), bot: true }, old = g.av[1]; g.link.bot = true; g.rivalP = g.app.rival = r;
    const a = new Avatar(r.look, { mode: 'real' }); a.root.traverse((o) => { o.castShadow = false; }); a.root.position.copy(old.root.position); a.root.rotation.copy(old.root.rotation); g.g.add(a.root); if (g.you.toy) { g.you.toy.removeFromParent(); g.you.toy = null; g.you.g = -1; } if (g.crown) { g.crown.removeFromParent(); g.crown = null; } old.dispose(); old.root.removeFromParent(); g.av[1] = a;
    for (const p of g.root.querySelectorAll('.ar-r .plate,.ar-tag .plate')) p.outerHTML = g.app.plate(1, r); g.app.seated?.(was); g.fx.boom(g.you.tr.x, 1.2, g.you.tr.z, ['#ffc91f', '#37c8f0', '#fff'], 1.2); a.hop(4.4); g.snd('gift'); return true;
  },
  close(g) { g.dusk = null; },
};
