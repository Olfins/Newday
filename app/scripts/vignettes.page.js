// La partie « navigateur » de vignettes.mjs : chaque article de la boutique, dessiné seul avec les mêmes formes, la même
// matière et la même lumière que dans la pièce en volume (src/cat/r3d/).
import * as THREE from 'three';
import '../src/cat/lands.js';
import { SAMPLE } from '../src/cat/board.js';
import { createEngine } from '../src/cat/engine.js';
import { isPic, PICS } from '../src/cat/free.js';
import { DUVETS, itemOf, TINTS, WALLS } from '../src/cat/home.js';
import { NOTE_ART, notePaint, notes } from '../src/cat/r3d/boards.js';
import { picFrame } from '../src/cat/r3d/decor.js';
import { builder } from '../src/cat/r3d/geo.js';
import { linOf } from '../src/cat/r3d/light.js';
import { drawn, makePiece } from '../src/cat/r3d/matter.js';
import { picTexture } from '../src/cat/r3d/paper.js';
import { ART, LIGHTS, SHAPES } from '../src/cat/r3d/pieces.js';
import { createRoom3D } from '../src/cat/r3d/room3d.js';
import { rug3D } from '../src/cat/r3d/rug3d.js';
import { createStage } from '../src/cat/r3d/stage.js';
import { SHEETS, SHOT_H, SHOT_W } from '../src/cat/sheets.js';

const K = 4, W = SHOT_W * K, H = SHOT_H * K, MOTIFS = { fleurs: 1, carreaux: 2, etoiles: 3 };
let st = null, room = null;
function stage() {
  if (st) return st; const cv = document.createElement('canvas'); st = createStage(cv, { alpha: true, keep: true }); st.cv = cv; st.shared.uBulb = { value: new THREE.Vector3() }; st.resize(W, H, 1);
  // une focale plus longue que dans la pièce : l'objet seul, sans déformation
  st.setLens(5.2, (5.2 * W) / H, 0); return st;
}
const duvetOf = (S, k) => { const d = DUVETS[k] || DUVETS.bleu; S.uDuv.value[0].set(...linOf(d.c)); S.uDuv.value[1].set(...linOf(d.m || '#F2E8D0')); S.uDuvK.value = MOTIFS[d.motif] || 0; };

