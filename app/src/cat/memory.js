// Ce dont le chat se souvient sur cet appareil : ses dernières phrases, pour ne pas se répéter, même après avoir fermé l'app.
// Rien ici n'est synchronisé : ce n'est pas un changement de la personne. Les phrases sont gardées sans les noms ({x}).
// Module pur, testé dans scripts/speech.test.mjs ; la lecture et l'écriture sont dans useVoice.js.
export const SAID = 40;
export function readMemory(text) {
  let o = null; try { o = JSON.parse(text); } catch (e) { /* une mémoire neuve */ }
  const dit = o && Array.isArray(o.dit) ? o.dit.filter((x) => typeof x === 'string').slice(-SAID) : [];
  return { dit };
}
// Il vient de dire cette phrase (la dernière de la liste est la plus récente).
export const remember = (m, text) => ({ ...m, dit: [...m.dit.filter((x) => x !== text), text].slice(-SAID) });
