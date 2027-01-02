// Tout ce qu'on peut choisir pour créer son chat. Module pur, testé dans scripts/cat.test.mjs.
// Ajouter une option = ajouter une entrée ici (et son dessin dans draw.js si c'est une nouvelle forme).
// Un nouveau groupe se déclare dans GROUPS : l'écran de création l'affiche tout seul.

// Pelage : base (corps), mark (rayures, taches), mark2 (deuxième tache), pale (ventre, museau), nose.
export const FURS = {
  roux: { label: 'Roux', base: '#D98E4C', mark: '#A85D28', pale: '#F5E3C6', nose: 'rose' },
  sable: { label: 'Sable', base: '#D9BC8C', mark: '#A57C4C', pale: '#F6EAD2', nose: 'brique' },
  creme: { label: 'Crème', base: '#EADBC0', mark: '#5B4136', pale: '#F6EEDC', nose: 'brun' },
  blanc: { label: 'Blanc', base: '#F1EADB', mark: '#D98E4C', mark2: '#403C43', pale: '#FBF6EA', nose: 'rose' },
  gris: { label: 'Gris', base: '#8E979F', mark: '#525C66', pale: '#D9DDDD', nose: 'brun' },
  bleu: { label: 'Gris bleu', base: '#7B8A9C', mark: '#4F5E70', pale: '#C5CED8', nose: 'ardoise' },
  noir: { label: 'Noir', base: '#3E3D45', mark: '#25242B', pale: '#F0EADD', nose: 'brun' },
  brun: { label: 'Brun', base: '#A67C56', mark: '#5E4029', pale: '#EAD7B8', nose: 'brique' },
  chocolat: { label: 'Chocolat', base: '#6E4B38', mark: '#452C20', pale: '#E3CDB2', nose: 'brun' },
  cannelle: { label: 'Cannelle', base: '#BC7450', mark: '#8A4B2E', pale: '#F2DCC4', nose: 'rose' },
};
// Couleur des marques : « auto » suit le pelage.
export const MARKS = {
  auto: { label: 'Assorties' },
  roux: { label: 'Rousses', c: '#C9793A' },
  brun: { label: 'Brunes', c: '#5E4029' },
  noir: { label: 'Noires', c: '#2B2930' },
  gris: { label: 'Grises', c: '#68727C' },
  blanc: { label: 'Blanches', c: '#F6F0E2' },
};
export const PATTERNS = {
  uni: { label: 'Uni' },
  tigre: { label: 'Tigré' },
  tachete: { label: 'Tacheté' },
  bicolore: { label: 'Bicolore' },
  calico: { label: 'Calico' },
  siamois: { label: 'Siamois' },
  ecaille: { label: 'Écaille' },
};
export const EYES = {
  vert: { label: 'Vert', c: '#7FA65A' },
  ambre: { label: 'Ambre', c: '#D9A233' },
  bleu: { label: 'Bleu', c: '#6FA9C9' },
  cuivre: { label: 'Cuivre', c: '#BF6B34' },
  turquoise: { label: 'Turquoise', c: '#55B0A4' },
  noisette: { label: 'Noisette', c: '#9A7440' },
  gris: { label: 'Gris', c: '#93A3AD' },
};
export const EYE_SHAPES = { ronds: { label: 'Ronds' }, amande: { label: 'En amande' }, endormis: { label: 'Rêveurs' } };
export const EARS = { pointues: { label: 'Pointues' }, rondes: { label: 'Rondes' }, pliees: { label: 'Pliées' }, grandes: { label: 'Grandes' }, lynx: { label: 'De lynx' } };
export const HAIR = { court: { label: 'Court', fur: 0 }, milong: { label: 'Mi-long', fur: 0.55 }, long: { label: 'Long', fur: 1 } };
export const TAILS = { longue: { label: 'Longue' }, touffue: { label: 'Touffue' }, courte: { label: 'Courte' } };
export const NOSES = {
  auto: { label: 'Assortie' },
  rose: { label: 'Rose', c: '#C9736A' },
  brique: { label: 'Brique', c: '#A8655C' },
  brun: { label: 'Brune', c: '#7C5A60' },
  ardoise: { label: 'Ardoise', c: '#5D5F70' },
};
// Petites taches : on peut en choisir plusieurs.
export const SPOTS = {
  oeil: { label: 'Autour de l’œil' },
  flamme: { label: 'Flamme au front' },
  joue: { label: 'Sur la joue' },
  nez: { label: 'Près du nez' },
  plastron: { label: 'Plastron clair' },
  chaussettes: { label: 'Chaussettes' },
};

