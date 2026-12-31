// Ce que mes amis voient de moi, et ce que je lis d'eux. Module pur, testé dans scripts/amis.test.mjs.
//
// Ce qui part est choisi ici, un champ après l'autre, et nulle part ailleurs : on ne copie jamais les données en entier.
// Son état (poids, pelage, humeur) vient des habitudes : il ne part pas. Chez les autres, mon chat est toujours en forme.
import { catOf, cleanName, lookOf, NAME_MAX } from '../cat/catalog.js';
import { catById, homeOf, wearOf } from '../cat/home.js';
import { CLOTHES } from '../cat/outfit.js';
import { STAGES } from '../cat/stages.js';

export const VERSION = 1; // du profil envoyé
const LONG = 600; // (la limite des règles, pour « look » et « tenue »)
const short = (o) => { const s = JSON.stringify(o); return s.length <= LONG ? s : '{}'; };

// Le prénom : un texte simple, sur une ligne. Les signes invisibles (qui retournent ou étirent un texte) s'en vont.
export const cleanNom = (n) => cleanName(String(n || '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}]/gu, ' ').replace(/\p{M}{3,}/gu, '')).replace(/[\ud800-\udbff]$/, '');

// Mon chat, tel qu'il part : { nom, look, tenue, etape }, ou null sans chat. st : son étape (bonsai/growth.js).
export function chatDe(S, st) {
  const cat = catOf(S); if (!cat) return null;
  const home = homeOf(S), tenue = {};
  for (const c of CLOTHES) if (home[c] && home[c] !== 'none') tenue[c] = home[c];
  return { nom: cleanNom(cat.name), look: short(cat.look), tenue: short(tenue), etape: st };
}
export const sameChat = (a, b) => (!a || !b ? !a && !b : ['nom', 'look', 'tenue', 'etape'].every((k) => a[k] === b[k]));

const parse = (x) => { try { const o = JSON.parse(x); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
// Le chat reçu d'un ami, prêt à dessiner : { nom, look, wear, stage }, ou null. Rien n'est cru sur parole : une option ou un
// vêtement inconnus (d'une version plus récente, ou inventés) sont laissés de côté, l'étape reste entre 0 et 6.
export function chatVu(c) {
  if (!c || typeof c !== 'object') return null;
  const t = parse(c.tenue), d = {};
  for (const k of CLOTHES) { const items = catById(k).items; d[k] = typeof t[k] === 'string' && Object.hasOwn(items, t[k]) ? t[k] : 'none'; }
  const n = Math.round(Number(c.etape));
  return { nom: typeof c.nom === 'string' ? cleanNom(c.nom) : '', look: lookOf(parse(c.look)), wear: wearOf(d), stage: Number.isFinite(n) ? Math.max(0, Math.min(STAGES.length - 1, n)) : 0 };
}
// Une personne reçue : { nom, chat }. Un profil illisible garde une place, sans jamais faire planter la page.
export const vu = (p) => ({ nom: (p && typeof p.nom === 'string' && cleanNom(p.nom)) || '', chat: chatVu(p && p.chat) });
