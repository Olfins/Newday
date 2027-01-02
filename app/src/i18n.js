// Les langues de l'app : français, russe et anglais.
// Au premier lancement, l'app suit la langue du téléphone (ou du navigateur) ;
// on peut ensuite la changer à la main (bouton à côté de la pastille des couleurs).
//
// Les textes sont écrits en français dans le code et passent par t('…') :
// t cherche la traduction dans src/lang/ru.js ou src/lang/en.js, sinon garde le français.
//   t('Bonjour {nom}', { nom: 'Ana' })      -> remplace {nom}
//   tn(n, 'tâche', 'tâches')               -> singulier / pluriel selon n (3 formes en russe)
import { Platform } from 'react-native';
import RU from './lang/ru';
import EN from './lang/en';

export const LANGS = [
  { id: 'fr', label: 'Français', short: 'FR' },
  { id: 'ru', label: 'Русский', short: 'RU' },
  { id: 'en', label: 'English', short: 'EN' },
];
export const LANG_KEY = 'newday.lang';
const DICT = { ru: RU, en: EN };
const LOCALES = { fr: 'fr-BE', ru: 'ru-RU', en: 'en-GB' };

// Langue du téléphone ou du navigateur : russe (et langues proches), français, sinon anglais.
export function deviceLang() {
  let tags = [];
  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined') tags = navigator.languages || [navigator.language];
    else tags = [Intl.DateTimeFormat().resolvedOptions().locale];
  } catch (e) {}
  for (const tag of tags) {
    const l = String(tag || '').toLowerCase().slice(0, 2);
    if (l === 'fr') return 'fr';
    if (l === 'ru' || l === 'uk' || l === 'be' || l === 'kk') return 'ru';
    if (l === 'en') return 'en';
  }
  return tags.length ? 'en' : 'fr';
}

let lang = deviceLang();
export const getLang = () => lang;
export function setLang(l) {
  lang = DICT[l] || l === 'fr' ? l : 'fr';
  if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.lang = lang;
}
setLang(lang);

// Pour les dates (« samedi 28 novembre », « суббота, 28 ноября »…).
export const locale = () => LOCALES[lang];

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m)) : s);

export function t(fr, vars) {
  if (fr == null || fr === '') return fr;
  let r = lang === 'fr' ? fr : DICT[lang][fr];
  if (r == null) r = fr;
  if (Array.isArray(r)) r = r[r.length - 1];
  return fill(r, vars);
}

// Forme selon le nombre. En français 0 et 1 sont au singulier.
// La traduction est rangée sous la forme plurielle : ['one', 'other'] en anglais,
// ['один', 'несколько (2-4)', 'много (5+)'] en russe. {n} est remplacé par le nombre.
export function tn(n, one, many, vars) {
  const v = { n, ...(vars || {}) };
  if (lang === 'fr') return fill(Math.abs(n) > 1 ? many : one, v);
  let r = DICT[lang][many];
  if (r == null) return fill(Math.abs(n) > 1 ? many : one, v);
  if (!Array.isArray(r)) return fill(r, v);
  let i;
  if (lang === 'ru') {
    const a = Math.abs(n) % 100, b = a % 10;
    i = a > 10 && a < 20 ? 2 : b === 1 ? 0 : b >= 2 && b <= 4 ? 1 : 2;
  } else i = Math.abs(n) === 1 ? 0 : 1;
  return fill(r[Math.min(i, r.length - 1)], v);
}

// « % », « ! », « ? », « : » et les guillemets ne passent jamais seuls à la ligne (pour les phrases mises en avant : un bandeau, une carte, une bulle).
export const nb = (x) => x.replace(/ ([%!?:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

// Nombre à virgule : « 3,5 » en français et en russe, « 3.5 » en anglais.
export const dec = (n, d = 1) => (lang === 'en' ? n.toFixed(d) : n.toFixed(d).replace('.', ','));

// Initiales des jours, du lundi au dimanche.
const LETTERS = { fr: ['L', 'M', 'M', 'J', 'V', 'S', 'D'], ru: ['П', 'В', 'С', 'Ч', 'П', 'С', 'В'], en: ['M', 'T', 'W', 'T', 'F', 'S', 'S'] };
export const letters = () => LETTERS[lang];

// Consignes de la salle (« 4 × 8-12 · repos 2 min ») : quelques mots à remplacer.
const PLAN = {
  ru: [[/repos/g, 'отдых'], [/par bras/g, 'на руку'], [/par côté/g, 'на сторону'], [/séries/g, 'подхода'], [/tours/g, 'круга'],
    [/reps puis/g, 'повт., затем'], [/reps/g, 'повт.'], [/max/g, 'макс.'], [/min/g, 'мин'], [/(\d) s\b/g, '$1 с'], [/(\d) m\b/g, '$1 м']],
  en: [[/repos/g, 'rest'], [/par bras/g, 'per arm'], [/par côté/g, 'per side'], [/séries/g, 'sets'], [/tours/g, 'rounds'],
    [/reps puis/g, 'reps then'], [/ à /g, ' to ']],
};
export function tPlan(s) {
  if (lang === 'fr' || !s) return s;
  return PLAN[lang].reduce((a, [re, to]) => a.replace(re, to), String(s));
}
