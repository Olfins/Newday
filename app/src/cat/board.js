// Le tableau de tâches : ses modèles, et ses post-it (un par tâche à faire). Module pur, testé dans scripts/board.test.mjs.
//
// Données : s.lib.board = { k, at: [mur, u, v] } : le modèle et sa place, à part de la pièce (s.lib.free : un appareil resté sur
// l'ancienne version réécrit celle-ci sans ce qu'il ne connaît pas). Sans at, il est rangé ; { no: 1 } : on n'en veut pas.
// Les post-it viennent des tâches (s.t) : rien d'autre n'est enregistré. La case de chacun reste sur l'appareil (useNotes.js).

// w × h : sa taille au mur ; at : sa place de départ (le mur, u, v) ; low : il ne descend pas plus bas (les meubles sont devant) ;
// paw : où est la petite patte quand il n'y a plus rien à faire ; notes : où tiennent les post-it (le milieu de la grille, l'écart entre deux cases) ; z : leur distance au mur ; hold : ce qui les tient.
export const MODELS = {
  liege: { paw: [-0.72, 0.34], w: 2.8, h: 2, at: ['b', -4.72, 5.4], low: 2.8, notes: { x: 0, y: 0.02, dx: 0.64, dy: 0.59 }, z: 0.125, hold: 'punaise' },
  blanc: { w: 3, h: 2.1, at: ['b', -4.72, 5.4], low: 2.8, notes: { x: 0, y: 0.13, dx: 0.68, dy: 0.58 }, z: 0.128, hold: 'aimant' },
};
export const isBoard = (id) => typeof id === 'string' && id.startsWith('board:') && Object.hasOwn(MODELS, id.slice(6));
// Le tableau de cette personne : { k, at } ou null.
export function boardOf(S) {
  const b = S && S.lib && S.lib.board; if (!b || !Object.hasOwn(MODELS, b.k || '')) return null;
  const q = b.at, ok = Array.isArray(q) && ['l', 'b', 'r'].includes(q[0]) && Number.isFinite(q[1]) && Number.isFinite(q[2]);
  return { k: b.k, at: ok ? q : null };
}
// Lui a-t-on déjà proposé un tableau ?
export const asked = (S) => !!(S && S.lib && S.lib.board);

// ---- Les post-it ----
export const COLS = 4, ROWS = 3, MAX = COLS * ROWS, SIDE = 0.5; // (SIDE : le côté d'un post-it, en unités de la pièce)
export const PAPERS = ['#F7DF83', '#F6BE95', '#F0ABB6', '#BBD2A4', '#A9CFE4', '#CBB8E0']; // beurre, pêche, rose, sauge, ciel, lilas
// Un nombre tiré de l'identifiant d'une tâche : toujours le même pour elle.
export function hash(id) { let h = 2166136261; for (const c of String(id)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; }
// Sa couleur, son angle (en degrés), son petit décalage, son écriture : ils viennent d'elle, pas de son rang dans la liste.
export function paperOf(id) { const h = hash(id), at = (k) => ((h >>> k) & 31) / 31 - 0.5; return { paper: h % PAPERS.length, tilt: Math.round(at(3) * 130) / 10, dx: at(8) * 0.08, dy: at(13) * 0.06, pen: (h >>> 18) % 4 }; }
// La case de chaque tâche, de 0 à 11. was : les cases d'avant (celles-là ne bougent pas) ; une nouvelle va dans celle que dit son
// identifiant, ou dans la libre suivante. Une tâche sans case attend dans le paquet.
export function slotsOf(ids, was = {}) {
  const out = {}, taken = new Set();
  for (const id of ids) { const s = was[id]; if (Number.isInteger(s) && s >= 0 && s < MAX && !taken.has(s)) { out[id] = s; taken.add(s); } }
  for (const id of ids) { if (id in out || taken.size >= MAX) continue; let s = hash(id) % MAX; while (taken.has(s)) s = (s + 5) % MAX; out[id] = s; taken.add(s); }
  return out;
}
export const openTasks = (S) => ((S && S.t) || []).filter((x) => x && !x.x);
// Les post-it à dessiner : [{ id, slot, paper, tilt, dx, dy, pen, more }] ; more : au-delà de douze, celui du coin est un paquet « +4 ».
export function notesOf(ids, slots) {
  const more = Math.max(0, ids.length - MAX);
  return ids.filter((id) => id in slots).map((id) => ({ id, slot: slots[id], ...paperOf(id), ...(more && slots[id] === MAX - 1 ? { more } : {}) })).sort((a, b) => a.slot - b.slot);
}
// Le milieu d'un post-it sur son tableau.
export function spotOf(k, n) { const g = MODELS[k].notes; return [g.x + ((n.slot % COLS) - (COLS - 1) / 2) * g.dx + n.dx, g.y + ((ROWS - 1) / 2 - Math.floor(n.slot / COLS)) * g.dy + n.dy]; }
// Ce qui a changé d'une fois à l'autre.
export function changesOf(was, now) { const a = new Set(was.map((n) => n.id)), b = new Set(now.map((n) => n.id)); return { come: now.filter((n) => !a.has(n.id)), gone: was.filter((n) => !b.has(n.id)) }; }
// Chez un ami, et sur les vignettes de la boutique : trois post-it pour faire joli, les mêmes pour tout le monde.
export const SAMPLE = notesOf(['a', 'b', 'c'], { a: 1, b: 4, c: 6 }).map((n, i) => ({ ...n, paper: [0, 4, 2][i], tilt: [-4, 5, 3][i] }));
