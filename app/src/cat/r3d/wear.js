// Les vêtements du chat, en volume. Ce qui se porte sur le corps (pulls, pantalons, chaussures, costumes) est découpé dans sa
// propre peau, un peu décollé : le tissu suit donc exactement son poids, ses poses et ses gestes. Le reste (écharpes, nœuds,
// sacs, ici ; chapeaux et lunettes, hats.js) est posé dessus et attaché à ses os. Module pur, testé dans scripts/r3d.test.mjs.
//
// wearOf (home.js) dit ce qu'il porte ; dress et EARS (draw.js) le traduisent, comme pour le dessin. Mesures : catBody.js.
import { dress, dressed, EARS } from '../draw.js';
import { BASE } from '../grow.js';
import { CHIN } from './catBody.js';
import { isCoat } from './bossBits.js';
import { BOSS_THICK, BOSS_WAIST, bossWear, GOWNS, TAILS } from './bossWear.js';
import { ball, rbox, ss, tube } from './geo.js';
import { headgear, HOODS } from './hats.js';
import { LOOSE, shaftOf, SHOWN, SKATER_THICK, skaterWear } from './skaterWear.js';
import { BUCKLE, builder, bust, carve, cone, curve, dark, GOLD, heart, light, mixH, onSpine, plate, RAINBOW, ribbon, ring, ringTube, UNDER, weave } from './sew.js';

const { abs, cos, sin, sqrt, max, min, exp, PI } = Math, RAD = 180 / PI;

// ---------- Ce qu'il porte ----------
export function outfit(w) { const o = dress(w || {}), hat = o.hat && o.hat !== 'none' ? o.hat : null; return { ...o, hat, ears: EARS[hat] || 'show', hood: HOODS.has(hat) }; }
const NECK = ['scarf', 'bow', 'bell', 'kerchief', 'tie', 'silk', 'cravat', 'pearls', 'gems', 'phones'], neckOf = (o) => NECK.some((k) => o[k]);
export const wears = (o) => !!(o.hat || o.top || o.legs || o.feet || o.glasses || o.bag || neckOf(o));
// Ce que ses vêtements font à son poil (voir shapesOf) : habillé, il est couché partout sauf au visage et à la queue ; les oreilles
// disparaissent sous un bonnet ou une capuche. La règle est la même pour tous les articles, ceux d'aujourd'hui et les prochains.
export const bareOf = (o) => ({ flat: dressed(o), neck: !!(o.top || neckOf(o)), ears: o.ears === 'hide', head: o.hood, tail: !!o.tailC });

const HEAD = 0, EAR = 1, BUST = 2, ARM = 3, LEG = 4, TAIL = 5, OUT = -60;
const THICK = { pull: 2.2, tshirt: 1.35, chemise: 1.6, veste: 2.7, costume: 2.5, suit: 1.7, ...BOSS_THICK, ...SKATER_THICK };
const LEGS = { '#4F6F96': 'jean', '#A8634A': 'cotele', '#4E8FB0': 'bain' }; // le tissu d'un pantalon, d'après sa couleur (home.js)
const vee = (y) => (10.5 * max(0, y - 53)) / 43; // l'ouverture en V d'une veste, à cette hauteur

