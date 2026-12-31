// Un tapis prêt à poser dans la scène : son volume, sa laine, et sa trace pour celui qu'on met par-dessus. Ce qui se calcule
// (weaveRug, rugPaint.js) vient du moulin, ou se fait sur place.
import * as THREE from 'three';
import { makeRug } from './matter.js';
import { rugTexture, texture } from './paper.js';
import { weaveRug } from './rugPaint.js';

// Combien la lumière creuse chaque matière.
const RELIEF = { tisse: 0, plat: 0.5, ras: 0.3, sculpte: 1.5, jute: 0.8, sisal: 0.55, long: 0.7 };
export function rug3D(kind, shared, made = weaveRug(kind)) {
  const { volume: v, paint, mat } = made, tex = paint ? texture(paint) : rugTexture(kind), t = v.trace, trace = new THREE.DataTexture(t.data, t.width, t.height, THREE.RedFormat);
  trace.minFilter = trace.magFilter = THREE.LinearFilter; trace.needsUpdate = true;
  const m = makeRug(v, shared, tex, { relief: RELIEF[mat], long: mat === 'long', px: paint ? [1 / paint.width, 1 / paint.height] : [0, 0] });
  return { parts: [m], ...m, kind, tex, trace, size: [t.w, t.d], thick: v.thick };
}
// Sur quels tapis il est posé : beneath : [{ r (rug3D), x, z, a }], de celui du dessous à celui du dessus.
export function restOn(r, beneath) {
  const l = beneath.slice(-3); r.u.uUn.value = l.length;
  l.forEach(({ r: o, x, z, a }, i) => { r.u.uQ.value[i].set(x, z, Math.cos(a), Math.sin(a)); r.u.uS.value[i].set(1 / o.size[0], 1 / o.size[1], o.thick, 0); r.u['uT' + i].value = o.trace; });
}
export const freeRug = (r) => { r.tex.dispose(); r.trace.dispose(); };
