// Les post-it du tableau, dans la pièce en volume. Posés, ils ne font qu'un seul morceau, refait seulement quand les tâches changent ;
// celui qui arrive se colle avec un petit rebond, celui qu'on a coché se décolle et tombe en tournant (les deux à la fois, une fois).
import * as THREE from 'three';
import { changesOf, MODELS, spotOf } from '../board.js';
import { note, NOTE_ART, notePaint, notes as all } from './boards.js';
import { builder } from './geo.js';
import { drawn, makePiece } from './matter.js';

const FEW = 6, COME = 0.5, FALL = 1.15; // plus de six d'un coup : les autres changent sans bouger
export function createNotes(st, shared) {
  let k = null, list = null, mine = null, todo = null, still = null, moves = [], pics = [], at = null, dirty = false;
  const M = new THREE.Matrix4(), A = new THREE.Matrix4(), B = new THREE.Matrix4();
  const build = (fn, pic) => { const g = builder(); fn(g); const m = makePiece(g.out(), shared, { line: 0.5, lift: 0, pic }), o = { parts: [m], ...m }; st.add(o); o.node.matrixAutoUpdate = false; return o; };
  const burn = (o) => { if (!o) return; st.remove(o); o.geo.dispose(); Object.values(o.mats).forEach((x) => x.dispose()); };
  const stick = (o) => { o.node.matrix.copy(A); o.node.matrixWorldNeedsUpdate = true; };
  function clear() { burn(still); still = null; for (const m of moves) burn(m.o); moves = []; for (const p of pics) p.dispose(); pics = []; }
  function rest() { burn(still); still = build((g) => all(g, k, list), pics.at(-1)); stick(still); for (const m of moves) burn(m.o); moves = []; for (const p of pics.splice(0, pics.length - 1)) p.dispose(); }
  function make() {
    dirty = false; const { come, gone } = todo || { come: [], gone: [] }, old = pics.at(-1); todo = null;
    if (!old || come.length + gone.length === 0) { const p = drawn(...NOTE_ART, notePaint(list)); clear(); pics = [p]; rest(); return; }
    for (const m of moves) burn(m.o); moves = [];
    pics.push(drawn(...NOTE_ART, notePaint(list))); const up = new Set(come.slice(0, FEW).map((n) => n.id)), left = list.filter((n) => !up.has(n.id)); burn(still); still = left.length ? build((g) => all(g, k, left), pics.at(-1)) : null; if (still) stick(still);
    const go = (n, pic, fall) => { const [x, y] = spotOf(k, n); moves.push({ o: build((g) => note(g, k, n), pic), x, y, n, fall, t: 0 }); };
    gone.slice(0, FEW).forEach((n) => go(n, old, true)); for (const n of list) if (up.has(n.id)) go(n, pics.at(-1), false);
  }
  return {
    // Les post-it à montrer. own : ceux de la personne (ce qui a changé depuis la dernière fois bouge) ; sinon, ceux d'un ami.
    set(next, { own = true, calm = false } = {}) {
      if (JSON.stringify(next) === JSON.stringify(list)) { if (own) mine = next; return false; }
      todo = own && mine && !calm ? changesOf(mine, next) : null; list = next; if (own) mine = next; dirty = true; return true;
    },
    // Où est le tableau : { k (son modèle), x, y, z, a }, ou null. À appeler à chaque image.
    place(q) {
      if (!q || !list) { if (k || still) { clear(); k = null; dirty = true; } return; }
      if (q.k !== k) { k = q.k; clear(); todo = null; dirty = true; }
      const s = [q.x, q.y, q.z, q.a].join(); if (s !== at || dirty) { at = s; A.makeRotationY(q.a).setPosition(q.x, q.y, q.z); if (dirty) make(); else if (still) stick(still); }
    },
    step(dt) {
      if (!moves.length) return; let on = false;
      for (const m of moves) {
        m.t += dt; const { n, t } = m; let x = m.x, y = m.y, z = MODELS[k].z, r = (n.tilt * Math.PI) / 180, s = 1, tip = 0;
        if (m.fall) { const side = n.pen % 2 ? 1 : -1, peel = Math.min(1, t / 0.16), f = Math.max(0, t - 0.16); tip = -0.55 * peel + 0.5 * Math.sin(f * 9); y -= (4.6 * f * f) / (f + 0.3); x += side * 0.3 * Math.sin(f * 6.5); z += 0.1 * peel + 0.55 * f; r += side * 3.4 * f; s = Math.max(0, Math.min(1, (FALL - t) / 0.3, (A.elements[13] + y - 0.1) / 0.4)); if (t < FALL) on = true; } // (il volette comme une feuille, et s'efface avant d'atteindre les meubles)
        else { const q = Math.min(1, t / COME), e = 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2; z += 0.5 * (1 - Math.min(1, q * 2.2)); s = Math.max(0.05, 0.4 + 0.6 * e); if (q < 1) on = true; } // (il arrive, dépasse un peu, puis se pose)
        M.makeTranslation(x, y, z).multiply(B.makeRotationZ(r)).multiply(B.makeRotationX(tip)).multiply(B.makeScale(s || 1e-4, s || 1e-4, s || 1e-4)).premultiply(A); m.o.node.matrix.copy(M); m.o.node.matrixWorldNeedsUpdate = true;
      }
      if (!on) rest();
    },
    settle() { if (moves.length) rest(); todo = null; }, // (une autre pièce prend la toile : rien ne reste en l'air)
    busy: () => moves.length > 0 || (dirty && !!k), dispose: clear,
  };
}
