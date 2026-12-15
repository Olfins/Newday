// Faut-il rappeler de sauvegarder ? Règle pure (sans import), testée dans scripts/nudge.test.mjs.
// - jamais avec la synchro active (les données sont déjà copiées sur GitHub) ;
// - pas pendant un « Plus tard » ;
// - oui si la dernière sauvegarde a 14 jours ou plus ;
// - jamais sauvegardé : oui seulement si le suivi a commencé il y a 14 jours ou plus.
export const NUDGE_DAYS = 14;
export const SNOOZE_DAYS = 7;
const DAY = 86400000;

export function backupNudge({ syncOn, last, snoozeUntil, since, now }) {
  if (syncOn) return null;
  if (snoozeUntil && snoozeUntil > now) return null;
  if (last) {
    const days = Math.floor((now - last) / DAY);
    return days >= NUDGE_DAYS ? { days } : null;
  }
  const start = since ? new Date(since + 'T00:00:00').getTime() : now;
  return now - start >= NUDGE_DAYS * DAY ? { days: null } : null;
}
