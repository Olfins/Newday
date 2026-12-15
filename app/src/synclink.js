// Lien « Ajouter un appareil » de la synchro : https://…/Newday/#sync=<clé>.
// La clé est après le #, une partie de l'adresse que le navigateur n'envoie jamais au serveur.
// Règles pures (sans import), testées dans scripts/synclink.test.mjs.

export const syncLink = (base, token) => base + '#sync=' + token;

// La clé GitHub dans un texte collé : la clé seule, ou un lien de synchro.
export function tokenFrom(text) {
  const s = (text || '').trim();
  const m = s.match(/(ghp_[A-Za-z0-9]+|github_pat_[A-Za-z0-9_]+)/);
  if (m) return m[1];
  const h = s.match(/#sync=([^&\s]+)/);
  return h ? decodeURIComponent(h[1]) : s;
}
