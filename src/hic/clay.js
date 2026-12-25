import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ink } from '../ink.js';
const dye = new THREE.Color();
/** One thing out of many round pieces, as one piece: [shape, colour, x, y, z]. */
export function clay(l) { const q = l.map(([g, c, x = 0, y = 0, z = 0]) => { g.translate(x, y, z); const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count, a = new Float32Array(n * 3); for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k); dye.set(c); for (let i = 0; i < n; i++) a.set([dye.r, dye.g, dye.b], i * 3); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); return o; }), g = mergeGeometries(q); q.forEach((o) => o.dispose()); return g; }
/** What it is painted with: the same as the lumps in town, so nothing new has to be prepared in the middle of a match. */
export const paint = () => ink('#fff', { key: 'lump', vertexColors: true });
/** And if it was never seen before, it is prepared while the match begins. */
export const warm = (h, o) => { h.W.compile?.([o])?.catch?.(() => {}); };