// Les rubriques de l'écran de création. key : champ de l'apparence ; kind : couleur ou dessin ;
// view : ce que montrent les vignettes (la tête ou le chat entier).
export const GROUPS = [
  { id: 'fur', label: 'Pelage', fields: [
    { key: 'fur', label: 'Couleur', items: FURS, kind: 'color', color: 'base' },
    { key: 'hair', label: 'Longueur du poil', items: HAIR, view: 'body' },
  ] },
  { id: 'pattern', label: 'Motif', fields: [
    { key: 'pattern', label: 'Motif', items: PATTERNS, view: 'body' },
    { key: 'mark', label: 'Couleur des marques', items: MARKS, kind: 'color', color: 'c' },
    { key: 'spots', label: 'Taches', items: SPOTS, view: 'body', many: true },
  ] },
  { id: 'eyes', label: 'Yeux', fields: [
    { key: 'eyeL', label: 'Couleur', items: EYES, kind: 'color', color: 'c' },
    { key: 'eyeR', label: 'Deuxième œil', items: EYES, kind: 'color', color: 'c', same: 'Pareil' },
    { key: 'eye', label: 'Forme', items: EYE_SHAPES, view: 'head' },
  ] },
  { id: 'shape', label: 'Silhouette', fields: [
    { key: 'ears', label: 'Oreilles', items: EARS, view: 'head' },
    { key: 'tail', label: 'Queue', items: TAILS, view: 'body' },
    { key: 'nose', label: 'Truffe', items: NOSES, kind: 'color', color: 'c' },
  ] },
];

export const NAME_MAX = 20;
export const BASE_LOOK = { fur: 'roux', mark: 'auto', pattern: 'tigre', eyeL: 'vert', eyeR: null, eye: 'ronds', ears: 'pointues', hair: 'court', tail: 'longue', nose: 'auto', spots: [] };
const FIELDS = GROUPS.flatMap((g) => g.fields);

// L'apparence enregistrée, complétée et nettoyée : une option inconnue (retirée du catalogue,
// ou venue d'une version plus récente) redevient celle de base.
export function lookOf(o) {
  const out = {};
  for (const f of FIELDS) {
    const v = o && o[f.key];
    if (f.many) out[f.key] = Array.isArray(v) ? Object.keys(f.items).filter((k) => v.includes(k)) : [];
    else out[f.key] = Object.hasOwn(f.items, v) ? v : BASE_LOOK[f.key];
  }
  return out;
}
// Le chat enregistré dans les données, ou null s'il n'est pas encore créé.
export const catOf = (S) => (S && S.cat && S.cat.look ? { name: S.cat.name || '', since: S.cat.since, look: lookOf(S.cat.look) } : null);

export const cleanName = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
// Crée le chat, une seule fois : c'est offert. Ensuite, son apparence et son prénom se changent avec les services (services.js).
export function saveCat(s, name, look, T) {
  if (catOf(s)) return false;
  // Un nouveau chat arrive dans une pièce avec un lit, rien d'autre (voir places.js).
  if (!s.cat) { s.lib = s.lib || {}; s.lib.room = s.lib.room || { win: 'c', at: { 'mur-g': 'bed:bois' }, on: {} }; }
  s.cat = { ...(s.cat || {}), name: cleanName(name), look: lookOf(look), since: (s.cat && s.cat.since) || T };
  return true;
}

export function colorsOf(look) {
  const f = FURS[look.fur], m = MARKS[look.mark].c;
  // Sur un pelage rayé de sa propre couleur, « auto » donne toujours une marque visible.
  return { base: f.base, mark: m || f.mark, mark2: f.mark2 || (look.fur === 'noir' ? '#C9793A' : '#403C43'), pale: f.pale, nose: NOSES[look.nose].c || NOSES[f.nose].c };
}
// Les mêmes, pour le chat en volume : sa lumière éclaircit tout, et le pelage noir y devenait gris. On part de plus sombre ; les autres ne changent pas.
const INK = { base: '#1A191D', mark: '#09090B' };
export function inkOf(look) { const K = colorsOf(look); return look.fur === 'noir' ? { ...K, base: INK.base, mark: K.mark === FURS.noir.mark ? INK.mark : K.mark } : K; }
export const eyesOf = (look) => [EYES[look.eyeL].c, EYES[look.eyeR || look.eyeL].c];

// Un chat au hasard. rnd : 0 à 1 (Math.random par défaut). Les yeux vairons et les taches restent rares.
export function randomLook(rnd = Math.random) {
  const pick = (o) => { const k = Object.keys(o); return k[Math.min(k.length - 1, Math.floor(rnd() * k.length))]; };
  const out = {};
  for (const f of FIELDS) {
    if (f.many) out[f.key] = Object.keys(f.items).filter(() => rnd() < 0.12);
    else if (f.same) out[f.key] = rnd() < 0.15 ? pick(f.items) : null;
    else if (f.key === 'mark' || f.key === 'nose') out[f.key] = rnd() < 0.7 ? 'auto' : pick(f.items);
    else out[f.key] = pick(f.items);
  }
  return lookOf(out);
}
