// Le code ami : huit signes faciles à lire (ni I, ni L, ni O, ni 0, ni 1), montrés « ABCD-2345 », et le lien qui le porte.
// Module pur, testé dans scripts/amis.test.mjs.
export const SIGNS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LEN = 8;
const GOOD = new RegExp('^[' + SIGNS + ']{' + CODE_LEN + '}$');

// Un nouveau code. fill(octets) les remplit au hasard (crypto.getRandomValues). Un octet trop grand est jeté : tous les
// signes ont ainsi la même chance.
export function newCode(fill) {
  const top = 256 - (256 % SIGNS.length); let out = '';
  while (out.length < CODE_LEN) for (const b of fill(new Uint8Array(16))) if (b < top && out.length < CODE_LEN) out += SIGNS[b % SIGNS.length];
  return out;
}

export const isCode = (c) => typeof c === 'string' && GOOD.test(c);
export const showCode = (c) => (isCode(c) ? c.slice(0, 4) + '-' + c.slice(4) : '');

// Ce qu'on tape ou colle : le code (minuscules, espaces et tirets acceptés) ou le lien entier. '' si ce n'est pas un code.
export function codeFrom(text) {
  const s = String(text || ''), m = s.match(/#ami=([^&\s#]*)/i); let c = m ? m[1] : s;
  try { c = decodeURIComponent(c); } catch (e) {}
  c = c.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return isCode(c) ? c : '';
}
// Pendant qu'on tape : le tiret se met tout seul. Un lien, ou un texte trop long, reste comme il est.
export function typing(text) {
  const s = String(text || ''); if (/[:/#=]/.test(s)) return s;
  const c = s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return c.length > CODE_LEN ? s : c.length > 4 ? c.slice(0, 4) + '-' + c.slice(4) : c;
}

// Le lien à partager. Le code est après le # : le navigateur ne l'envoie jamais au serveur.
export const friendLink = (base, code) => base + '#ami=' + code;