// ---------- L'habiller ----------
// body : buildCat (avec bareOf : il a son patron) ; o : outfit ; W : le poids. Rend { geo, hide (les points de peau que le tissu couvre), mount (ce qui se
// balance : { x0, x1, x2 }), skirt (sa jupe, skirt.js), stance (l'écart de ses pieds, dans un pantalon très large), toe (de combien ses grosses chaussures dépassent devant), open (tout rond, de combien il
// ouvre les jambes assis, 0 à 1 ; une jupe, elle, passe par-dessus ses pieds), fold et twist (comment ses oreilles se couchent sous un chapeau) }.
// G : ses proportions (grow.js) ; l'habit est cousu sur la même sculpture à tous les âges, seules les lunettes suivent ses yeux.
export function clothes(body, look, o, W = 0, G = BASE) {
  const w = weave(body.bones), on = bust(body.shapes), mount = {};
  // Ses peaux : le patron, où l'on coupe les tissus, et celle qu'on voit, qu'ils couvrent. (À poil court, c'est la même.)
  const skins = (body.cut ? [body.cut, body] : [body]).map((S) => {
    const { pos, reg, zone, run } = S, n = pos.length / 3, dom = new Uint8Array(n), part = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const L = [reg[i * 4], reg[i * 4 + 1], reg[i * 4 + 2], zone[i * 3], zone[i * 3 + 1], zone[i * 3 + 2]], t = L.reduce((a, b) => a + b, 0) || 1; let b = 0; for (let j = 0; j < 6; j++) { if (L[j] > L[b]) b = j; part[i * 6 + j] = L[j] / t; } dom[i] = b; }
    return { S, pos, run, n, dom, part, cover: new Float32Array(n) };
  }), { n, dom, cover } = skins[skins.length - 1];
  // Un tissu : fn(partie du corps, x, y, z, le long du membre) → la distance à l'ourlet. Là où deux parties se fondent (le cou,
  // l'aisselle, la naissance de la queue), on mêle leurs distances : la coupe y reste une courbe nette. On habille de
  // l'extérieur vers la peau : ce qu'un tissu couvre déjà n'est pas dessiné dessous.
  // Un bas reste sous le haut : là où un tissu du haut le couvre, il s'amincit pour tenir dessous ; plus bas que son ourlet, il
  // reprend peu à peu son ampleur. (Une chemise fine, elle, est rentrée dedans : thin, d'après son épaisseur près de l'ourlet.)
  // C'est la règle des coupes amples : leurs tissus, marqués neat, la suivent avec tous les autres ; entre deux vêtements plus
  // anciens, dessinés l'un pour l'autre, rien ne change.
  let step = ''; const lids = []; // (lids : les tissus du haut, déjà coupés)
  const thin = ({ pos, zone }, n, D, T) => { let s = 0, m = 0; for (let i = 0; i < n; i++) if (D[i] > 0 && D[i] < 4 && zone[i * 3] < 128) { s += T(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], D[i], zone[i * 3] / 255); m++; } return s < 1.4 * m; };
  const roof = ({ pos, zone }, n, neat) => {
    const L = step === 'legs' ? lids.filter((l) => l.neat || neat) : [], R = L.length ? new Float32Array(n).fill(99) : null;
    for (const { D, T } of L) for (let i = 0; i < n; i++) if (D[i] > -8) R[i] = min(R[i], T(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], max(0, D[i]), zone[i * 3] / 255) - 0.6 + 1.2 * max(0, -D[i])); return R;
  };
  const cloth = (fn, T, s, { neat, ...more } = {}) => skins.forEach(({ S, pos, run, n, part, cover }, k) => {
    const D = new Float32Array(n), hid = new Float32Array(n), at = (g, x, y, z, a) => max(-8, min(12, fn(g, x, y, z, a)));
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], arm = part[i * 6 + ARM]; if (k && y > CHIN) continue; let d = 0;
      for (let g = 0; g < 6; g++) { const p = part[i * 6 + g]; if (p > 0.004) d += p * at(g, x, y, z, run[i]); }
      const v = arm > 0.004 ? crease(at, d, x, y, z, run[i], arm) : d; D[i] = v; hid[i] = v > d && v > 0.2 ? 12 : v;
    }
    if (!k) { const t = slim(T); w.skin(carve(S, D, t, { cover, roof: roof(S, n, neat), ...more }), s); if (step === 'top' && !thin(S, n, D, t)) lids.push({ D, T: t, neat }); } for (let i = 0; i < n; i++) if (hid[i] > cover[i]) cover[i] = hid[i];
  });
  // Un chat rond a l'avant-bras contre le ventre : quand il l'écarte, la peau du pli s'étire entre les deux, et se verrait. Un tissu qui fait le
  // tour du ventre, à la hauteur de la patte (PAW), va donc dans ce pli presque jusqu'au bras (edge : à cette part de bras), et y cache toute la
  // peau. Sans manche, il s'arrête plus tôt, et plus bas que l'emmanchure. Si une jupe ou des pans cachent son ourlet, il descend jusqu'à la patte ;
  // mais sous la ceinture d'une jupe, il s'arrête plus tôt et s'amincit (slim) : au repos, la patte est devant la ceinture, pas dans une poche.
  // Un haut court n'a que son propre pli à cacher, au-dessus de son ourlet.
  const PAW = SHOWN[o.top] === 2 ? 58 : 52, skirt = GOWNS.has(o.top) || (o.legs === 'jupe' && !isCoat(o.top)), tucked = skirt || o.legs === 'jupe' || TAILS.has(o.top); // (une veste se porte sur la jupe)
  let snug = null; // la place que laisse une chaussure montante : ce qui y entre s'y fait mince, revers compris (inside)
  const slim = (T) => { const t = skirt ? (x, y, z, d, arm) => T(x, y, z, d, arm) * (1 - 0.85 * ss(60, 54, y) * ss(0.02, 0.1, arm) * ss(0.9, 0.75, arm)) : T; return snug ? (x, y, z, d, arm) => min(t(x, y, z, d, arm), snug(y)) : t; };
  function crease(at, d, x, y, z, a, arm) {
    const sleeve = at(ARM, x, y, z, 12) > 0, go = sleeve ? ss(4, 10, a) : ss(14, 20, a), edge = min(sleeve ? 0.84 : 0.6, skirt ? 0.54 + 0.31 * ss(54, 60, y) : 1); if (!go) return d;
    const q = min(at(BUST, x, PAW, z, a), at(BUST, x, PAW, -z, a)); let v = at(BUST, x, y, z, a); if (q <= 0) return d;
    if (tucked && y < PAW) v += max(0, q - v) * ss(0.004, 0.02, arm);
    return d + max(0, min(v, (edge - arm) * 24) - d) * go;
  }
  if (o.suit === 'chevalier') { const st = (v) => (v ? mixH(v, '#66707F', 0.42) : v); o = { ...o, topC: st(o.topC), glove: st(o.glove), feetC: st(o.feetC), hatC: st(o.hatC) }; } // l'acier brille : sa couleur est plus sombre
  if (GOWNS.has(o.top) && o.legs === 'jupe') o = { ...o, legs: null }; // une seule jupe à la fois
  // l'ourlet du haut ; avec une jupe, il est rentré dedans (une veste, elle, reste par-dessus)
  const { topC: c, topC2: c2 } = o, suit = o.top === 'suit' ? o.suit : null, hem = o.legs === 'jupe' ? (isCoat(o.top) ? 43.5 : 47) : 38 - W, waist = BOSS_WAIST[o.top] || 43 - W, thick = THICK[o.top] || 0, over = o.legs && !suit ? 0.9 : 0, open = o.top === 'veste' || o.top === 'costume';
  const steel = suit === 'chevalier', M = steel ? { fuzz: 0, gloss: 0.68 } : suit === 'astronaute' ? { fuzz: 0.3, gloss: 0.1 } : { fuzz: 0.75 };
  const wave = (x, y, z) => (steel ? 0 : 0.22 * sin(y * 0.45 + x * 0.35) + 0.16 * sin(z * 0.6 - y * 0.8 + 1)); // le tissu n'est jamais tout à fait lisse

  if (o.tabard) cloth((g, x, y, z) => (g !== BUST || abs(z) < 4 ? OUT : min(12.5 - abs(x), y - 35 - abs(x) * 0.42, 89 - y)), () => 3, { col: o.tabard, c2: GOLD, pat: 'tabard', m: { fuzz: 0.5 } });
  if (o.glove && suit) cloth((g, x, y, z, a) => (g === ARM ? a - 25 : OUT), (x, y, z, d) => 2.2 + 0.9 * ss(6, 2, d), { col: o.glove, m: M });
  const kit = { body, look, o, W, G, w, on, mount, cloth, hem, waist, thick, wave, bowTie, skirt: null, stance: 0, toe: 0, bare: o.top ? SHOWN[o.top] || 0 : 2, neck: neckOf(o), shaft: (tall) => shaftOf(o.cut, tall), inside: (f) => { snug = f; } }, sets = [skaterWear(kit), bossWear(kit)]; // (les collections : skaterWear.js, bossWear.js)
  const sew = (part, plain) => sets.some((c) => c[part] && c[part]()) || plain(), steps = { feet: () => o.feet && sew('feet', shoes), top: () => o.top && sew('top', top), legs: () => o.legs && !suit && sew('legs', legs) };
  for (const k of LOOSE.has(o.cut) ? ['top', 'legs', 'feet'] : ['feet', 'top', 'legs']) { step = k; steps[k](); } step = ''; sew('socks', () => {}); // (un pantalon large tombe sur la chaussure ; un autre est dedans)
  sew('neck', neck); if (o.bag) sew('bag', bags); if (suit) extras();
  const { fold, twist } = headgear({ body, look, o, W, w, mount, cover, dom, G });
  const hide = new Uint8Array(n); for (let i = 0; i < n; i++) hide[i] = cover[i] > UNDER ? 1 : 0;
  return { geo: w.out(), hide, mount, skirt: kit.skirt, stance: kit.stance, toe: kit.toe, open: dressed(o) && !kit.skirt ? ss(2, 3, W) : 0, fold, twist };

  // ---- Le haut, et les costumes d'une pièce ----
  function top() {
    const sleeve = o.glove ? 60 : o.top === 'tshirt' ? 15.5 : 32, knit = o.top === 'pull';
    const D = (g, x, y, z, a) => {
      if (g === HEAD || g === EAR) return OUT; if (g === ARM) return min(sleeve - a, 60); if (g === TAIL) return suit && o.tailC ? 40 : OUT;
      if (suit) return g === LEG ? y - 9 : 88 - y;
      const nk = (o.top === 'tshirt' ? 87.5 - 4.5 * max(0, z / 16) : 88) - y; return min(nk, y - hem, open && z > 0 && y > 53 ? (abs(x) - vee(y)) * 0.97 : 99);
    };
    const T = (x, y, z, d, arm) => {
      let t = thick + (arm < 0.5 ? over * ss(50, 44, y) : 0) + wave(x, y, z);
      if (knit) t += d < 4.7 ? -0.55 : ss(4.7, 7, d) * ss(12.5, 9, d); // il bouffe un peu au-dessus des côtes
      if (o.top === 'tshirt') t += arm > 0.5 ? 1.5 * ss(9, 0, d) : 0.5 * ss(6, 0, d);
      if (o.top === 'chemise' || open) t += 0.5 * ss(8, 0, d);
      return t;
    };
    const pat = suit || (knit ? (c2 ? 'mailleBande' : 'maille') : o.top === 'tshirt' ? (c2 ? 'mariniere' : 'coton') : o.top === 'chemise' && o.motif === 'carreaux' ? 'carreaux' : o.top);
    cloth(D, T, { col: c, c2: suit ? o.stripes || o.belly || o.tabard || dark(c, 0.5) : c2 || dark(c, 0.35), pat, m: suit ? M : { fuzz: knit ? 0.85 : 0.4 } }, { more: knit ? [4.4, 5] : [] });
    if (open) cloth((g, x, y, z) => (g !== BUST || z < 2 ? OUT : min(vee(y) + 3.4 - abs(x), y - 48, 88 - y)), () => 1.05, { col: o.top === 'costume' ? '#F4F1EA' : c2 || '#F1EEE6', pat: 'coton', m: { fuzz: 0.3 } });
    if (!suit) collar();
  }
  // Les cols, les revers, les boutons, la cravate.
  function collar() {
    const B = builder(), T = thick + 0.3;
    const buttons = (ys, off, col, r, gloss = 0.4) => { for (const y of ys) if (y > hem + 2) B.add(ball(r, 8), { at: on(0, y, off).p, col, m: { gloss, glow: 0.3 } }); };
    if (o.top === 'pull') B.add(ringTube(ring(36, (a) => on(a, 86.6 - 2.2 * cos(a), T - 0.9).p), 2.5, 9), { col: c, shade: 0.92, pat: 'cotes', m: { fuzz: 0.8 } });
    if (o.top === 'tshirt') B.add(ribbon(ring(36, (a) => on(a, 87 - 4.6 * max(0, cos(a)), T - 0.6)), 2.6, 0.9, true), { col: c2 || dark(c, 0.12), m: { fuzz: 0.4 } });
    if (o.top === 'chemise') { // un col à rabats : il se plie en haut et retombe en pointe devant
      for (const s of [-1, 1]) B.add(plate(26, 7, (u, v) => { const a = 0.1 + (PI - 0.1) * u, tip = exp(-((u / 0.16) ** 2)); return on(s * a * (1 - 0.1 * v * tip), 89.5 - 2.4 * cos(a) - (6 + 5.5 * tip) * v, T + 0.5 + 1.3 * sin(PI * min(1, v * 1.15))); }, 0.9), { col: light(c, o.motif ? 0.3 : 0.45), m: { fuzz: 0.35 } });
      buttons([80, 71.5, 63, 54.5, 46], T - 0.1, o.motif ? '#F4E7D2' : '#FFFFFF', 1.15);
    }
    if (open) {
      const suit2 = o.top === 'costume', night = c === '#1E1E24', at = (s, x, y, off) => { const r = on(0, y).r; return on(s * Math.atan2(x, sqrt(max(1, r * r - x * x))), y, off); };
      for (const s of [-1, 1]) for (const [y0, y1, wide, low] of [[88, 70, 7.4, 0], [72.5, 54, 6.4, 1]]) B.add(plate(4, 12, (u, v) => { const y = y0 + (y1 - y0) * v, k = low ? sin(PI * min(1, (1 - v) * 0.55 + 0.02)) * (1 - v * 0.55) : 1 - 0.25 * v; return at(s, vee(y) - 0.6 + u * wide * k, y, thick + 0.5 + 0.5 * sin(PI * u)); }, 0.9), { col: light(c, suit2 ? 0.1 : 0.16), m: { fuzz: 0.35, gloss: night ? 0.3 : 0 } });
      for (const s of [-1, 1]) B.add(plate(22, 7, (u, v) => { const a = 0.52 + (PI - 0.52) * u; return on(s * a, 90 - 1.6 * cos(a) - (suit2 ? 6.4 : 8.4) * v, thick + 0.7 + 1.5 * sin(PI * min(1, v * 1.1))); }, 1), { col: light(c, suit2 ? 0.1 : 0.16), m: { fuzz: 0.35 } });
      if (suit2) {
        const tie = c2 || '#A8433A', own = !(o.tie || o.cravat); // (une cravate achetée remplace la sienne)
        if (own && night) bowTie(B, '#26262E', 0.62, 84.5, 1.6);
        if (own && !night) { B.add(ribbon([84.5, 80, 74, 68, 62, 58.5, 56].map((y) => on(0, y, 1.9)), (t) => (t > 0.82 ? 8.2 * (1 - (t - 0.82) / 0.19) : 3.6 + 5.2 * t), 1.1), { col: tie, m: { fuzz: 0.3, gloss: 0.12 } }); B.add(rbox(6, 5, 3.6, 1.5), { at: on(0, 86, 1.9).p, col: dark(tie, 0.12), m: { fuzz: 0.3 } }); }
        buttons([50.5, 44.5], T + 0.3, dark(c, 0.5), 1.35);
      } else {
        buttons([48.5, 42.5], T + 0.2, BUCKLE, 1.3, 0.7);
        for (const s of [-1, 1]) { B.add(plate(6, 5, (u, v) => on(s * (0.86 + (u - 0.5) * 0.56), 68.5 - 4.6 * v - 1.6 * (1 - abs(u - 0.5) * 2) * v, T + 0.35), 0.8), { col: light(c, 0.12), m: { fuzz: 0.3 } }); B.add(ball(0.95, 8), { at: on(s * 0.86, 63.6, T + 1).p, col: BUCKLE, m: { gloss: 0.7, glow: 0.3 } }); }
      }
    }
    w.piece(B, onSpine);
  }
  // ---- Le bas ----
  function legs() {
    const short = o.legs === 'short', end = short ? 17.5 : 9, pat = LEGS[o.legsC] || 'pantalon';
    cloth((g, x, y) => (g === BUST || g === LEG ? min(waist - y, g === LEG || y < 34 ? y - end : 99) : OUT),
      (x, y, z) => (short ? 1.4 + 2.3 * ss(33, 18, y) : 1.35 + ss(17, 9, y) + 0.3 * sin(y * 1.25) * ss(21, 12, y)) + wave(x, y, z) * 0.7 + (waist - y < 3.8 ? 0.4 : 0),
      { col: o.legsC, c2: pat === 'jean' ? '#D8B06C' : dark(o.legsC, 0.4), pat, m: { fuzz: pat === 'cotele' ? 0.7 : 0.35 } });
    if (kit.bare) { const B = builder(); B.add(ball(1.5, 8), { at: on(0, waist - 2, 1.5).p, col: pat === 'jean' ? '#B07A3C' : dark(o.legsC, 0.35), m: { gloss: pat === 'jean' ? 0.7 : 0.2, glow: 0.3 } }); w.piece(B, onSpine); }
  }
  // ---- Les chaussures : la semelle dépasse un peu ----
  function shoes() {
    const f = o.feet, F = o.feetC, run2 = f === 'baskets', boot = f === 'bottes', soft = f === 'pattes', tall = kit.shaft(boot ? 24.5 : run2 ? 11.5 : 12.5), sole = soft ? 1.4 : 3.2;
    cloth((g, x, y) => (g === LEG ? tall - y : OUT), (x, y, z) => (y < sole ? (soft ? 1.9 : 2.5) : boot ? 2 + 1.1 * ss(16, 24, y) : run2 ? 1.6 + 0.7 * ss(8, 16, z) * ss(9, 4, y) : 1.9),
      { col: F, c2: run2 ? '#F4F1EA' : dark(F, 0.42), pat: run2 ? 'basket' : boot ? 'botte' : 'chausson', m: { fuzz: soft ? 0.9 : 0.15, gloss: boot ? (steel ? 0.7 : F === '#E8B62E' ? 0.5 : 0.32) : run2 ? 0.12 : 0 } }, { more: soft ? [] : [tall - sole - 0.35, tall - sole + 0.35], floor: 0.02 });
    const B = builder(), lace = { col: '#FBF7EC', m: { fuzz: 0.4, glow: 0.3 } };
    for (const s of [-1, 1]) {
      const at = [s * 14.2, 0, 0];
      if (run2) {
        for (let i = 0; i < 3; i++) { const z = 6.4 + i * 2.9, y = 13 - i * 1.55, r = 5 - i * 0.35; B.add(tube([[-r, y - 1.9, z - 0.4], [-r * 0.45, y - 0.1, z + 0.3], [r * 0.45, y - 0.1, z + 0.3], [r, y - 1.9, z - 0.4]], 0.62, 6), { at, ...lace }); }
        for (const q of [-1, 1]) B.add(tube([[0, 13.2, 6.2], [q * 2.6, 14.6, 6.6], [q * 4.6, 13.2, 7.4], [q * 3, 12.4, 7.6], [0, 13, 6.9]], 0.55, 5), { at, ...lace });
      }
      if (soft && !suit) B.add(ringTube(ring(20, (a) => [8.9 * sin(a), 12.2 + 0.4 * sin(a * 3), 0.5 + 8.4 * cos(a)]), (t) => 1.7 + 0.25 * sin(t * 60), 7), { at, col: '#F7EDE0', m: { fuzz: 1 } });
      if (o.claws) for (const q of [-5.4, 0, 5.4]) B.add(tube([[q, 3.4, 16.4 - abs(q) * 0.25], [q * 1.04, 2.6, 19.4 - abs(q) * 0.3], [q * 1.06, 1.2, 21.4 - abs(q) * 0.35]], (t) => 1.7 * (1 - t) + 0.25, 7), { at, col: '#F4F1EA', m: { gloss: 0.3, glow: 0.3 } });
    }
    w.piece(B, (x) => [[x < 0 ? 'footL' : 'footR', 1]]);
  }
  // ---- Le cou : écharpe, foulard, nœud, clochette ----
  function neck() {
    const B = builder(), T = thick + (o.top ? 0.5 : 0);
    if (o.scarf) {
      const st = { col: o.scarf, c2: o.scarf2 || o.scarf, m: { fuzz: 0.85 } }, turn = (y0, tilt, r, off, ph) => B.add(ringTube(ring(40, (q) => on(q, y0 - tilt * cos(q + ph), T + off + 0.5 * sin(q * 3 + ph)).p), r, 10, 0.86), { ...st, pat: 'echarpe' });
      turn(84.4, 3.2, 4.7, 2.2, 0.15); turn(80.6, 3.8, 4.3, 3, -0.4); w.piece(B, () => [['chest', 0.7], ['neck', 0.3]]);
      const E = builder(), an = 0.62, k = on(an, 79, T + 3.4); E.add(ball(5.2, 12, 0.92), { at: k.p, ...st, pat: 'maille2' }); // le nœud, puis les deux pans qui se balancent
      for (const [da, len, back] of [[0.1, 31, 0], [-0.26, 23, -0.9]]) {
        const pts = Array.from({ length: 13 }, (_, i) => on(an + da * (0.4 + i / 13), 78 - (len * i) / 12, T + 2.6 + back + 0.7 * sin(i * 0.55))), z = pts[12].p; E.add(ribbon(pts, (t) => 9.2 + 1.4 * t, 2.2), { ...st, pat: 'pan', uv: (p, q) => [q[0] - len, q[1]] });
        for (let i = -2; i <= 2; i++) E.add(tube([[0, 0.6, 0], [i * 0.15, -2.2, 0.3], [i * 0.3, -4.6, -0.1]], 0.72, 5), { at: [z[0] + i * 2.1, z[1], z[2] + 1], col: i % 2 ? st.c2 : st.col, m: { fuzz: 0.9, glow: 0.3 } });
      }
      w.piece(E, (x, y) => { const q = ss(78, 66, y); return [['x0', 0.25 + 0.75 * q], ['chest', 0.75 * (1 - q)]]; }); mount.x0 = { at: [k.p[0], 80, k.p[2] - 3], to: 'chest', k: 46, c: 5, gain: 1, stow: 'lie' };
    } else if (o.kerchief) {
      const K = o.kerchief, H = 1.35, dots = { col: K, c2: '#F4F1EA', pat: 'pois', m: { fuzz: 0.4 } }, q = on(PI, 87.5, T + 1.8);
      B.add(plate(30, 9, (u, v) => { const a = (u - 0.5) * 2 * H, k = 1 - abs(u - 0.5) * 2; return on(a * (1 - 0.2 * v * k), 87.5 - 3.5 * cos(a) - v * (3.5 + 22 * k ** 1.25), T + 1.3 + 0.7 * sin(a * 5 + v * 2) * v + 1.2 * v * (1 - v)); }, 0.8), { ...dots, uv: (p) => [p[0], p[1] * 1.05] });
      B.add(ribbon(Array.from({ length: 17 }, (_, i) => { const a = H * 0.92 + ((2 * PI - 2 * H * 0.92) * i) / 16; return on(a, 86.5 - 3 * cos(a), T + 0.9); }), 4.2, 1.7), { ...dots, uv: (p) => [p[0], p[1]] });
      B.add(ball(3, 10), { at: q.p, col: dark(K, 0.1), m: { fuzz: 0.4 } }); for (const s of [-1, 1]) B.add(ribbon([0, 1, 2, 3].map((i) => ({ p: [q.p[0] + s * (1 + i * 2.6), q.p[1] - i * 2.4 - (i === 3 ? 1.4 : 0), q.p[2] - 0.6], n: [0, 0.2, -1] })), (t) => (2.4 + 3.4 * t) * (t > 0.9 ? 0.25 : 1), 1), { col: K, m: { fuzz: 0.4 } });
      w.piece(B, onSpine);
    } else if (o.bell || o.bow) {
      B.add(ribbon(ring(40, (a) => on(a, 84.4 - 3.2 * cos(a), T + 0.5)), o.bell ? 4.3 : 3.6, 1.5, true), { col: o.bell || dark(o.bow, 0.22), m: { fuzz: 0.2, gloss: 0.18 } });
      if (o.bow) { bowTie(B, o.bow, 1, 80.6, T + 1.2); w.piece(B, onSpine); return; }
      const q = on(0, 80.4, T + 1.6).p, E = builder(), P = [q[0], q[1] - 6.2, q[2] + 1.6], ink = { col: '#2B1C18', m: { glow: 0.3 } }; B.add(tube([[-1.5, 1, 0], [-1.3, -1.6, 0.8], [1.3, -1.6, 0.8], [1.5, 1, 0]], 0.5, 6), { at: q, col: GOLD, m: { gloss: 0.75, glow: 0.3 } }); w.piece(B, onSpine);
      E.add(ball(5, 16), { at: P, col: GOLD, m: { gloss: 0.75 } }); E.add(ringTube(ring(20, (a) => [5.05 * sin(a), -0.4, 5.05 * cos(a)]), 0.55, 6), { at: P, col: '#B98A38', m: { gloss: 0.7, glow: 0.3 } }); E.add(rbox(1.1, 3.4, 2.2, 0.5), { at: [P[0], P[1] - 3.2, P[2] + 3.4], rot: [-42, 0, 0], ...ink }); E.add(ball(1.1, 8), { at: [P[0], P[1] - 1.9, P[2] + 4.5], ...ink });
      w.piece(E, 'x0'); mount.x0 = { at: [q[0], q[1] - 0.6, q[2] + 0.8], to: 'chest', k: 90, c: 4, gain: 1.6, stow: 'lie' };
    }
  }
  // Un nœud papillon : deux coques rebondies, pincées au milieu.
  function bowTie(B, col, k, y, off) {
    const p = on(0, y, off).p; B.group({ at: p, rot: [-6, 0, 0] }, () => {
      for (const s of [-1, 1]) B.add(plate(10, 10, (u, v) => { const h = 3 + 7.4 * sin(1.95 * u ** 0.85), t = (v - 0.5) * 2; return { p: [s * (1.4 + 15.4 * u * (1 - 0.16 * t * t * u)), t * h * (1 - 0.1 * sin(PI * u)), 3.4 * sin(PI * min(1, u * 0.86 + 0.1)) * (1 - t * t * 0.7) - 1.4 * u * u + 0.8 * cos(t * 6.4) * (1 - u) ** 1.5], n: [0, 0, 1] }; }, 1.5), { scale: [k, k, k], col, paint: (q) => 0.72 + 0.28 * ss(1, 7, abs(q[0])), m: { fuzz: 0.35, gloss: 0.08 } });
      B.add(rbox(5 * k, 7 * k, 5 * k, 2 * k), { at: [0, 0, 1.6 * k], col: light(col, 0.14), m: { fuzz: 0.35 } });
    });
  }
  // ---- Les sacs ----
  function bags() {
    const B = builder(), E = builder(), C = o.bagC, dk = dark(C, 0.35), T = max(thick, over ? 2.2 : 0) + 0.4;
    if (o.bag === 'dos') {
      for (const s of [-1, 1]) B.add(ribbon(Array.from({ length: 27 }, (_, i) => { const t = i / 26, k = t / 0.42, q = (t - 0.42) / 0.58; return t < 0.42 ? on(s * (PI - 0.7 - (PI - 1.25) * k), 84 + 4 * sin((PI * k) / 2), T) : on(s * (0.55 + 0.55 * q ** 1.6), 88 - 34 * q, T); }), 4.6, 1.5), { col: dk, m: { fuzz: 0.35 } });
      w.piece(B, onSpine, 'bag');
      E.group({ at: [0, 70, -(on(PI, 70, T).r + 6.6)] }, () => {
        E.add(rbox(33, 36, 13, 6, [3, 3, 2], 4), { col: C, m: { fuzz: 0.4 }, def: [(p) => { p[2] -= 2.4 * (1 - (p[0] / 16.5) ** 2) * (1 - (p[1] / 18) ** 2) * (p[2] < 0 ? 1 : 0.2); }] }); E.add(rbox(25, 15, 6, 3, [2, 2, 1], 3), { at: [0, -8.5, -8], col: light(C, 0.08), m: { fuzz: 0.4 } }); E.add(rbox(30, 13, 15, 4.5, [3, 2, 2], 3), { at: [0, 12.6, -0.6], rot: [6, 0, 0], col: dark(C, 0.14), m: { fuzz: 0.4 } });
        E.add(tube([[-4, 17.5, 2], [-3.4, 22, 2], [3.4, 22, 2], [4, 17.5, 2]], 1.1, 7), { col: dk, m: { fuzz: 0.3 } }); for (const s of [-1, 1]) E.add(rbox(3, 8, 1.6, 0.7), { at: [s * 8, 4.6, -8.6], col: BUCKLE, m: { gloss: 0.3 } });
      });
      w.piece(E, 'x1'); mount.x1 = { at: [0, 84, -10], to: 'chest', k: 70, c: 9, gain: 0.35, stow: 'seat' }; return;
    }
    // en bandoulière : de l'épaule gauche à la hanche droite
    B.add(ribbon(ring(52, (a) => on(a, 68.5 - 18.5 * sin(a), T)), 3.6, 1.3, true), { col: dk, m: { fuzz: 0.3, gloss: 0.1 } }); w.piece(B, onSpine, 'bag');
    const an = 0.6, q = on(an, 52, T + 4.8).p, red = { col: '#A8433A', m: { fuzz: 0.4, glow: 0.3 } };
    E.group({ at: q, rot: [0, an * RAD * 0.9, 0] }, () => {
      if (o.bag === 'tote') {
        E.add(rbox(26, 25, 5.4, 2.4, [4, 4, 1], 3), { at: [0, -3, 0], col: C, m: { fuzz: 0.55 }, def: [(p) => { p[2] += (p[2] > 0 ? 1.4 : -0.2) * (1 - (p[0] / 13) ** 2) * ss(12, -8, p[1]); p[0] *= 1 + 0.05 * ss(4, -12, p[1]); }] });
        E.add(heart(11, 1.1), { at: [0, -2.6, 4], ...red });
      } else {
        E.add(rbox(23, 18, 8.4, 3.4, [3, 3, 1], 3), { at: [0, -2, 0], col: C, m: { fuzz: 0.15, gloss: 0.28 } }); E.add(rbox(4, 5, 1.6, 0.7), { at: [0, -4.6, 5.9], col: BUCKLE, m: { gloss: 0.7 } });
        E.add(plate(10, 8, (u, v) => { const x = (u - 0.5) * 24, up = v < 0.2; return { p: [x, 8.2 - 13.5 * v + 9.6 * (u - 0.5) ** 2 * v - (up ? (0.2 - v) * 2 : 0), up ? -3.5 + 8.6 * (v / 0.2) : 5.1 + 0.4 * sin(PI * v)], n: up ? [0, 1, 0] : [0, 0, 1] }; }, 1.1), { col: dark(C, 0.18), m: { fuzz: 0.15, gloss: 0.3 } });
      }
    });
    w.piece(E, 'x1'); mount.x1 = { at: [q[0], 62, q[2] - 3], to: 'hips', k: 60, c: 6, gain: 0.7, stow: 'lie' };
  }
  // ---- Ce que les costumes ont en plus ----
  function extras() {
    if (o.wings) { const e = builder(); e.add(ringTube(ring(40, (a) => on(a, 86.4 - 2.6 * cos(a), 1.6).p), (t) => 3.3 + 0.3 * sin(t * 100), 9), { col: '#2F2A26', m: { fuzz: 1 } }); w.piece(e, onSpine); }
    const B = builder(), E = builder(), T = 2.1, back = -(on(PI, 70, T).r + 1.5);
    if (o.wings) {
      for (const s of [-1, 1]) for (const [x, y, rx, ry, r] of [[22, 5, 23, 12.5, 24], [17, -2.4, 16, 9, -20]]) E.group({ at: [s * 5, 70, back], rot: [0, s * 24, s * r] }, () => { E.add(ball(1, 18), { at: [s * x, y, 0], scale: [rx, ry, 0.9], col: '#EAF4F6', m: { fuzz: 0.42 }, glass: true }); for (const [q, l] of [[-0.22, 0.86], [0.1, 0.94], [0.42, 0.74]]) E.add(tube([[s * (x - rx * 0.96), y, 0], [s * x, y + ry * q * 0.8, 0.5], [s * (x + rx * l * 0.9), y + ry * q, 0]], 0.36, 5), { col: '#8FA5AC', m: { glow: 0.3 } }); });
      w.piece(E, 'x1'); mount.x1 = { at: [0, 70, -13], to: 'chest', k: 130, c: 7, gain: 1.2, flap: true };
    }
    if (o.spikes) { // des piques molles, du dos jusqu'au bout de la queue
      for (let i = 0; i < 5; i++) B.add(cone(11.4 - abs(i - 1.4) * 1.1, 5.9, 12), { at: on(PI, 83 - i * 10.4, T - 0.9).p, rot: [-76 - i * 6, 0, 0], scale: [0.72, 1, 1], col: o.spikes, m: { fuzz: 0.5 } }); w.piece(B, onSpine);
      const Q = body.bones.filter((b) => /^tail/.test(b[0])).map((b) => b[2]), fat = look.tail === 'touffue' ? 3 : 0; Q.slice(0, -1).forEach((p, i) => { const e = builder(), q = Q[i + 1]; e.add(cone(9.8 + fat * 0.5 - i * 0.5, 5 - i * 0.26, 10), { scale: [0.72, 1, 1], at: [0, (p[1] + q[1]) / 2 + 4.6 + fat, (p[2] + q[2]) / 2], rot: [-14, 0, 0], col: o.spikes, m: { fuzz: 0.5 } }); w.piece(e, 'tail' + i); });
    }
    if (o.panel) {
      const q = on(0, 71, T + 1.2), grey = { col: '#9AA3AE', m: { gloss: 0.4 } }; B.group({ at: q.p, rot: [-Math.asin(q.n[1]) * RAD, 0, 0] }, () => { B.add(rbox(19, 12.5, 4, 1.6), grey); ['#A8433A', '#E8B62E', '#4E8FB0'].forEach((b, i) => B.add(ball(1.75, 10), { at: [-5.4 + i * 5.4, 1.6, 2], col: b, m: { gloss: 0.5 } })); B.add(rbox(13, 2, 1, 0.4), { at: [0, -3.2, 2], col: '#3A4048', m: { gloss: 0.4, glow: 0.3 } }); });
      B.add(ribbon(ring(44, (a) => on(a, 47, T)), 4.4, 1.5, true), { col: '#9AA3AE', m: { gloss: 0.3 } }); for (const s of [-1, 1]) B.add(tube(Array.from({ length: 12 }, (_, i) => { const t = i / 11; return on(s * (0.5 + 2.2 * t), 72 + 7 * sin(PI * t) - 6 * t, T + 2.2).p; }), 1.7, 8), { col: '#C9CFD6', m: { gloss: 0.2 } }); w.piece(B, onSpine);
      E.group({ at: [0, 71, back - 5.5] }, () => { E.add(rbox(36, 40, 14, 5, [2, 2, 1], 3), { col: o.pack, m: { gloss: 0.25 } }); E.add(rbox(26, 6, 3, 1.2), { at: [0, 9, -7.6], ...grey }); for (const s of [-1, 1]) E.add(tube([[s * 10, -15, -5.5], [s * 10, 5, -5.5]], 4.2, 12), { col: '#C2C8CF', m: { gloss: 0.5 } }); E.add(rbox(12, 5, 2, 0.8), { at: [0, 16, -7], col: '#A8433A', m: { gloss: 0.3 } }); });
      w.piece(E, 'x1'); mount.x1 = { at: [0, 84, -10], to: 'chest', k: 90, c: 11, gain: 0.25, stow: 'seat' };
    }
    if (o.rainbow) for (const s of [-1, 1]) { const R = builder(); RAINBOW.forEach((col, i) => { const t = 0.86 - i * 0.075, a = [s * (14.5 + 24 * t), 79 - 26.6 * t, 2.1 * t], r = 9.1; R.add(ringTube(ring(20, (q) => [a[0] + s * 0.741 * r * cos(q), a[1] + 0.667 * r * cos(q), a[2] + r * sin(q)]), 1.15, 6), { col, m: { fuzz: 0.6, glow: 0.3 } }); }); w.piece(R, s < 0 ? 'foreL' : 'foreR'); }
    if (o.tabard) { // la ceinture, sa boucle, les épaulières
      B.add(ribbon(ring(44, (a) => on(a, 49, abs(sin(a)) * 23 < 12.5 ? 3.4 : 2.2)), 4.2, 1.5, true), { col: '#6E4A33', m: { fuzz: 0.2, gloss: 0.2 } }); B.add(rbox(8, 6.4, 2, 0.9), { at: on(0, 49, 5).p, col: GOLD, m: { gloss: 0.75 } }); w.piece(B, onSpine);
      for (const s of [-1, 1]) { const e = builder(); e.add(ball(9.6, 16, 0.86), { at: [s * 18.6, 80.4, 0.4], rot: [0, 0, s * -38], def: [(p) => { if (p[1] < -2) p[1] = -2 + (p[1] + 2) * 0.15; }], col: '#C4CAD2', m: { gloss: 0.7 } }); w.piece(e, s < 0 ? 'armL' : 'armR'); }
    }
  }
}
