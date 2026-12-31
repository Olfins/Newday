// La pièce en volume, une seule pour toute l'app : une toile, une carte graphique, des meubles déjà construits. Chaque
// pièce à l'écran (l'accueil, puis l'essayage par-dessus) la prend à son tour ; celle qui la laisse garde sa dernière
// image. Ce module et tout r3d/ ne se chargent que lorsqu'une pièce s'affiche (Room.web.js).
import * as mill from './mill.js';
import { createPace } from './pace.js';
import { SHAPES } from './pieces.js';
import { createRoom3D, PLANTS } from './room3d.js';
import { QUALITY } from './stage.js';

const FIN = 'newday.finesse'; // la finesse qui va bien à cet appareil, gardée d'une fois sur l'autre
const read = () => { try { const n = parseInt(localStorage.getItem(FIN), 10); return n >= 0 && n < QUALITY.length ? n : null; } catch (e) { return null; } };
const write = (n) => { try { localStorage.setItem(FIN, String(n)); } catch (e) { /* tant pis : on la retrouvera */ } };

let it = null, owner = null, falls = 0;

// Le premier appel fabrique la toile et la pièce ; les suivants rendent la même.
function open() {
  if (it) return it;
  const canvas = document.createElement('canvas'), slow = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3, level = read() ?? (slow ? 1 : 0);
  Object.assign(canvas.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', display: 'block', pointerEvents: 'none' });
  const R = createRoom3D(canvas, { hole: true, level, mill, brush: mill.take('brush') }), pace = createPace({ levels: QUALITY.length, level, set: (n) => { R.setLevel(n); write(n); } });
  // la carte graphique peut nous lâcher (l'app longtemps en arrière-plan, un pilote qui redémarre) : la pièce se couvre dans
  // l'image même (lost), puis on jette tout, une fois cette image à l'écran, et on refait
  const fall = () => { if (!it || it.canvas !== canvas) return; const who = owner; it = null; owner = null; falls++; canvas.remove(); painted(() => { try { R.dispose(); } catch (e) { /* rien à sauver */ } }); if (who && who.lost) who.lost(falls); };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fall(); });
  it = { R, canvas, pace, gl: canvas.getContext('webgl2'), fall };
  return it;
}
// Une fois la prochaine image à l'écran.
export const painted = (f) => requestAnimationFrame(() => setTimeout(f, 0));
// Nous a-t-elle lâchés ? La toile est déjà vide, et le navigateur ne le dit qu'un peu après : la pièce le demande à chaque image.
export const fell = () => { if (!it || !it.gl || !it.gl.isContextLost()) return false; it.fall(); return true; };

// me : { node (où poser la toile), paint() (redessiner tout de suite), left(image) (on lui prend la toile), lost(n) }
export function take(me) {
  const h = open(); if (owner === me) return h;
  if (owner) { const was = owner; owner = null; if (was.left) was.left(shot(was)); }
  owner = me; me.node.appendChild(h.canvas);
  return h;
}
export function leave(me) { if (owner !== me) return; owner = null; if (it) it.canvas.remove(); }
// Préparer des formes à l'avance, sans rien dessiner : { ids (les meubles), cat ({ look, weight, wear }), pal (un deuxième, en visite), rugs (les motifs des tapis) }. Tenue
// quand tout est prêt. Avant la toile, le décor aussi (ce qui est là dans toutes les pièces).
const base = () => [mill.askBrush(), ...['skirting', 'windowFrame', 'curtains', 'garland'].map((k) => mill.askDecor(k)), ...PLANTS.map((p) => mill.askDecor('hanging', p[2]))];
export const cook = ({ ids = [], cat = null, pal = null, rugs = [] }) => Promise.all([cat ? mill.askCat(cat, pal) : null, pal ? mill.askCat(pal, cat) : null, ...(it ? [] : base()), ...rugs.filter((k) => !(it && it.R.owns('rug:' + k))).map(mill.askRug), ...ids.filter((id) => SHAPES[id] && !(it && it.R.owns(id))).map(mill.askPiece)]);
export { open };
export const mine = (me) => !!it && owner === me, free = () => !owner;

// La dernière image, copiée (la toile, elle, s'efface dès qu'elle est affichée : on redessine juste avant de copier).
export function shot(me) {
  if (!it) return null; if (me && me.paint) me.paint();
  const c = document.createElement('canvas'); c.width = it.canvas.width; c.height = it.canvas.height; c.getContext('2d').drawImage(it.canvas, 0, 0);
  return c;
}
// Une image seule, faite entre deux images de la pièce vivante. dress(R) : habiller la pièce avant ; undress(R) : après.
export function picture(E, c, o, dress) {
  const h = open(), was = owner; dress(h.R);
  const out = h.R.picture(E, c, o); if (was && was.again) was.again(h.R);
  return out;
}
export const known = () => it;
// Le chat sur les autres écrans (Cat.web.js) : une autre petite scène, à part.
export { inside, show } from './studio.js';
// Une visite chez un ami (Visite.js) : elle partage les gestes et les mesures du chat ; ici, elle n'alourdit pas le lancement de l'app.
export { createDuo } from '../duo.js';
