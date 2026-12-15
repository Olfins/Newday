// Abonnement à un agenda : règles pures (sans import), testées dans scripts/calurl.test.mjs.

// Le lien d'abonnement collé : webcal:// devient https:// ; seuls les liens https sont acceptés.
export function calUrl(text) {
  const s = (text || '').trim().replace(/^webcal:\/\//i, 'https://');
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/\S+$/i.test(s)) return s; // pour tester en local
  return /^https:\/\/[^\s/]+\.[^\s]+$/i.test(s) ? s : null;
}

// Faut-il relire l'agenda ? Au plus une fois par heure.
export const REFRESH = 3600000;
export const due = (last, now) => !last || now - last >= REFRESH;
