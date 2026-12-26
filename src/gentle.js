/**
 * No picture may turn bright and dark more than three times a second: that can make people ill. Several marks at once add up,
 * so everything big and bright asks here first: at most two a second light up in full, all others are drawn small or soft.
 */
/** The size of the page. Asking the browser itself in every picture is slow: it lays out the whole page first. */
export const pane = { w: 390, h: 844 };
export const GENTLE = { gap: 1050, most: 2, same: 50, big: 95, small: 60, dot: 90, hits: 3, light: 0.25 };
export class Gentle {
  constructor(now = () => performance.now()) { this.now = now; this.at = []; this.hits = []; }
  /** May this one light up in full? must: a great moment, which always may, and the others wait for it. */
  ask(must = false) {
    const t = this.now(), a = this.at; while (a.length && t - a[0] > GENTLE.gap) a.shift(); const l = a[a.length - 1]; if (l !== undefined && t - l < GENTLE.same) return true; // the same moment counts once
    if (!must && a.length >= GENTLE.most) return false; a.push(t); return true;
  }
  /** How big a mark is drawn, if it would be px high on the screen. star: shines all over and goes out again. mild: belongs to something that happens many times a second. most: nothing ever hides the whole picture. */
  mark(px, star, mild = false, most = 400) { if (!(px > 0)) return 1; if (!star) return Math.min(1, GENTLE.dot / px); return px <= GENTLE.big ? mild ? Math.min(1, GENTLE.small / px) : 1 : !mild && this.ask() ? Math.min(1, most / px) : GENTLE.small / px; }
  /** Somebody is shot: how much lighter he gets. A quarter at most and less the more of the picture he fills, three times a second for everybody together, and not at all when it should be calm. */
  hit(px, calm = false) { if (calm) return 0; const t = this.now(), a = this.hits; while (a.length && t - a[0] > GENTLE.gap) a.shift(); const l = a[a.length - 1]; if (l === undefined || t - l >= GENTLE.same) { if (a.length >= GENTLE.hits) return 0; a.push(t); } return GENTLE.light * Math.min(1, 200 / Math.max(1, px)); }
}
/**
 * And the net below it all, for whatever nobody thought of: arms, bodies and stripes sweeping past. The picture is watched in cells of about 96 points.
 * A cell may get brighter again only so often; until then it is held a touch above its darkest, which looks like a passing shadow. The first big moment always comes through.
 */
export const HOLD = { cell: 96, step: 0.05, rate: 1, cap: 1 };
/** Watched once more in large pieces: many small changes in turn, an arm here and a star there, would add up for the eye. */
export const WIDE = { cell: 240, step: 0.02, rate: 1.25, cap: 1 };
/** One cell, one picture later. dt 0: nothing may get brighter now, see shot() in world.js. s: { ref, tk, way }, L: how bright it wants to be, 0 to 1. Returns how bright it may be. */
export function hold(s, L, dt, { step, rate, cap } = HOLD) {
  s.tk = Math.min(cap, s.tk + rate * dt); let o = L;
  if (s.way < 0.5) { if (o < s.ref) s.ref = o; else if (o > s.ref + step) { if (s.tk >= 1 && dt > 0) { s.tk -= 1; s.way = 1; s.ref = o; } else o = s.ref + step; } }
  else if (o > s.ref) s.ref = o; else if (o < s.ref - step) { s.way = 0; s.ref = o; } return o;
}
/**
 * Whoever turns round fast sweeps everything bright past his eyes: the moon, striped roofs, white posts. While the view turns faster than from (radians a second) the brightest things
 * come down to cap, all of it from full on; when it rests they slowly return. Nothing changes for somebody who looks about calmly.
 */
export const SWEEP = { from: 1, full: 2.2, cap: 0.2, knee: 0.15, down: 0.07, up: 0.8, cut: 0.5 };
/** s: { yaw, pitch, k }, one picture later. A jump of the camera is a cut, not a turn. Returns how bright a thing may be, 1: no limit. */
export function sweep(s, yaw, pitch, dt, { from, full, cap, down, up, cut } = SWEEP) {
  const a = yaw - (s.yaw ?? yaw), d = Math.hypot(Math.atan2(Math.sin(a), Math.cos(a)), pitch - (s.pitch ?? pitch)); s.yaw = yaw; s.pitch = pitch; s.k ??= 0; if (!(dt > 0)) return 1 - s.k * (1 - cap);
  const to = d > cut ? 0 : Math.max(0, Math.min(1, (d / dt - from) / (full - from))); s.k += (to - s.k) * (1 - Math.exp(-dt / (to > s.k ? down : up))); return 1 - s.k * (1 - cap);
}
/** The same for the graphics card: l, how bright something is, m, the limit. */
export const SWEEP_GLSL = `float swept(float l,float m){return min(l,m+(l-m)*${SWEEP.knee.toFixed(2)});}`;

const f = (n) => n.toFixed(3);
/** The same for the graphics card. x: the last bright or dark end, y: what it has saved up, z: which way it went, w: how much of the light is let through. */
export const holdGLSL = (h) => `vec4 hold(vec4 s,float L,float dt){s.y=min(${f(h.cap)},s.y+${f(h.rate)}*dt);float o=L;
if(s.z<.5){if(o<s.x)s.x=o;else if(o>s.x+${f(h.step)}){if(s.y>=1.&&dt>0.){s.y-=1.;s.z=1.;s.x=o;}else o=s.x+${f(h.step)};}}
else if(o>s.x)s.x=o;else if(o<s.x-${f(h.step)}){s.z=0.;s.x=o;}
s.w=L>1e-4?o/L:1.;return s;}`;

/** Deep red is worse than any other colour when it comes and goes, so in a game the deepest reds get a touch of pink: red may be at most this part of a colour (the rule begins at 0.8). */
export const RED = 0.77;
export const NO_DEEP_RED = `{float a=(k.r/${f(RED)}-k.r-k.g-k.b)*.5;if(a>0.)k.gb+=a;}`;
export const noDeepRed = ([r, g, b]) => { const a = (r / RED - r - g - b) / 2; return a > 0 ? [r, g + a, b + a] : [r, g, b]; };
