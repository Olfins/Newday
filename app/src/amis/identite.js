// Un seul profil d'ami par personne, sur tous ses appareils. Module pur, testé dans scripts/amis.test.mjs.
//
// Le compte est gardé dans les données de l'app : S.amis = { id, secret }. Il suit donc la synchro et la sauvegarde, et le
// deuxième appareil se connecte au même. id et secret sont tirés au hasard ; le secret ne se montre jamais.
// S.amis.partis : les profils supprimés exprès (leur id). Sans cette marque, un appareil en retard, ou une vieille
// sauvegarde, ferait revenir un profil qu'on ne veut plus.
const hex = (a) => Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
// fill(octets) les remplit au hasard (crypto.getRandomValues) : 128 bits pour l'identifiant, 192 pour le secret.
export const newAccount = (fill) => ({ id: hex(fill(new Uint8Array(16))), secret: hex(fill(new Uint8Array(24))) });

const valid = (a) => !!a && typeof a === 'object' && /^[0-9a-f]{32}$/.test(a.id) && /^[0-9a-f]{48}$/.test(a.secret);
export const gonesOf = (S) => { const a = S && S.amis; return a && Array.isArray(a.partis) ? [...new Set(a.partis.filter((x) => typeof x === 'string'))].sort() : []; };
// Mon compte dans ces données, ou null (jamais créé, illisible, ou supprimé exprès).
export const accountOf = (S) => { const a = S && S.amis; return valid(a) && !gonesOf(S).includes(a.id) ? { id: a.id, secret: a.secret } : null; };
const pack = (acc, gones) => (acc || gones.length ? { ...acc, ...(gones.length ? { partis: gones } : null) } : undefined);
const put = (S, acc, gones) => { const n = { ...S }, a = pack(acc, gones); if (a) n.amis = a; else delete n.amis; return n; };

// Des données vont en remplacer d'autres (synchro, conflit, sauvegarde) : keep, celles qui restent ; drop, celles qui s'en vont.
// Un profil que seul drop connaît est repris. Si les deux en ont un, celui de keep reste. Un profil supprimé ne revient pas.
// Rend keep lui-même s'il n'y a rien à reprendre.
export function carry(keep, drop) {
  const gones = [...new Set([...gonesOf(keep), ...gonesOf(drop)])].sort(), alive = (a) => (a && !gones.includes(a.id) ? a : null);
  const had = accountOf(keep), acc = alive(had) || alive(accountOf(drop));
  if ((acc && acc.id) === (had && had.id) && gones.length === gonesOf(keep).length) return keep;
  return put(keep, acc, gones);
}
// Une sauvegarde restaurée : ce qui est sur l'appareil passe d'abord. Le profil actuel reste ; sans lui, celui du fichier revient.
export const restored = (file, now) => { const w = carry({ amis: now && now.amis }, file); return put(file, accountOf(w), gonesOf(w)); };
// Les deux côtés ont chacun leur profil : garder l'un, c'est perdre l'autre.
export const twoAccounts = (a, b) => { const x = accountOf(a), y = accountOf(b), g = [...gonesOf(a), ...gonesOf(b)]; return !!(x && y && x.id !== y.id && !g.includes(x.id) && !g.includes(y.id)); };
// Le choix fait dans un conflit : { data, lost }. lost : le compte à supprimer en ligne ; sa marque l'empêche de revenir.
export function settle(keep, drop) {
  if (!twoAccounts(keep, drop)) return { data: carry(keep, drop), lost: null };
  const lost = accountOf(drop); return { data: carry(keep, { amis: { partis: [...gonesOf(drop), lost.id] } }), lost };
}

// ---- Actions (sur la copie reçue de update) ----
export function setAccount(s, acc) { s.amis = pack(acc, gonesOf(s)); }
export function dropAccount(s, id) { const a = accountOf(s); s.amis = pack(a && a.id !== id ? a : null, [...new Set([...gonesOf(s), id])].sort()); }

// Ce qu'il reste à faire. L : ce que l'appareil retient (useAmis.js) : { id, step } ; step : « create » (on a appuyé sur « Créer mon
// profil ») ou « erase » (sur « Supprimer »). Chaque étape est enregistrée avant la suivante : coupé au milieu, on reprend là.
// - account : tirer un compte au hasard et l'enregistrer ;   - create : le créer en ligne, avec le code et le profil ;
// - wait : la synchro d'abord (le profil est peut-être déjà sur l'autre appareil ; et l'autre doit apprendre que celui-ci arrive) ;
// - join : se connecter au compte, sans jamais le créer ;   - erase : tout supprimer en ligne ;   - forget : c'est fait ;   - none.
export function stepOf(S, L, sync, now) {
  const acc = accountOf(S), mine = !!acc && L.id === acc.id;
  if (L.step === 'erase') return mine ? 'erase' : 'forget';
  if (L.step === 'create') return acc && !mine ? 'join' : !inSync(sync, S, now) ? 'wait' : acc ? 'create' : 'account';
  return acc ? 'join' : 'none';
}

// La synchro permet-elle d'écrire en ligne ? Éteinte : oui. Allumée : seulement si elle vient de réussir, sans conflit, et si
// les deux côtés ont exactement les mêmes données. (sync.checked ne suffit pas : il est vrai aussi quand la vérification a raté)
export const FRESH = 3 * 60 * 1000; // elle passe toutes les deux minutes
export function inSync(sync, S, now) {
  if (!sync || !sync.ready || !sync.checked || sync.conflict) return false;
  if (!sync.on) return true;
  return sync.status === 'idle' && !sync.err && (sync.base || 0) === ((S && S.u) || 0) && now - (sync.at || 0) < FRESH;
}
