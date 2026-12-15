// Le relais Newday (dossier relay/ du dépôt, un Cloudflare Worker) : lit les agendas pour le site
// et envoie les rappels quand la page est fermée. Règles pures (sans import), testées dans
// scripts/relay.test.mjs.
export const RELAY = 'https://newday-relay.viktor619chernenko.workers.dev';
// Clé publique des notifications (la clé privée est un secret du relais).
export const PUSH_KEY = 'BNNq9QMmyteGJOAUzNJcpZDRxfyY2LTBBpZKlCgkW34q0ZZdAPWMpz6HF1Csb0WTZgMWTVfP-yPErNMfDX5X5s0';

// Un lien local (pour tester) se lit directement ; les autres passent par le relais.
export const viaRelay = (url) => (/^http:\/\/(localhost|127\.0\.0\.1)[:/]/i.test(url) ? url : RELAY + '/ics?u=' + encodeURIComponent(url));

// Code de réponse du relais -> erreur affichée par la carte Agenda.
export const relayErr = (status) => (status === 404 ? 'gone' : status === 422 ? 'notcal' : status === 400 ? 'url' : 'server');

// Clé en base64url -> octets (pour pushManager.subscribe).
export function keyBytes(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

// Faut-il renvoyer la liste des rappels au relais ? Oui si elle a changé, et au moins toutes les
// 6 heures (le relais oublie un appareil resté muet 45 jours).
export const RESEND = 6 * 3600000;
export const mustSend = (last, body, now) => !last || last.body !== body || now - last.at >= RESEND;
