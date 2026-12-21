// L'état du chat, calculé à partir de l'historique des habitudes (rien n'est enregistré : tous les
// appareils synchronisés voient le même chat). Tout est progressif et réversible ; seuils dans config.js.
// - Les jours off et les vacances ne comptent pas (src/pause.js).
// - Une catégorie sans habitude ne change rien au chat : son taux est null.
// - Le matin, rien n'est encore coché : aujourd'hui ne compte que s'il aide.
// Module pur, testé dans scripts/state.test.mjs.
import { plusDays as addDays } from '../recap.js';
import { counts, weekWant } from '../pause.js';
import { categoryOf } from './categories.js';
import { CONFIG } from './config.js';

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const iso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-');

// Les n derniers jours sans les jours off, du plus récent au plus ancien.
function lastDays(S, T, n) {
  const out = [];
  for (let i = 0; out.length < n && i < n * 6; i++) {
    const k = addDays(T, -i);
    if (!(S.off || {})[k]) out.push(k);
  }
  return out;
}

// Le jour où l'habitude a été ajoutée, lu dans son identifiant (« h » + heure) ; '' si inconnu.
const bornOf = (h) => { const m = /^h(\d{13})$/.exec(h.id); return m ? iso(new Date(+m[1])) : ''; };

// Réussite d'une habitude sur ces jours : { done, want }. want = 0 : elle ne compte pas.
export function habitScore(S, h, days) {
  const born = bornOf(h);
  const ks = days.filter((k) => k >= born || (S.d[k] || []).includes(h.id));
  const done = ks.filter((k) => (S.d[k] || []).includes(h.id)).length;
  const want = weekWant(S, h, ks);
  if (ks.filter((k) => counts(S, h, k)).length < CONFIG.minDays) return { done, want: Math.min(want, done) };
  return { done: Math.min(done, want), want };
}

// Réussite d'une catégorie, de 0 à 1 ; null si rien ne compte.
export function categoryRate(S, c, days) {
  let done = 0, want = 0;
  S.h.forEach((h) => {
    if (categoryOf(h) !== c) return;
    const s = habitScore(S, h, days);
    done += Math.min(s.done, s.want); want += s.want;
  });
  return want ? done / want : null;
}

const better = (a, b) => (a == null ? b : b == null ? a : Math.max(a, b));
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

function idleWeeks(S, T, since) {
  const { window: w } = CONFIG, { idle, weeks } = CONFIG.sport, days = lastDays(S, T, w * weeks);
  let n = 0;
  for (let i = 0; i < weeks; i++) {
    const block = days.slice(i * w, (i + 1) * w);
    // Une semaine commencée avant l'arrivée du chat ne peut pas compter contre lui.
    if (block.length < w || block[w - 1] < since) continue;
    const r = categoryRate(S, 'sport', block);
    if (r != null && r < idle) n++;
  }
  return n;
}

export function catState(S, T) {
  const since = (S.cat && S.cat.since) || T, Y = addDays(T, -1);
  const settling = daysBetween(since, T) < CONFIG.grace;
  const recent = [lastDays(S, T, CONFIG.window), lastDays(S, Y, CONFIG.window)];
  const rate = (c) => better(categoryRate(S, c, recent[0]), categoryRate(S, c, recent[1]));
  // Pendant l'installation, un taux bas est ignoré ; un bon taux compte tout de suite.
  const soft = (r, ok) => (r == null || (settling && r < ok) ? null : r);

  const care = soft(rate('soin'), CONFIG.care.clean), food = soft(rate('repas'), CONFIG.food.high);
  const held = S.h.filter((h) => categoryOf(h) === 'tete' && recent.some((days) => {
    const s = habitScore(S, h, days);
    return s.want > 0 && s.done / s.want >= CONFIG.speech.held;
  })).length;
  const { clean, rough } = CONFIG.care;
  const has = (c) => S.h.some((h) => categoryOf(h) === c);
  return {
    settling,
    has: { sport: has('sport'), soin: has('soin'), tete: has('tete'), repas: has('repas') },
    weight: settling ? 0 : Math.min(idleWeeks(S, T, since), idleWeeks(S, Y, since)),
    // 1 : impeccable ; 0,55 à 0,9 : terne ; moins de 0,45 : poil abîmé (valeur lue par draw.js).
    care: care == null || care >= clean ? 1 : care >= rough ? lerp(0.55, 0.9, (care - rough) / (clean - rough)) : lerp(0.1, 0.45, care / rough),
    energy: food == null || food >= CONFIG.food.high ? 2 : food >= CONFIG.food.low ? 1 : 0,
    speech: Math.min(CONFIG.speech.max, held),
  };
}
export const careLevel = (st) => (st.care >= 1 ? 0 : st.care >= 0.5 ? 1 : 2);

// Ce que le dessin doit savoir (voir draw.js).
export const drawState = (st) => ({ weight: st.weight, care: st.care, mood: ['low', 'calm', 'happy'][st.energy] });

// Les quatre lignes sous le chat : ce qu'on voit, et le petit geste qui aide. Jamais un reproche.
export function statusLines(st) {
  const line = (c, texts, i, tip) => ({ c, text: texts[i], tip: !st.has[c] ? 'Ajoute une habitude de cette catégorie pour qu’il y réagisse.' : i ? tip : null });
  const speech = { c: 'tete', text: SPEECH[st.speech], tip: !st.has.tete ? 'Ajoute une habitude de cette catégorie pour qu’il y réagisse.' : st.speech < CONFIG.speech.max ? 'Chaque habitude tenue lui apprend de nouveaux mots.' : null };
  return [
    line('sport', WEIGHT, st.weight, 'Une semaine avec du sport et il s’affine un peu.'),
    line('soin', CARE, careLevel(st), 'Quelques jours de soin et son poil retrouve son éclat.'),
    speech,
    line('repas', ENERGY, 2 - st.energy, 'Un bon repas et il retrouve son entrain.'),
  ];
}
export const WEIGHT = ['Silhouette légère', 'Un peu rond', 'Bien rond', 'Tout rond, tout doux'];
export const CARE = ['Pelage brillant', 'Pelage un peu terne', 'Pelage à brosser'];
export const SPEECH = ['Il miaule', 'Il dit quelques mots', 'Il fait de petites phrases', 'Il commente ta journée'];
export const ENERGY = ['Plein d’énergie', 'Tranquille', 'Un petit creux'];
export const TIPS = ['Ajoute une habitude de cette catégorie pour qu’il y réagisse.', 'Une semaine avec du sport et il s’affine un peu.', 'Quelques jours de soin et son poil retrouve son éclat.', 'Chaque habitude tenue lui apprend de nouveaux mots.', 'Un bon repas et il retrouve son entrain.'];
