/** "Use my body" on the island: the camera, only after that tap, only with its sign on, and off again when you tap the sign or leave. Any quick movement does the next thing in the garden; nothing is measured but how much of the picture changed (src/motion.js). */
const $ = (s) => document.querySelector(s), MOVE = 0.025, STIR = 0.009, REST = 0.5;
const PIC = '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#241c2b" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"><circle cx="20" cy="9" r="5" fill="#ffd21f"/><path d="M5 8l9 11h12l9-11M20 19v9M20 28l-7 9M20 28l7 9"/></g></svg>';
/** One movement or none, from a row of pictures. amount: how much of the picture changed (0 to 1). Returns 'stir' for the first picture that moves, 'go' for a real movement, or ''. At least REST seconds between two. */
export class Wave {
  constructor() { this.n = 0; this.quiet = -9; this.felt = false; }
  see(amount, t) { if (t < this.quiet) return ''; if (amount < STIR) { this.felt = false; this.n = 0; return ''; } if (amount > MOVE && ++this.n >= 2) { this.n = 0; this.felt = false; this.quiet = t + REST; return 'go'; } if (amount <= MOVE) this.n = 0; if (this.felt) return ''; this.felt = true; return 'stir'; }
}
export class MoveKey {
  constructor(play) { this.P = play; this.T = play.app.tracker; this.on = false; this.el = document.createElement('div'); this.el.className = 'ibody'; $('#game-ui').append(this.el); this.draw(); this.el.onclick = (e) => { if (e.target.closest('button')) (this.on ? this.stop() : this.start()); }; }
  draw() { this.el.innerHTML = this.on ? `<button class="on" aria-label="${this.live ? 'Camera on. Tap to turn it off' : 'Asking for the camera. Tap to stop'}"><canvas></canvas><span><b>${this.live ? '<i></i>Camera on' : 'Asking…'}</b><small>${this.live ? 'Tap to turn off' : 'Tap to stop'}</small></span></button>` : `<button aria-label="Use my body">${PIC}<b>Use my body</b></button>`; this.cv = this.el.querySelector('canvas'); }
  /** The player asked for it. The first time we say what for, before the browser asks. */
  start() {
    const { app, ui } = this.P; if (this.on || !this.T) return; const go = () => { this.on = this.P.body = true; this.seen = this.T.pt || 0; this.w = new Wave(); this.saw = this.live = false; this.draw(); this.T.ask().catch(() => {}); this.P.toy('boop'); }; if (app.cam === 'on') return go();
    const d = ui.dialog('<h2>Garden with your arms</h2><p>Wave, and the garden does the next thing.<br>The video never leaves this device.</p><button class="btn go" data-y>Use camera</button><button class="btn" data-back>Back</button>'); d.onclick = (e) => { if (e.target.closest('[data-y]')) { ui.closeDialog(); go(); } else if (e.target === d || e.target.closest('[data-back]')) ui.closeDialog(); };
  }
  stop(why) { if (!this.on) return; this.on = this.P.body = false; this.T.stop(); this.draw(); if (why) this.P.ui.toast(why, 3400, 'low'); }
  update(dt) {
    if (!this.on) return; const T = this.T, { t, garden } = this.P; if (!T.wanted) return this.stop(); if (['refused', 'unable', 'busy', 'missing', 'insecure'].includes(T.trouble)) return this.stop('No camera here. Your thumb can do it all, too!');
    if (!!T.stream !== this.live) { this.live = !!T.stream; this.draw(); } // the sign says on from the moment there is a camera, and not before
    if ((this.tick = (this.tick || 0) + dt) > 0.09) { this.tick = 0; try { if (this.cv && T.video) T.draw(this.cv, true); } catch { /* only a small picture */ } } if (!T.pt || T.pt === this.seen || !T.motion?.on || document.querySelector('.modal')) return; this.seen = T.pt;
    if (!this.saw) { this.saw = true; this.w.quiet = t + 0.8; return; } const r = this.w.see(T.motion.dark ? 0 : T.motion.amount, t); if (r === 'stir') garden.jolt(); if (r === 'go') { this.el.classList.add('hit'); this.P.after(0.25, () => this.el.classList.remove('hit')); garden.wave(); }
  }
  dispose() { if (this.on) { this.on = this.P.body = false; this.T.stop(); } this.el.remove(); }
}
