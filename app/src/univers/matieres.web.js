// Les matières du design « Univers » sur le web : des images dans public/univers, chargées seulement quand ce design est choisi. Leur
// adresse finit par l'empreinte du fichier (prints.js, scripts/liste.mjs) : la réserve hors connexion (public/sw.js) peut les garder sans
// jamais montrer une ancienne image.
import { FACES, FILES, PX } from './etoffe.js';
import { PRINTS } from './prints.js';

export { FILES };
const AT = (typeof __DEV__ !== 'undefined' && __DEV__ ? '' : process.env.EXPO_BASE_URL || '') + '/univers/';
export const src = (file) => AT + file + '?v=' + PRINTS[file];
export const mat = (name, veil = 'linear-gradient(rgba(255,255,255,0.03),rgba(0,0,0,0.10))', size = PX) => ({
  backgroundColor: FILES[name], backgroundImage: (veil ? veil + ',' : '') + `url("${src(name + '.webp')}")`, backgroundSize: (veil ? '100% 100%,' : '') + size + 'px ' + size + 'px',
});

// Les polices : déclarées une fois, et la police de base de react-native-web remplacée (on) ou rendue (off). Chaque texte de l'app part de
// cette règle ; ceux qui demandent leur police gardent la leur. Les vieux designs retrouvent donc exactement la leur.
let base = null, was = null;
const rules = () => { const sh = document.getElementById('react-native-stylesheet'), out = []; const walk = (L) => { for (const r of L) { if (r.cssRules && r.cssRules.length && !r.selectorText) walk(r.cssRules); else if (r.style && /^\.css-/.test(r.selectorText || '') && r.style.fontFamily && r.style.fontSize === '14px') out.push(r); } }; try { if (sh) walk(sh.sheet.cssRules); } catch (e) { /* tant pis : la police du téléphone */ } return out; };
export function wearFonts(on, family) {
  if (typeof document === 'undefined') return;
  if (on && !document.getElementById('nd-univers')) {
    const st = document.createElement('style'); st.id = 'nd-univers';
    st.textContent = FACES.map(([fam, file, weight, range, adjust]) => `@font-face{font-family:'${fam}';font-style:normal;font-weight:${weight};font-display:swap;src:url("${src(file)}") format("woff2");unicode-range:${range};${adjust ? `size-adjust:${adjust}%;` : ''}}`).join('\n');
    document.head.appendChild(st);
  }
  if (!base || !base.length) { base = rules(); was = base.map((r) => r.style.fontFamily); }
  base.forEach((r, i) => { r.style.fontFamily = on ? family : was[i]; r.style.fontFeatureSettings = on ? '"lnum"' : ''; });
}
