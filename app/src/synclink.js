// Lien « Ajouter un appareil » de la synchro : https://…/Newday/#sync=<clé>.
// La clé est après le #, une partie de l'adresse que le navigateur n'envoie jamais au serveur.
// Règles pures (sans import), testées dans scripts/synclink.test.mjs.

export const syncLink = (base, token) => base + '#sync=' + token;

// L'heure d'une modification (S.u), qui dit à la synchro quel appareil a changé : toujours après la précédente (u), même si
// l'horloge de l'appareil retarde. quiet : ce n'est pas l'utilisateur (le chat a poussé sa gamelle) : elle ne change pas, sinon
// deux appareils ouverts se croiraient modifiés tous les deux, et l'app demanderait lequel garder.
export const stampOf = (u, now, quiet) => (quiet ? u : Math.max(now, (u || 0) + 1));

// La clé GitHub dans un texte collé : la clé seule, ou un lien de synchro.
export function tokenFrom(text) {
  const s = (text || '').trim();
  const m = s.match(/(ghp_[A-Za-z0-9]+|github_pat_[A-Za-z0-9_]+)/);
  if (m) return m[1];
  const h = s.match(/#sync=([^&\s]+)/);
  return h ? decodeURIComponent(h[1]) : s;
}
