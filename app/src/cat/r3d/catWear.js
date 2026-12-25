// Les vêtements du chat pour la carte graphique : la forme cousue par wear.js, et la matière de ses tissus (fabrics.js), un
// programme par famille.
import * as THREE from 'three';
import { fabricGLSL, FAMILIES, splitFabrics } from './fabrics.js';
import { COMMON, lightGLSL, PAINT, passes, REST } from './glsl.js';
import { glassMat } from './matter.js';

const VELVET = `if (k == 51 || k == 64 || k == 71 || k == 84) { float r = 1.0 - max(dot(n0, normalize(uEye - vP)), 0.0); alb *= 0.70 + 1.5 * r * r; } // le velours : sombre de face, clair sur ses bords
  `;
const deformed = (skinning) => `attribute vec4 aC, aM; uniform vec3 uRest; float lineK() { return aM.z > 0.25 && aM.z < 0.4 ? 0.0 : 1.0; }${skinning.replace('void deform(', 'void skinOf(')}
void deform(inout vec3 p, inout vec3 n) { skinOf(p, n); ${REST} }`;
// La matière d'une famille de tissus. U : les réglages du chat (ses os, la lumière) ; skinning : comment sa peau suit ses os (catMesh.js).
export const fabricMat = (f, U, skinning) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: `${COMMON}${deformed(skinning)}
attribute vec2 aUv; attribute vec4 aP, aZ; varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM, vK, vZ; varying vec2 vU;
void main() { vec3 p = position, n = normal; deform(p, n); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vO = position; vNo = normal; vC = aC; vM = aM; vK = aP; vZ = aZ; vU = aUv; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `${COMMON}${lightGLSL()}${PAINT}${fabricGLSL(f)}
varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM, vK, vZ; varying vec2 vU;
void main() {
  vec3 n0 = normalize(vN); vec4 b = brush(vO, vNo, 0.0125), c = brush(vO + 37.0, vNo, 0.034);
  float fz = vM.x, gl = vM.y; int k = int(vK.a * 255.0 + 0.5); vec2 h = vec2(0.0), q = vU; vec3 alb = lin(vC.rgb);
  if (k > 0) cloth(k, vO, normalize(vNo), vZ, lin(vK.rgb), alb, h, q, gl);
  ${FAMILIES[f].includes(51) ? VELVET : ''}alb *= 1.0 + (0.32 * b.r + 0.16 * c.r + 0.20 * b.a) * mix(0.7, 1.0, fz); alb *= mix(0.42, 1.0, smoothstep(0.0, 0.075, vZ.z)); // le bord de l'ourlet, comme un trait
  Surf s; s.alb = alb; s.Ng = n0; s.N = normalize(relief(n0, vP, q, h) + vec3(b.g, b.b, -b.g) * mix(0.14, 0.32, fz) + vec3(c.b, 0.0, c.g) * 0.10);
  s.wrap = 0.10 + 0.16 * fz; s.fuzz = fz; s.gloss = gl; s.metal = step(0.6, gl); s.emi = vec3(0.0); s.thin = 0.0; s.thinC = vec3(0.0);
  gl_FragColor = toScreen(lit(vP, s), 1.0);
}` });

// geo : clothes().geo ; U, skinning : comme plus haut.
export function makeWear(geo, U, skinning) {
  const D = deformed(skinning), P = passes(D), mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, ...o }), { idx, groups } = splitFabrics(geo.idx, geo.pat);
  const geoOf = (g) => { const b = new THREE.BufferGeometry(), put = (n, a, s, u) => b.setAttribute(n, new THREE.BufferAttribute(a, s, u)); put('position', g.pos, 3); put('normal', g.nor, 3); put('aC', g.col, 4, true); put('aM', g.mat, 4, true); put('aUv', g.uv, 2); put('aP', g.pat, 4, true); put('aZ', g.zone, 4, true); put('aI', g.skI, 4, true); put('aW', g.skW, 4, true); b.setIndex(new THREE.BufferAttribute(g.idx, 1)); return b; };
  const all = geoOf({ ...geo, idx }), main = groups.map(({ f }) => fabricMat(f, U, skinning)); if (main.length > 1) groups.forEach((g, i) => all.addGroup(g.start, g.count, i));
  const line = mat(P.line.v, `${COMMON}${lightGLSL()}${PAINT}
varying vec3 vPw, vPo; void main() { vec3 e = 0.55 * (ambOf(vec3(0.0, 1.0, 0.0)) + ambOf(vec3(0.0, 0.0, 1.0))) + 0.25; gl_FragColor = toScreen(vec3(0.033, 0.0143, 0.0137) * e, 1.0); }`, { side: THREE.BackSide });
  const parts = [{ geo: all, mats: { main: main.length > 1 ? main : main[0], line, round: mat(P.round.v, P.round.f, { side: THREE.DoubleSide }), flat: mat(P.flat.v, P.flat.f, { side: THREE.DoubleSide }), depth: mat(P.depth.v, P.depth.f) } }];
  if (geo.glass) parts.push({ geo: geoOf(geo.glass), mats: { main: glassMat(U, D) }, order: 21 });
  return parts;
}