const kindOf = (id) => (isPic(id) && !SHAPES[id] ? 'pic' : id.split(':')[0]), hung = (c) => c === 'pic' || c === 'mur' || c === 'board';
// Les trois post-it d'exemple d'un tableau de tâches.
const papers = (k, shared) => { const B = builder(); notes(B, k, SAMPLE); return makePiece(B.out(), shared, { line: 0.5, lift: 0, pic: drawn(...NOTE_ART, notePaint(SAMPLE)) }); };
// Un article, à une couleur : { cv, box } (la toile, et le rectangle dessiné).
function draw(id, o) {
  const s = stage(), c = kindOf(id), shared = s.shared, piece = o.piece || id; let m;
  if (c === 'rug') { m = rug3D(id.slice(4), shared); if (o.tint) m.u.uTint.value.set(...linOf(o.tint)); }
  else if (c === 'pic') { const p = PICS[id]; m = makePiece(picFrame(p.w, p.h, p.wood), shared, { pic: picTexture(id, p), line: 0.9 }); }
  else m = makePiece(SHAPES[piece](), shared, { tint: o.tint || '#8E3F36', line: /^(obj|floor|sol|mur|board):/.test(piece) ? 0.9 : 1.1, lift: hung(c) ? 0 : /^(obj|floor|sol):/.test(piece) ? 0.045 : 0.12, pic: ART[piece] ? drawn(...ART[piece]) : null, ...(LIGHTS[piece] ? { glowY: LIGHTS[piece].glowY } : {}) });
  duvetOf(shared, o.duvet); const L = LIGHTS[piece]; if (L) { const q = linOf(L.c); m.u.uGlow.value.set(q[0] * 0.75, q[1] * 0.8, q[2] * 0.88); }
  const obj = { parts: m.glass ? [m, m.glass] : c === 'board' ? [m, papers(id.slice(6), shared)] : [m], ...m }, n = s.add(obj), P = m.geo.attributes.position.array; let top = -9, low = 9, r = 0; for (let i = 0; i < P.length; i += 3) { top = Math.max(top, P[i + 1]); low = Math.min(low, P[i + 1]); r = Math.max(r, Math.hypot(P[i], P[i + 2])); }
  const mid = (top + low) / 2, size = Math.max(r * 2, (top - low) * 1.25), far = size * 3.5 + 1, dist = Math.min(far, 16.5), f = (5.2 * dist) / far; s.setLens(f, (f * W) / H, 0); n.position.set(0, 0, 0); n.rotation.y = o.yaw; s.setCam(0, mid + Math.sin(o.pitch) * dist, Math.cos(o.pitch) * dist, 0, mid, 0);
  s.setLight({ hour: 12.5, wall: '#7FA592', floor: '#A5713F', win: { u: 0, v: 2.75, w: 0.02, h: 0.02 }, lamps: [{ p: [-size * 0.75, mid + size * 1.0, size * 1.05], lin: [1, 0.92, 0.8], k: 2.1 * size * size * 0.55, up: 1.5, down: -1.5, side: 1, range: size * 5, on: true }] });
  s.render(0, true); s.render(0, true); s.remove(obj);
  const g = document.createElement('canvas'), q = g.getContext('2d', { willReadFrequently: true }); g.width = W; g.height = H; q.drawImage(s.cv, 0, 0); const d = q.getImageData(0, 0, W, H).data; let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { cv: g, box: [x0, y0, x1 + 2, y1 + 2] };
}
// Le mur : un coin de la vraie pièce, vide, avec sa fenêtre.
function wall(kind) {
  if (!room) { const cv = document.createElement('canvas'); room = { cv, R: createRoom3D(cv, { keep: true }), E: createEngine({ at: {}, wall: {}, win: { u: 1.2, v: 2.75 } }, {}) }; room.R.resize(560, 420, 3); room.R.setHour(12.5); room.R.setLamp('auto'); }
  return room;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// La feuille d'un article : toutes ses couleurs côte à côte (src/cat/sheets.js dit lesquelles, et dans quel ordre).
window.sheet = async (id) => {
  const { keys, kind } = SHEETS(id), out = document.createElement('canvas'), g = out.getContext('2d'), c = kindOf(id), it = itemOf(id); out.width = SHOT_W * keys.length; out.height = SHOT_H; g.imageSmoothingQuality = 'high'; const N = keys.length;
  if (c === 'wall') { const r = wall(id.slice(5)); r.R.setHome({ wall: id.slice(5), land: 'jardin' }); for (let i = 0; i < 3; i++) { r.R.frame(0.016, r.E, null, {}); await sleep(120); } r.R.frame(0.016, r.E, null, {}); g.drawImage(r.cv, 128 * 3, 22 * 3, 352 * 3, 264 * 3, 0, 0, SHOT_W, SHOT_H); return out.toDataURL('image/webp', 0.84); }
  const yaw = hung(c) ? 0.32 : c === 'rug' ? 0.42 : it && it.tall && c !== 'bed' ? 0.42 : 0.5, pitch = c === 'rug' ? 0.72 : hung(c) ? 0.06 : c === 'duvet' ? 0.5 : 0.34, set = kind === 'tint' ? TINTS[it.tints] : null;
  for (let i = 0; i < N; i++) {
    const o = { yaw, pitch, tint: set ? set[keys[i]].c : undefined, duvet: kind === 'duvet' ? keys[i] : c === 'duvet' ? id.slice(6) : 'bleu', ...(c === 'duvet' ? { piece: 'bed:futon' } : {}) }, { cv, box: [x0, y0, x1, y1] } = draw(id, o), bw = x1 - x0, bh = y1 - y0;
    // les petits restent un peu plus petits que les grands du même rayon
    const M = 13, big = { bed: 4.2, sofa: 3.9, table: 2.6, store: 3.9, floor: 4.0, sol: 4.0, obj: 1.5 }[c], own = it && it.w ? Math.max(it.w, (it.h || 0) * 1.1) : big, f = big ? Math.min(1, 0.72 + 0.28 * (own / big)) : 1, s = Math.min((SHOT_W - 2 * M) / bw, (SHOT_H - 2 * M) / bh) * f, w = bw * s, h = bh * s, X = i * SHOT_W + (SHOT_W - w) / 2, Y = (SHOT_H - h) / 2 + (hung(c) ? 0 : (SHOT_H - 2 * M - h) * 0.28);
    g.save(); g.beginPath(); g.rect(i * SHOT_W, 0, SHOT_W, SHOT_H); g.clip();
    if (!hung(c)) { const cy = Y + h - Math.min(h * 0.13, 16), ry = Math.min(17, w * 0.09), e = g.createRadialGradient(0, 0, 0, 0, 0, 1); e.addColorStop(0, 'rgba(6,16,12,.42)'); e.addColorStop(0.55, 'rgba(6,16,12,.26)'); e.addColorStop(1, 'rgba(6,16,12,0)'); g.save(); g.translate(X + w / 2, cy); g.scale(w * 0.6, ry * 1.5); g.fillStyle = e; g.fillRect(-1, -1, 2, 2); g.restore(); }
    g.drawImage(cv, x0, y0, bw, bh, X, Y, w, h); g.restore();
  }
  return out.toDataURL('image/webp', 0.84);
};
// Le dessin plat d'un article (scripts/plats.mjs) : vu comme dans la pièce, au milieu. { src, w, h, x, y } : sa taille et le coin en haut à
// gauche, en unités de la pièce, comptées depuis son pied (au mur : depuis le milieu de sa place).
window.flat = (id, a = 0, px = 170) => {
  const s = stage(), mur = hung(kindOf(id)), L = LIGHTS[id], m = makePiece(SHAPES[id](), s.shared, { line: 1.2, lift: 0, pic: ART[id] ? drawn(...ART[id]) : null, ...(L ? { glowY: L.glowY } : {}) }), obj = { parts: m.glass ? [m, m.glass] : [m], ...m }, n = s.add(obj);
  if (L) { const q = linOf(L.c), g = L.flame ? 0.75 : 0.35; m.u.uGlow.value.set(q[0] * g, q[1] * g, q[2] * g); }
  const P = m.geo.attributes.position.array; let top = -9, low = 9, r = 0; for (let i = 0; i < P.length; i += 3) { top = Math.max(top, P[i + 1]); low = Math.min(low, P[i + 1]); r = Math.max(r, Math.hypot(P[i], P[i + 2])); }
  const far = 16, up = mur ? 0 : 5.6 / 11.35, k = Math.hypot(1, up), cy = mur ? 0 : (top + low) / 2, F = (far * 0.94) / Math.max(r, ((top - low) / 2 + r * 0.45) * (W / H)); // (il remplit l'image)
  s.setLens(F, (F * W) / H, 0); n.position.set(0, 0, 0); n.rotation.y = a; s.setCam(0, cy + (far * up) / k, far / k, 0, cy, 0);
  const lit = 6; s.setLight({ hour: 12.5, wall: '#7FA592', floor: '#A5713F', win: { u: 0, v: 2.75, w: 0.02, h: 0.02 }, lamps: [{ p: [-3, 5, 5], lin: [1, 0.94, 0.84], k: lit, up: 1.5, down: -1.5, side: 1, range: 30, on: true }] });
  s.render(0, true); s.render(0, true); s.remove(obj); const one = (F * W) / 2 / far; // (pixels pour une unité, à cette distance)
  const g = document.createElement('canvas'), q = g.getContext('2d', { willReadFrequently: true }); g.width = W; g.height = H; q.drawImage(s.cv, 0, 0); const d = q.getImageData(0, 0, W, H).data; let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  const w = (x1 - x0) / one, h = (y1 - y0) / one, foot = H / 2 + (cy / k) * one, c = document.createElement('canvas'), z = c.getContext('2d'); c.width = Math.round(w * px); c.height = Math.round(h * px); z.imageSmoothingQuality = 'high'; z.drawImage(g, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
  return { src: c.toDataURL('image/webp', 0.82), w, h, x: (x0 - W / 2) / one, y: (y0 - foot) / one };
};
window.walls = Object.keys(WALLS); window.ready = true;
