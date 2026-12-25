// What a rival has besides an ordinary figure: the one big thing everybody knows him by, how he waits, and what sticks to him.
//
// new Avatar(lookOf(who, rival.look, my.look), …)   what he wears today
//   const r = new Rival(av, 'dozy')   dresses a figure that is already there. From now on av.update() moves everything along, nothing else has to be called. With '' (a stranger) nothing is dressed and all of this does nothing.
//   r.wear('ball')     it stays on him, each thing in the best place for him. Gives the thing, or null when he has eight. THINGS lists them all. wear('paint', '#ff4f9a') takes a colour.
//   r.worn             ['ball', 'sock', …] in the order he got them. Keep it for the town; there: for (const k of kept) r.wear(k)
//   r.hook('ball', v)  where the next one would go, as a place in the world: let it fly there, then wear it
//   r.drop()           the last one comes off him again. Gives its name, or '' when he has nothing on
//   r.rest(pose, t)    how he waits. Call it in every picture in which he only stands about; gives the pose back
// r.vain = 0..1      how far ahead he is: the size of his thing
// r.doze = 0..1      Dozy: asleep, -1 is wide awake. r.bubble = 0..1 the size of the bubble
// r.wag[0 or 1]      Dozy: one ear, { on, a: how far out from upright, long }. 0 is the straight one, 1 the bent one
//   r.screen('ring', secs)   Blip: a picture instead of his face, for this one picture (SCREENS lists them). r.screen('') is his face again
//   r.knock(1)         his thing wobbles
//   r.dispose()        everything he has on is thrown away (the figure itself is not)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ink, outline, Limb, G } from './ink.js';
import { mesh, ball, box, tor, PAPER, INK } from './avatar.js';
import { lathe, shape } from './avatar.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), pill = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), HALF = Math.PI / 2;
const RED = '#f4402c', GOLD = '#ffc91f', STEEL = '#c9ced8', YELLOW = '#ffe14a', PINK = '#ff4f9a', HORN = '#e2b07a';
let clay; const col = new THREE.Color();
/** Many coloured shapes as one thing with one ink line round it: two draw calls, however many parts it has. parts: [shape, colour, x, y, z]. */
export function lump(parts, line = 0.022) {
  const all = parts.map(([g, c, x = 0, y = 0, z = 0]) => {
    g.translate(x, y, z); const q = g.index ? g.toNonIndexed() : g; if (q !== g) g.dispose(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    const n = q.attributes.position.count, a = new Float32Array(n * 3); col.set(c); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q;
  }), g = mergeGeometries(all); all.forEach((q) => q.dispose()); const m = mesh(g, (clay ||= ink('#fff', { key: 'lump', vertexColors: true }))); return line ? outline(m, line) : m;
}
/** A bent stick: thickness, start, elbow, end. */
const twig = (r, a, b, c) => { const l = new Limb(null, (t) => r * (1 - 0.4 * t), { n: 12, m: 10 }); l.update(V(...a), V(...b), V(...c)); l.geo.deleteAttribute('rest'); return l.geo; };

/** Copycat's look comes from yours, but not his shape and colour. Your clothes stay in your own page. */
export const lookOf = (who, look, mine) => (who === 'copycat' && mine ? { ...mine, species: 0, build: 0, c1: 1, pattern: 3, eyes: 0, ...(mine.hat === 10 && { hat: 0, bare: true }) } : look);

/** A mirror frame, half so wide and half so high: four bars, four corners, and a shine. */
const golden = (w, h) => [...[-1, 1].flatMap((s) => [[box(2 * w, 0.14, 0.13, 0.05), GOLD, 0, s * h], [box(0.14, 2 * h, 0.13, 0.05), GOLD, s * w, 0], [ball(0.125, 14, 10), GOLD, s * w, h, 0.01], [ball(0.125, 14, 10), GOLD, s * w, -h, 0.01]]), ...[[-0.6, 0.72, 0.36], [-0.36, 0.72, 0.2], [0.66, -0.7, 0.3]].map(([x, y, l]) => [box(l, 0.05, 0.02, 0.01).rotateZ(0.85), PAPER, x * w, y * h, 0.03])];

// ---------- the one big thing of each ---------- on: which part of him it hangs on, at: where
const PROP = {
  flump: { on: 'torso', at: [0, 0.52, 0.05], make: () => lump([[tor(0.2, 0.024, 26).rotateX(1.2), '#2f6df0', 0, -0.02, 0], [cyl(0.085, 0.085, 0.1).rotateZ(HALF), GOLD, 0, -0.26, 0.25], [new THREE.BoxGeometry(0.08, 0.06, 0.16), GOLD, 0, -0.215, 0.34], [ball(0.03, 8, 6), INK, 0, -0.18, 0.25]]) },
  pardon: { on: 'head', at: [0, 0.66, -0.02], make: () => lump([-1, 1].flatMap((s) => [[0.075, [s * 0.1, 0, 0], [s * 0.42, 0.16, 0], [s * 0.5, 0.72, 0]], [0.055, [s * 0.3, 0.14, 0], [s * 0.18, 0.3, 0.02], [s * 0.2, 0.52, 0.03]], [0.055, [s * 0.43, 0.24, 0], [s * 0.68, 0.28, 0], [s * 0.76, 0.5, 0]]].map((q) => [twig(...q), HORN]))) },
  clonk: { on: 'head', at: [0, 0.6, 0], make: () => lump([[tor(0.3, 0.115, 30, Math.PI).rotateZ(Math.PI), RED, 0, 0.42], ...[-1, 1].flatMap((s) => [[cyl(0.115, 0.115, 0.26), RED, s * 0.3, 0.55], [cyl(0.117, 0.117, 0.16), '#eef2f7', s * 0.3, 0.76]])]) },
  copycat: { on: 'root', at: [0, 1.75, 0.62], make: () => lump(golden(0.53, 0.73)) },
};
/** A pattern of little moons. They also have the shader for everything that may stick to him ready from the start. */
const moons = () => lump([[-0.15, 0.42, 0.181], [0.14, 0.3, 0.166], [-0.07, 0.17, 0.176], [0.185, 0.46, 0.14]].map(([x, y, z]) => [ball(0.036, 10, 8).scale(1, 1, 0.5), YELLOW, x, y, z]), 0);
/** Thin glass: one shape, one draw call. Ink only at the rim (w says how far in), a white spot, and through the rest one sees his face (a: how milky it is). */
function bubble() {
  const m = new THREE.Mesh(ball(1, 30, 20), new THREE.ShaderMaterial({ name: 'bubble', transparent: true, depthWrite: false, uniforms: { uInk: G.uInk, c: { value: new THREE.Color('#c4eefa') }, w: { value: 0.3 }, a: { value: 0.38 } }, vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 uInk,c;uniform float w,a;varying vec3 n;void main(){vec3 q=normalize(n);float s=step(.95,dot(q,vec3(-.51,.61,.61)));gl_FragColor=q.z<w?vec4(uInk,1.):vec4(mix(c,vec3(1.),s),mix(a,1.,s));}' }));
  m.userData.noInk = m.userData.own = true; m.visible = false; m.renderOrder = 6; return m;
}
const plug = () => lump([[box(0.2, 0.2, 0.24, 0.05), PAPER], ...[-0.05, 0.05].map((x) => [cyl(0.022, 0.022, 0.16, 10).rotateX(HALF), STEEL, x, 0, -0.18])]);

// ---------- what may stay on him ---------- Each is made once, whoever wears it. `hang`: its top end is what it hangs by; `sit`: its middle, or its bottom.
const SHAPE = {
  ball: () => [[ball(0.19, 18, 13), YELLOW], [tor(0.187, 0.016, 26).rotateX(0.7), PAPER]],
  sock: () => [[pill(0.09, 0.26), PINK, 0, -0.2, 0], [pill(0.085, 0.14).rotateZ(1.4), PINK, 0.1, -0.4, 0], [cyl(0.105, 0.105, 0.1), PAPER, 0, -0.06, 0]],
  lamp: () => [[ball(0.2, 18, 12).scale(1, 1.12, 1), '#ff8a3c', 0, -0.32, 0], [cyl(0.1, 0.1, 0.05), INK, 0, -0.1, 0], [cyl(0.1, 0.1, 0.05), INK, 0, -0.54, 0], [cyl(0.012, 0.012, 0.12, 6), INK, 0, -0.04, 0], [tor(0.2, 0.014, 24).rotateX(HALF), GOLD, 0, -0.32, 0]],
  spoon: () => [[pill(0.03, 0.42), STEEL], [ball(0.1, 14, 10).scale(1, 1.4, 0.45), STEEL, 0, 0.32, 0]],
  pan: () => [[cyl(0.3, 0.24, 0.12), '#5a5470'], [cyl(0.25, 0.25, 0.02), '#3a3450', 0, 0.06, 0], [pill(0.045, 0.4).rotateZ(HALF), INK, 0.52, 0, 0]],
  bucket: () => [[new THREE.CylinderGeometry(0.34, 0.45, 0.5, 26), '#37c8f0', 0, 0.25, 0], [tor(0.45, 0.035, 30).rotateX(HALF), PAPER, 0, 0.02, 0], [tor(0.33, 0.022, 22, Math.PI), STEEL, 0, 0.5, 0]],
  collar: () => [[tor(0.4, 0.06, 40).scale(1.25, 1.25, 1), GOLD], [pill(0.06, 0.34).rotateZ(HALF), PAPER, 0.72, 0, 0]],
  frame: () => golden(0.446, 0.52),
  hat: () => [[new THREE.ConeGeometry(0.25, 0.52, 22), '#7a48e0', 0, 0.26, 0], [tor(0.18, 0.026, 24).rotateX(HALF), YELLOW, 0, 0.15, 0], [tor(0.1, 0.024, 20).rotateX(HALF), YELLOW, 0, 0.32, 0], [ball(0.085, 12, 9), PINK, 0, 0.54, 0]],
  paint: () => [[ball(0.3, 20, 14).scale(1, 0.92, 0.36), '#ffffff'], [ball(0.12, 12, 9).scale(1, 1, 0.45), '#ffffff', 0.3, 0.1, -0.02], [ball(0.09, 12, 9).scale(1, 1, 0.5), '#ffffff', -0.28, 0.14, -0.02], [pill(0.05, 0.16), '#ffffff', -0.1, -0.3, 0.03], [pill(0.04, 0.24), '#ffffff', 0.12, -0.3, 0.02]],
};
export const THINGS = Object.keys(SHAPE), MOST = 8;
/** Which places a thing likes, best first. */
const LIKES = { ball: ['sit'], sock: ['hang', 'sit'], lamp: ['hang', 'sit'], spoon: ['sit'], pan: ['top', 'sit'], bucket: ['top', 'sit'], collar: ['neck'], frame: ['neck'], hat: ['top', 'sit'], paint: ['shirt', 'face'] }, STUCK = { pan: ['sit', 'top'] };
/** The room a thing needs, and how far its middle is above its place: two things are never put into each other as long as there is another place. */
const ROOM = { ball: [0.19, 0], sock: [0.2, -0.22], lamp: [0.22, -0.32], spoon: [0.18, 0.1], pan: [0.26, 0.04], bucket: [0.36, 0.25], hat: [0.24, 0.24] };
/** A thing that lies differently in one kind of place: [up, turned over]. */
const LAID = { pan: { top: [0.1, 2.9] } };
/**
 * The places, for each rival: [x, y, z, turned over (z), towards you (x), size]. sit: for things that stick on by their middle, hang: for those that hang by a string, top: hats, neck: collars, shirt and face: paint. No place is in front of the eyes.
 * Pardon's and Clonk's places are on the thing they wear, so whatever hangs there moves along.
 */
const PLAIN = { sit: [[0, 0.88, 0.1], [0.5, 0.56, 0.14], [-0.5, 0.56, 0.14], [0.02, 1.22, 0.08], [0.54, 0.16, 0.14], [-0.54, 0.16, 0.14], [0.3, 1.0, 0.02], [-0.3, 1.0, 0.02]], hang: [[0.58, 0.5, 0.1], [-0.58, 0.5, 0.1]], top: [[0, 0.68, 0.02, 0.14, 0.1], [0, 1.08, 0.04, -0.2, 0.05]], neck: [[0, 0.02, 0.05, 0, 1.35], [0, -0.1, 0.05, 0.3, 1.2]], shirt: [[0.04, 0.27, 0.2, 0, -0.08, 0.6]], face: [[0.27, 0.17, 0.3, 0.6, 0.3, 0.4], [-0.27, 0.17, 0.3, -0.9, 0.3, 0.36]] };
const PLACE = {
  flump: { ...PLAIN, hang: [[0.62, 0.46, 0.12], [-0.62, 0.46, 0.12]] },
  dozy: { ...PLAIN, sit: [[-0.02, 1.08, 0.06], [0.52, 0.5, 0.16], [-0.52, 0.5, 0.16], [0.02, 1.4, 0.04], [0.54, 0.12, 0.16], [-0.54, 0.12, 0.16], [0.34, 0.98, 0.1], [-0.34, 0.98, 0.1]], top: [[0, 0.92, 0.02, 0.16, 0.08, 0.9], [0, 1.28, 0.02, -0.2]] },
  blip: { ...PLAIN, sit: [[0.02, 0.92, 0.06], [0.62, 0.44, 0.1], [-0.62, 0.44, 0.1], [0.36, 0.9, 0], [-0.36, 0.9, 0], [0.04, 1.26, 0.04], [0.62, 0.08, 0.1], [-0.62, 0.08, 0.1]], hang: [[0, 0.44, 0.03, 0.5], [0, 0.44, 0.03, -0.5]], /* on his aerials */ top: [[0.14, 0.72, 0.02, -0.14, 0.05], [-0.1, 1.1, 0, 0.2]], face: [[0.33, 0.06, 0.3, 0.6, 0, 0.36], [-0.34, 0.68, 0.3, -0.9, 0, 0.34]] },
  copycat: PLAIN,
  pardon: { ...PLAIN, on: 1, sit: [[-0.35, 0.44, 0.06], [0.64, 0.6, 0.04], [0.34, 0.42, 0.06], [-0.64, 0.6, 0.04], [0.5, 0.9, 0.02], [-0.5, 0.9, 0.02], [0, 0.24, 0.12], [0, 0.62, 0.05]], hang: [[0.78, 0.46, 0.05], [-0.78, 0.46, 0.05], [0.2, 0.5, 0.08], [-0.2, 0.5, 0.08]], top: [[0.52, 0.66, 0, -0.22, 0.1, 0.72], [-0.52, 0.66, 0, 0.22, 0.1, 0.72]] },
  clonk: { ...PLAIN, on: 1, sit: [[0, 0.86, 0.1], [-0.34, 1.02, 0], [0.34, 1.02, 0.05], [0.02, 1.24, 0], [-0.58, 0.72, 0.1, 0.5], [0.58, 0.72, 0.1, -0.8], [0.32, 1.4, 0.02], [-0.32, 1.4, 0.02]], hang: [[0.44, 0.7, 0.1], [-0.44, 0.7, 0.1]], top: [[-0.3, 0.86, 0, 0.12, 0.05, 0.8], [0.3, 0.86, 0, -0.12, 0.05, 0.8]] },
};
const geos = {};

// ---------- Blip's pictures ---------- g: the drawing board, 512 wide and high, the glass is the middle of it. t: seconds, in steps of an eighth, so it never flickers.
const board = (g, c = '#1f2c3a', l = '#2b4152') => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = c; g.fillRect(0, 0, 512, 512); if (l) { g.fillStyle = l; for (let y = 0; y < 512; y += 26) g.fillRect(0, y, 512, 9); } g.lineCap = g.lineJoin = 'round'; };
export const SCREENS = {
  /** `ring` */
  ring(g, t) { board(g); g.lineWidth = 34; for (let i = 0; i < 8; i++) { const a = i * 0.7854, k = ((i - Math.round(t * 8)) % 8 + 8) % 8 / 8; g.strokeStyle = `rgba(217,255,242,${0.15 + 0.85 * k})`; g.beginPath(); g.moveTo(256 + Math.cos(a) * 62, 256 + Math.sin(a) * 62); g.lineTo(256 + Math.cos(a) * 112, 256 + Math.sin(a) * 112); g.stroke(); } },
  /** `ball` */
  saver(g, t) { board(g, '#1b1330', null); const w = (v, r) => Math.abs(((v % (2 * r)) + 2 * r) % (2 * r) - r), x = 122 + w(t * 92, 268), y = 140 + w(t * 71 + 60, 212), h = Math.floor(t * 0.7) % 4; g.fillStyle = [YELLOW, PINK, '#7dff5a', '#37c8f0'][h]; g.beginPath(); g.ellipse(x, y, 52, 52, 0, 0, 7); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 9; g.beginPath(); g.arc(x - 44, y - 40, 58, 0.1, 1.45); g.stroke(); },
  off(g, t) { board(g, '#0e1520', null); g.fillStyle = '#d9fff2'; if (t < 0.2) g.fillRect(70, 246, 372, 20); else if (t < 0.45) { g.beginPath(); g.ellipse(256, 256, 17, 17, 0, 0, 7); g.fill(); } },
  fish(g, t) { board(g, '#1c6fb0', null); g.fillStyle = '#f6c64f'; g.fillRect(0, 396, 512, 120); const x = 256 + 96 * Math.sin(t * 1.1), d = Math.cos(t * 1.1) < 0 ? -1 : 1, y = 250 + 16 * Math.sin(t * 3); g.fillStyle = '#ff8a1f'; g.beginPath(); g.ellipse(x, y, 74, 50, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - d * 60, y); g.lineTo(x - d * 118, y - 44); g.lineTo(x - d * 118, y + 44); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.ellipse(x + d * 38, y - 12, 15, 15, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(x + d * 41, y - 12, 7, 7, 0, 0, 7); g.fill(); g.strokeStyle = '#bfeaf6'; g.lineWidth = 7; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x + d * 96 + i * 8, y - 30 - ((t * 60 + i * 52) % 150), 9 + i * 3, 9 + i * 3, 0, 0, 7); g.stroke(); } },
  test(g) { board(g, INK, null); [PAPER, YELLOW, '#37c8f0', '#7dff5a', PINK, RED, '#2f6df0'].forEach((c, i) => { g.fillStyle = c; g.fillRect(60 + i * 56, 90, 57, 250); }); g.fillStyle = PAPER; g.fillRect(60, 352, 392, 62); },
  /** His own face, but the picture is the wrong way up. */
  upside(g) { board(g); mug(g, 'wow', -1); }, upgrin(g) { board(g); mug(g, 'happy', -1); },
  /** How it stands: pong() below. */
  pong(g, t) { board(g, '#0e1520', null); const q = pong(t); g.fillStyle = '#2b4152'; for (let y = 92; y < 410; y += 44) g.fillRect(249, y, 14, 24); g.fillStyle = GLOW; g.fillRect(62, 246 + 110 * q.a - 52, 28, 104); g.fillRect(422, 246 + 110 * q.b - 52, 28, 104); g.beginPath(); g.ellipse(256 + 144 * q.x, 246 + 110 * q.y, 27, 27, 0, 0, 7); if (q.x < 1.3) g.fill(); },
  /** The ball that goes from edge to edge, and at second CORNER of each round it is in the corner exactly. */
  corner(g, t) { board(g, '#1b1330', null); const w = (v, r) => Math.abs(((v % (2 * r)) + 2 * r) % (2 * r) - r), d = CORNER - t, x = 92 + w(332 - 150 * d, 332), y = 366 - w(240 - 118 * d, 240); g.fillStyle = Math.abs(d) < 0.3 ? PINK : [YELLOW, '#7dff5a', '#37c8f0'][Math.floor(Math.abs(d) / 2.1) % 3]; g.beginPath(); g.ellipse(x, y, 46, 46, 0, 0, 7); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 9; g.beginPath(); g.arc(x - 39, y - 36, 52, 0.1, 1.45); g.stroke(); },
  peek(g, t) { board(g, '#0e1520', null); const k = t < 0.25 ? 0.35 : 1, d = t < 0.75 ? -1 : t < 1.25 ? 1 : 0; g.fillStyle = GLOW; g.beginPath(); g.ellipse(256 + 40 * d, 240, 78, 94 * k, 0, 0, 7); g.fill(); g.fillStyle = '#0e1520'; g.beginPath(); g.ellipse(256 + 66 * d, 240, 34, 44 * k, 0, 0, 7); g.fill(); },
};
const GLOW = '#d9fff2'; export const CORNER = 3;
/** The telly's own face in simple lines, either way up. how: 'wow' or 'happy', f: -1 is upside down. */
function mug(g, how, f = 1) {
  const X = (v) => 256 + v * f, Y = (v) => 246 + v * f, arc = (w, a, b, c, d, e, h) => { g.lineWidth = w; g.beginPath(); g.moveTo(X(a), Y(b)); g.quadraticCurveTo(X(c), Y(d), X(e), Y(h)); g.stroke(); }, dot = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), a, b, 0, 0, 7); g.fill(); }, wow = how === 'wow'; g.strokeStyle = GLOW;
  for (const s of [-1, 1]) { const x = s * 66; if (wow) { dot(x, -20, 34, 50, GLOW); dot(x + 9, -36, 9, 12, '#1f2c3a'); } else arc(17, x - 48, 6, x, -86, x + 48, 6); const y = wow ? -140 : -122; arc(19, x - 40, y, x, y - 16, x + 40, y); }
  if (wow) { dot(0, 122, 32, 42, GLOW); dot(0, 122, 20, 30, '#5a1024'); } else { g.beginPath(); g.moveTo(X(-90), Y(86)); g.quadraticCurveTo(X(0), Y(112), X(90), Y(86)); g.quadraticCurveTo(X(72), Y(162), X(0), Y(162)); g.quadraticCurveTo(X(-72), Y(162), X(-90), Y(86)); g.closePath(); g.fillStyle = '#5a1024'; g.fill(); g.lineWidth = 13; g.stroke(); }
}
/** Second t of the little game on his screen: n times across, the ball x y, the left bat a, the right bat b, all from -1 to 1 (y down). */
const PONG = [0, -0.75, 0.55, -0.35, 0.8, -0.9, 0.7, -0.6, -0.9], score = { n: 0, x: 0, y: 0, a: 0, b: 0 }; export const MISS = 3.74;
export function pong(t, o = score) {
  const n = Math.min(7.6, 0.9 * t + 0.26 * t * t), i = Math.min(6, Math.floor(n)), f = n - i, at = (k) => PONG[Math.min(8, Math.max(0, k))], go = (k) => { const e = cl((n - k) / 2); return at(k) + (at(k + 2) - at(k)) * e * e * (3 - 2 * e); };
  o.n = i; o.x = (i % 2 ? 1 : -1) * (1 - 2 * f); o.y = at(i) + (at(i + 1) - at(i)) * f; o.a = go(i - (i % 2)); o.b = n > 6.1 ? 0.8 : go(i % 2 ? i : i - 1); return o;
}

