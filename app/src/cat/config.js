// Tous les réglages de l'état du chat, au même endroit. Les taux vont de 0 (rien) à 1 (tout ce qui est prévu).
export const CONFIG = {
  window: 7, // jours pris en compte (sans les jours off)
  grace: 7, // jours après l'arrivée du chat pendant lesquels rien ne se dégrade
  minDays: 4, // une habitude présente moins de jours que ça dans la fenêtre ne peut qu'aider

  // Sport : le poids (0 à 3) est le nombre de semaines « sans » parmi les dernières.
  sport: { idle: 0.35, weeks: 3 },
  // Soin : au-dessus de clean, il est impeccable ; sous rough, le poil s'abîme.
  care: { clean: 0.6, rough: 0.35 },
  // Alimentation : au-dessus de high, il déborde d'énergie ; sous low, il a un petit creux.
  food: { high: 0.6, low: 0.35 },
  // Intellectuel : une habitude est tenue à partir de ce taux ; chaque habitude tenue ajoute un niveau de parole.
  speech: { held: 0.6, max: 3 },
};
