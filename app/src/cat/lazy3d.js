// La 3D (three.js et r3d/) est dans un morceau à part, qui n'arrive que quand on en a besoin : pour une pièce (Room.web.js) ou
// pour le chat sur les autres écrans (Cat.web.js). Ici : savoir si l'appareil sait la faire, et la faire venir.
let mod = null, coming = null, broken = false, gpu = null, touched = 0;
export const load = () => (mod ? Promise.resolve(mod) : coming || (coming = import('./r3d/host').then((m) => { mod = m; return m; }, (e) => { coming = null; throw e; })));
export const here = () => mod; // le morceau, s'il est déjà là
// Faire venir un morceau (get), même sans internet : on le redemande toutes les cinq secondes, et dès que la connexion revient.
// got(m) : le voilà ; lost(oui) : il manque, ou il ne manque plus. Rend de quoi ne plus l'attendre.
export function insist(get, got, lost = () => {}) {
  let done = false, wait = 0; const stop = () => { done = true; clearTimeout(wait); window.removeEventListener('online', ask); };
  function ask() { clearTimeout(wait); get().then((m) => { if (done) return; stop(); lost(false); got(m); }, () => { if (done) return; lost(true); clearTimeout(wait); wait = setTimeout(ask, 5000); }); }
  window.addEventListener('online', ask); ask(); return stop;
}
// Une vraie carte graphique ? (une 3D calculée par le processeur serait trop lente : les images font mieux)
export const has3D = () => { if (gpu == null) { try { const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }), x = g && g.getExtension('WEBGL_lose_context'); gpu = !!g; if (x) x.loseContext(); } catch (e) { gpu = false; } } return gpu && !broken; };
export const giveUp = () => { broken = true; };
// Tenue quand la page est au calme : rien touché depuis une seconde, et le navigateur n'a rien d'autre à faire.
if (typeof window !== 'undefined' && window.addEventListener) for (const e of ['pointerdown', 'touchmove', 'wheel', 'keydown', 'scroll']) window.addEventListener(e, () => { touched = Date.now(); }, { passive: true, capture: true });
export const calm = () => new Promise((ok) => { const f = () => { if (Date.now() - touched < 1000 || document.hidden) setTimeout(f, 400); else if (typeof requestIdleCallback === 'function') requestIdleCallback((d) => (d.timeRemaining() > 8 ? ok() : setTimeout(f, 120))); else setTimeout(ok, 60); }; f(); });
