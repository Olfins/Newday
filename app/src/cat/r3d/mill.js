// Le moulin : il fait travailler la forge (forge.js) dans d'autres fils que celui de la page : les meubles et le chat se
// fabriquent pendant que l'app reste vive. Ce qui est prêt attend ici qu'on s'en serve. Si le navigateur ne le permet pas
// (ou ne répond pas), le travail se fait sur place, comme avant.
import { FORGE } from './forge.js';

const PATIENCE = 2500, REST = 25000; // (ms) : le temps qu'on laisse à un fil pour naître ; au repos, il s'en va
const local = (kind, args) => FORGE[kind](...args);
let pool = null, dead = typeof Worker === 'undefined', count = 0, resting = 0;
const ready = new Map(), going = new Map(); // par nom : ce qui est prêt ; ce qui se fait

function hands() {
  if (dead) return null; if (pool) return pool;
  try {
    pool = Array.from({ length: (navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1 }, () => {
      const w = new Worker(new URL('./forge.worker.js', window.location.href)), me = { w, load: 0, jobs: new Map(), up: false };
      w.onmessage = (e) => { const { up, n, r, err } = e.data; if (up) { me.up = true; return; } const j = me.jobs.get(n); if (!j) return; me.jobs.delete(n); me.load -= j.cost; if (err) j.here(); else j.ok(r); rest(); };
      w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); giveUp(); };
      setTimeout(() => { if (!me.up && pool && pool.includes(me)) giveUp(); }, PATIENCE);
      return me;
    });
  } catch (e) { giveUp(); }
  return pool;
}
// Un fil ne répond pas : plus jamais, et ce qu'on attendait de lui se fait ici.
function giveUp() { if (dead) return; dead = true; const was = pool || []; pool = null; for (const p of was) { for (const j of p.jobs.values()) j.here(); p.jobs.clear(); p.w.terminate(); } }
function rest() { clearTimeout(resting); resting = setTimeout(() => { if (pool && !going.size) { for (const p of pool) p.w.terminate(); pool = null; } }, REST); }

// Demander un meuble ('piece', [id]), un décor, un tapis ('rug', [son motif]), un chat ('cat', [look, weight, wear, finesse, étape]) : une promesse, tenue quand il est prêt.
export function ask(kind, name, args) {
  if (ready.has(name)) return Promise.resolve(); if (going.has(name)) return going.get(name);
  const H = hands(), p = new Promise((ok) => {
    // (sur place : chacun à son tour, pour laisser respirer la page)
    const here = () => setTimeout(() => ok(local(kind, args)), 0); if (!H) { here(); return; }
    const w = H.reduce((a, b) => (b.load < a.load ? b : a)), n = ++count, cost = kind === 'cat' ? 6 : 1; w.load += cost; w.jobs.set(n, { ok, here, cost }); w.w.postMessage({ n, kind, args });
  }).then((r) => { going.delete(name); ready.set(name, r); });
  going.set(name, p); return p;
}
// Prendre ce qui est prêt (une seule fois), ou rien.
export function take(name) { const r = ready.get(name); ready.delete(name); return r || null; }
export const has = (name) => ready.has(name), peek = (name) => ready.get(name) || null; // (peek : le regarder sans le prendre)
export const catName = ({ look, weight, wear, stage }) => 'cat ' + JSON.stringify([look, weight || 0, wear || null, stage ?? 3]);
// (also : l'autre chat, en visite : celui-là non plus ne se perd pas)
export const askCat = (who, also) => { const { look, weight = 0, wear = null, stage = null } = who, name = catName(who), keep = also && catName(also); for (const k of ready.keys()) if (k.startsWith('cat ') && k !== name && k !== keep) ready.delete(k); return ask('cat', name, [look, weight, wear, {}, stage]); };
export const askPiece = (id) => ask('piece', id, [id]);
export const decorName = (name, args) => 'decor ' + name + args.join();
export const askDecor = (name, ...args) => ask('decor', decorName(name, args), [name, ...args]);
export const rugName = (kind) => 'rug ' + kind, askRug = (kind) => ask('rug', rugName(kind), [kind]);
export const askBrush = () => ask('brush', 'brush', []);
