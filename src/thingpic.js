import * as THREE from 'three';
import { thing } from './things.js';
/** The twelve things as small pictures: the same models that stand in your home, photographed. Whoever is still missing is only a grey shape, with its eyes and inner lines a little lighter, because a plain black shape says too little about a rug or a kettle. */
const KEPT = new Map(), DARK = [74, 58, 84], PALE = [150, 132, 158];
/** A canvas of size x size. coat: 0 or 1. shape: only the grey shape. */
export function thingPic(W, g, { size = 200, coat = 0, shape = false } = {}) {
  const key = `${g}|${coat}|${shape}|${size}`; if (KEPT.has(key)) return copy(KEPT.get(key)); const o = thing(g, coat), turn = new THREE.Group(), root = new THREE.Group(); o.userData.play?.(0, true, 99); turn.add(o); turn.rotation.set(0.2, -0.32, 0); root.add(turn); root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(root), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = 3.05 / Math.max(s.x, s.y); turn.scale.setScalar(k); turn.position.set(-c.x * k, 1.32 - c.y * k, -c.z * k); const p = W.portrait({ root }, 'pose', size);
  if (shape) { const q = p.getContext('2d'), im = q.getImageData(0, 0, size, size), d = im.data; for (let i = 0; i < d.length; i += 4) { const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, u = l < 0.2 ? 0 : l > 0.86 ? 1 : 0.3; for (let j = 0; j < 3; j++) d[i + j] = DARK[j] + (PALE[j] - DARK[j]) * u; } q.putImageData(im, 0, 0); }
  KEPT.set(key, p); return copy(p);
}
const copy = (c) => { const o = document.createElement('canvas'); o.width = o.height = c.width; o.getContext('2d').drawImage(c, 0, 0); return o; };