export class Rival {
  constructor(av, id = '') {
    Object.assign(this, { av, id, worn: [], on: [], vain: 0, doze: 0, bubble: 0, t: 0, idle: 0, waits: false, ear: 0, bub: 0, ka: 0, kv: 0, neck: 0, shown: '', step: -1, prop: null, extra: [], wet: [], taken: new Set() }); this.tmp = V(); this.lo = V(); this.mid = V(); this.back = V(0, 0.9, -0.2); if (!id) return; av.extra = this;
    const P = PROP[id]; if (P) { this.prop = P.make(); this.prop.position.set(...P.at); av[P.on].add(this.prop); this.extra.push(this.prop); if (id === 'copycat') this.prop.castShadow = false; /* it hangs right in front of his face, and that must be seen */ }
    if (id === 'dozy') { this.pop = bubble(); av.head.add(this.pop); this.moons = moons(); av.shell.add(this.moons); this.extra.push(this.pop, this.moons); this.ears = av.springs.slice(0, 2).map((e) => ({ e, x: e.x, z: e.z })); this.wag = [{ on: false, a: 0, long: 1 }, { on: false, a: 0, long: 1 }]; }
    if (id === 'blip') { this.cable = new Limb(ink(INK, { rest: true, key: 'cable' }), () => 0.035, { n: 18, m: 8 }); this.plug = plug(); av.root.add(this.cable.mesh, this.plug); this.extra.push(this.cable.mesh, this.plug); this.lies = null; this.aerials = av.springs.slice(0, 2).map((e) => ({ e, z: e.z })); }
    if (id === 'clonk') { this.spoon = this.make('spoon'); this.spoon.position.set(0, 0.24, -0.02); this.spoon.rotation.z = HALF; this.spoon.visible = false; av.arms[0].hand.add(this.spoon); this.extra.push(this.spoon); }
  }
  /** The shape of a thing is made once and kept; each wearer gets a mesh of his own. */
  make(k) { const l = (geos[k] ||= lump(SHAPE[k]())), m = outline(mesh(l.geometry, l.material)); m.userData.shared = true; return m; }
  /** Where the next one goes: the first place it likes that is free and has room; if there is none with room, the first free one. Gives [kind of place, number], or null. */
  free(k) {
    const P = PLACE[this.id] || PLAIN, likes = (P.on && STUCK[k]) || LIKES[k] || [], [r, up] = ROOM[k] || [0, 0]; let any = null;
    for (const w of likes) for (let n = 0; n < (P[w]?.length || 0); n++) { if (this.taken.has(w + n)) continue; any ||= [w, n]; if (!r) return any; const [x, y, z] = P[w][n], h = this.holder(w, n); if (!this.on.some((m) => { const o = ROOM[m.userData.name]; return o && m.parent === h && Math.hypot(m.position.x - x, m.position.y + o[1] - y - up, m.position.z - z) < (r + o[0]) * 0.8; })) return [w, n]; }
    return any;
  }
  spot([w, n]) { return (PLACE[this.id] || PLAIN)[w][n]; }
  /** Antlers and magnet carry what sticks to them; paint is on the shirt, everything else on the head itself. */
  holder(w, n) { return w === 'hang' && this.aerials ? this.aerials[1 - n].e.g : w === 'shirt' ? this.av.torso : PLACE[this.id]?.on && w !== 'neck' && w !== 'face' ? this.prop : this.av.head; }
  hook(k, out = V()) { const f = this.free(k); return f ? this.holder(...f).localToWorld(out.set(...this.spot(f))) : this.av.headWorld(out); }
  wear(k, c) {
    if (!this.id || !SHAPE[k] || this.worn.length >= MOST) return null; if (k === 'frame' && this.id === 'copycat') { if (this.worn.includes(k)) return null; this.worn.push(k); this.collar = true; this.knock(1); return this.prop; }
    const f = this.free(k); if (!f) return null; const [x, y, z, rz = 0, rx = 0, s = 1] = this.spot(f), [dy, over] = LAID[k]?.[f[0]] || [0, 0], m = this.make(k); this.taken.add(f.join('')); Object.assign(m.userData, { spot: f.join(''), name: k }); if (k === 'paint') this.wet.push((m.material = ink(c || PINK)));
    m.position.set(x, y + dy, z); m.rotation.set(rx, k === 'ball' ? this.worn.length * 1.3 : 0, rz + over); m.scale.setScalar(s); m.castShadow = false; this.holder(...f).add(m); this.on.push(m); this.worn.push(k); this.knock(1); return m;
  }
  drop() { const m = this.on.pop(); if (!m) return ''; const k = m.userData.name; m.removeFromParent(); this.worn.splice(this.worn.lastIndexOf(k), 1); this.taken.delete(m.userData.spot); this.knock(-0.7); return k; }
  knock(v = 1) { this.kv += v * 5; }
  screen(n, t = 0) { if (this.id !== 'blip') return; const s = Math.floor(t * 8); if (n === this.shown && s === this.step) return; this.shown = n; this.step = s; this.av.mask = n ? { key: `${n}${s}`, draw: (g) => SCREENS[n](g, s / 8) } : null; }
  /** Everybody waits in his own way. */
  rest(p, t = this.t) {
    if (!this.id) return p; this.waits = true; const long = this.idle;
    if (this.id === 'flump') { const u = t % 5.2; if (u > 3.4) { p[0] = 0.62; p[1] = 0.6; p[2] = 0; p[3] = 0.25 * Math.sin(t * 11); p[4] = 0.97; p[5] = 0.1; p[32] = 2; } p[29] = 0.12; this.av.look3 = u > 3.2 ? 0.9 : 0; }
    if (this.id === 'pardon') { p[0] = 0.55; p[1] = -0.8; p[2] = 0.2; p[3] = -0.9; p[4] = 0.05; p[5] = 0.55; p[31] = 0; p[29] = Math.max(0, Math.sin(t * 1.3) - 0.72) * -1.2; }
    if (this.id === 'dozy') { const k = cl((long - 1.2) / 2.6); this.doze = Math.max(this.doze, k); this.bubble = Math.max(this.bubble, k > 0.7 ? 0.18 + 0.06 * Math.sin(t * 2.2) : 0); p[29] = -0.3 * k; p[24] = 0.1 * Math.sin(t * 0.9) * k; if (k > 0.55) this.av.setFace('sleep', 0.12); }
    if (this.id === 'clonk') { const free = !this.av.arms[0].hand.children.some((o) => o.isGroup); this.holds = free; if (free) { const a = Math.sin(t * 13) * Math.max(0, Math.sin(t * 1.4)); p[0] = 0.7; p[1] = -0.2; p[2] = 0.5; p[3] = 0.4 + 0.25 * a; p[4] = 0.7; p[5] = 0.5; p[32] = 1; } this.av.look3 = 0.7 * Math.sin(t * 0.8); }
    if (this.id === 'blip' && long > 2.4) this.saver = true;
    if (this.id === 'copycat') p[27] = 0.24 * Math.sin(t * 0.9);
    return p;
  }
  /** Once per picture, right after the figure has moved (Avatar.update calls it). */
  update(dt) {
    const { av, id } = this, k = (r) => 1 - Math.exp(-dt * r), n = Math.ceil(dt / 0.02); this.t += dt; this.idle = this.waits ? this.idle + dt : 0; for (let i = 0; i < n; i++) { this.kv += (-260 * this.ka - 13 * this.kv) * dt / n; this.ka = cl(this.ka + this.kv * dt / n, -0.5, 0.5); }
    const P = this.prop; if (P) {
      if (id === 'flump') P.rotation.set(cl(0.1 + av.lag.y * 0.5, -0.4, 0.6), 0, -av.lag.x * 0.5 + 0.1 * Math.sin(this.t * 2.6)); // the whistle swings
      else if (id === 'copycat') { this.neck += ((this.collar && !this.front ? 1 : 0) - this.neck) * k(12); this.front = false; /* front: a gag needs it in front of him in this picture */ const q = this.neck, b = 1 - q, B = av.big; P.position.set(0, (1.39 + 0.36 * B) * b + 1.42 * q + 0.03 * b * Math.sin(this.t * 2.1), (0.27 + 0.35 * B) * b); P.rotation.set(1.45 * q, 0, 0.05 * b * Math.sin(this.t * 1.3) + this.ka * 0.5); P.scale.setScalar((1 - 0.28 * q) * (1 + (0.12 * this.vain + (B - 1) * 0.6) * b)); }
      else { P.rotation.set(this.ka * 0.35, 0, this.ka); P.scale.setScalar(1 + (id === 'clonk' ? 0.35 : 0.12) * this.vain); }
    }
    if (this.ears) {
      const e = Math.max(this.doze, this.vain * 0.35 * (this.doze < 0 ? 0 : 1)); this.ear += (e - this.ear) * k(this.doze < 0 ? 40 : 11); this.ears.forEach((o, i) => { const s = i ? -1 : 1, d = this.ear; o.e.z = d < 0 ? o.z * (1 + d * 0.6) : o.z + s * 1.9 * d; o.e.x = o.x + 0.35 * Math.max(0, d); });
      this.ears.forEach((o, i) => { const w = this.wag[i]; if (!av.own) w.on = false; if (w.on) { o.e.z = i ? -w.a : w.a; o.e.x = o.x; } o.e.g.scale.y = w.on ? w.long : 1; });
      this.bub += (this.bubble - this.bub) * k(this.bubble > this.bub ? 9 : 60); const b = this.bub, q = b * (1 + 0.05 * Math.sin(this.t * 5.4)); this.pop.visible = b > 0.012; if (this.pop.visible) { this.pop.material.uniforms.w.value = Math.sqrt(1 - (1 - Math.min(0.3, 0.03 / b)) ** 2); this.pop.scale.set(q, q * (1 + 0.05 * Math.sin(this.t * 4.1)), q); this.pop.position.set(0.1, 0.22 - b * 0.45, 0.42 + b * 0.7); } if (this.waits || !av.own) { this.doze = 0; this.bubble = 0; } // said again in every picture, by rest() or by a gag
    }
    if (this.aerials) { this.aerials.forEach((o, i) => { o.e.z = o.z + (i ? -1 : 1) * 0.85 * this.vain; }); if (!av.own) this.screen(this.saver ? 'saver' : '', this.t); this.saver = false; }
    if (this.cable) this.trail();
    if (this.spoon) { this.spoon.visible = !!this.holds; this.holds = false; }
    this.waits = false;
  }
  /** The plug on the end of Blip's cable follows him on the floor. */
  trail() {
    const r = this.av.root, w = this.tmp, s = r.scale.x || 1; if (!this.lies) this.lies = r.localToWorld(V(0.5, 0, -1.25)); const l = this.lies; r.getWorldPosition(w); const dx = l.x - w.x, dz = l.z - w.z, d = Math.hypot(dx, dz), most = 1.35 * s; if (d > most * 3) l.set(w.x + most * 0.4, 0, w.z - most * 0.9); else if (d > most) { l.x = w.x + dx * most / d; l.z = w.z + dz * most / d; }
    const p = this.lo.set(l.x, 0.11 * s, l.z); r.worldToLocal(p); this.mid.set(p.x * 0.35, Math.min(0.9, p.y * 0.8 + 0.05), p.z * 0.45); if (d > most * 0.86) this.mid.lerp(w.lerpVectors(this.back, p, 0.5), cl((d / most - 0.86) * 8)); /* pulled tight it is a straight line */ this.cable.update(this.back, this.mid, p); this.plug.position.copy(p); this.plug.rotation.y = Math.atan2(-p.x, -p.z);
  }
  /** He goes home: everything he had on is taken off and thrown away. */
  dispose() { for (const o of [...this.extra, ...this.on]) { o.removeFromParent(); o.traverse((m) => { if (m.isMesh && !m.userData.hull && !m.userData.shared) m.geometry.dispose(); if (m.userData.own) m.material.dispose(); }); } this.cable?.mesh.material.dispose(); this.wet.forEach((m) => m.dispose()); if (this.av.extra === this) { this.av.extra = null; this.av.mask = null; } Object.assign(this, { on: [], extra: [], wet: [], worn: [], prop: null, ears: null, cable: null, aerials: null, spoon: null }); }
}
/** The gold cup, only there while a gag needs it: 1 high, standing on its foot, hollow, with two ears and a star. */
export const cup = () => lump([[lathe([[0.01, 0.02], [0.2, 0.02], [0.25, 0], [0.26, 0.05], [0.14, 0.1], [0.07, 0.14], [0.17, 0.2], [0.33, 0.3], [0.41, 0.52], [0.43, 0.8], [0.44, 0.97], [0.45, 1]], 36), GOLD], [lathe([[0.43, 1], [0.39, 0.62], [0.32, 0.38], [0.18, 0.27], [0.01, 0.25]], 36), '#c98a10'], [shape(Array.from({ length: 10 }, (_, i) => [Math.sin(i * 0.6283) * (i % 2 ? 0.07 : 0.16), Math.cos(i * 0.6283) * (i % 2 ? 0.07 : 0.16)]), 0.05, 0.012), PAPER, 0, 0.64, 0.42], ...[-1, 1].map((x) => [tor(0.16, 0.042, 26).scale(0.85, 1.15, 1), GOLD, x * 0.5, 0.66, 0])]);
export { bubble };
