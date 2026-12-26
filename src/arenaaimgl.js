// Everything of the circle that moves is drawn here, in the last pass of the world and not by the page: one mesh of at most 32 flat pieces, cut from one sheet that is painted once.
// For a phone that is far cheaper than a dozen page elements which change in every picture. Points of the page, like in CSS; nothing is allocated per picture.
import * as THREE from 'three';
import { pane } from './gentle.js';

const MOST = 32, W = 1024, H = 512, F = 16;
/** name: [x, y, w, h on the sheet, viewBox] */
const at = {}, cell = (n, x, y, w, h, vb, body) => { at[n] = { u: x / W, v: y / H, U: (x + w) / W, V: (y + h) / H, vb, body, x, y, w, h }; };
let img = null, sheet = null;
/** The sheet is one picture; `parts` are the drawings by name: [column, row, wide, high, viewBox, what is in it], in fields of 64 points. */
export function cut(parts) { for (const [n, [x, y, w, h, vb, body]] of Object.entries(parts)) cell(n, x * 64, y * 64, w * 64, h * 64, vb, body); }
const pic = (body, w, h) => { const i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)}`; return i.decode().then(() => i); };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const paint = () => { if (sheet) return sheet; const c = canvas(W, H); sheet = tex(c); pic(Object.values(at).map((q) => `<svg x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" viewBox="${q.vb.join(' ')}" preserveAspectRatio="none">${q.body}</svg>`).join(''), W, H).then((i) => { c.getContext('2d').drawImage(i, 0, 0); sheet.needsUpdate = true; }, () => {}); return sheet; };

const rgb = {}; export const hex = (c) => (rgb[c] ||= new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace).toArray());

export class Marks {
  constructor(world) {
    this.world = world; this.n = 0; const g = this.geo = new THREE.BufferGeometry(), a = this.a = new Float32Array(MOST * 4 * F), b = this.b = new THREE.InterleavedBuffer(a, F).setUsage(THREE.DynamicDrawUsage), put = (n, s, o) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, s, o)); put('position', 3, 0); put('q', 4, 3); put('c', 4, 7); put('arc', 2, 11); g.setIndex(Array.from({ length: MOST }, (_, i) => [0, 1, 2, 2, 1, 3].map((k) => k + i * 4)).flat());
    this.face = tex(this.fc = canvas(128, 128)); this.icons = new Map(); this.want = '';
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: paint() }, f: { value: this.face } },
      vertexShader: 'attribute vec4 q,c;attribute vec2 arc;varying vec4 vq,vc;varying vec2 va;void main(){vq=q;vc=c;va=arc;gl_Position=vec4(position.xy,0.,1.);}',
      /* z of the place on the sheet above 1: the picture of a message. arc: only this part of a ring, from the top round to the right */
      fragmentShader: 'uniform sampler2D t,f;varying vec4 vq,vc;varying vec2 va;void main(){vec4 k=vq.x>1.5?texture2D(f,vq.xy-vec2(2.,0.)):texture2D(t,vq.xy);if(va.y<1.){float a=fract(atan(vq.z,-vq.w)/6.2831853+1.);k*=step(va.x,a)*step(a,va.y);}gl_FragColor=vec4(k.rgb*vc.rgb,k.a)*vc.a;}' });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.visible = false; world.qs.add(this.mesh);
  }
  start() { this.n = 0; }
  /** One piece. x, y: where its own point (px, py of its viewBox) lies on the page, k: points per unit, turned by r, stretched by sx, sy, colour c on what is white, a: how solid, from..to: only that part of a ring. */
  add(name, x, y, k, r, sx, sy, c, a = 1, px = 20, py = 20, from = 0, to = 1) {
    if (this.n >= MOST || a <= 0) return; const q = name === 'say' ? SAY : at[name], [vx, vy, vw, vh] = q.vb, C = hex(c), A = this.a, cs = Math.cos(r), sn = Math.sin(r); let o = this.n++ * 4 * F;
    for (let i = 0; i < 4; i++, o += F) { const R = i & 1, D = i >> 1, X = (vx + R * vw - px) * k * sx, Y = (vy + D * vh - py) * k * sy; A[o] = (x + X * cs - Y * sn) / pane.w * 2 - 1; A[o + 1] = 1 - (y + X * sn + Y * cs) / pane.h * 2; A[o + 3] = R ? q.U : q.u; A[o + 4] = D ? q.V : q.v; A[o + 5] = R - 0.5; A[o + 6] = D - 0.5; A[o + 7] = C[0]; A[o + 8] = C[1]; A[o + 9] = C[2]; A[o + 10] = a; A[o + 11] = from; A[o + 12] = to; }
  }
  /** A corner of the circle: turned to its place, then stretched along its own middle (that makes the star), its bend at x, y. */
  corner(x, y, r, sx, sy, c) {
    if (this.n >= MOST) return; const q = at.corner, [vx, vy, vw, vh] = q.vb, C = hex(c), A = this.a, cs = Math.cos(r), sn = Math.sin(r), h = Math.SQRT1_2; let o = this.n++ * 4 * F;
    for (let i = 0; i < 4; i++, o += F) { const R = i & 1, D = i >> 1, a = vx + R * vw - 3, b = vy + D * vh - 3, X = (a + b) * h * sx, Y = (b - a) * h * sy; A[o] = (x + X * cs - Y * sn) / pane.w * 2 - 1; A[o + 1] = 1 - (y + X * sn + Y * cs) / pane.h * 2; A[o + 3] = R ? q.U : q.u; A[o + 4] = D ? q.V : q.v; A[o + 5] = A[o + 6] = 0; A[o + 7] = C[0]; A[o + 8] = C[1]; A[o + 9] = C[2]; A[o + 10] = 1; A[o + 11] = 0; A[o + 12] = 1; }
  }
  end() { this.mesh.visible = this.n > 0; this.geo.setDrawRange(0, this.n * 6); this.b.needsUpdate = true; }
  /** The picture of a message: a drawing as text, or an element (svg, canvas, img). */
  icon(p) {
    const s = p?.getContext || p?.decode ? p : typeof p === 'string' ? p : p?.outerHTML || '', g = this.fc.getContext('2d'), put = (i) => { if (this.want !== s) return; g.clearRect(0, 0, 128, 128); if (i) g.drawImage(i, 4, 4, 120, 120); this.face.needsUpdate = true; }; this.want = s; if (typeof s !== 'string') return put(s); const had = this.icons.get(s); if (had) return put(had); put(null);
    pic(s.replace(/<svg/, '<svg width="120" height="120"').replace(/var\(--[\w-]+, *([^)]+)\)/g, '$1').replaceAll('var(--ink)', '#1a1220'), 120, 120).then((i) => { this.icons.set(s, i); put(i); }, () => {});
  }
  dispose() { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.face.dispose(); }
}
const SAY = { u: 2, v: 0, U: 3, V: 1, vb: [-1.33, -1.33, 42.66, 42.66] };
