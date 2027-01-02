// Les petits mots qui attendent dans l'onglet Chat, jusqu'à « Compris » : des pièces rendues (achats du bonsaï, cat/home.js, ou d'un
// compagnon plus ancien, store.js) et la tenue offerte au Mini-boss. Chacun : { id, title, text, seen(s) : ce que « Compris » enregistre }.
import { t } from '../i18n';
import { catOf } from './catalog';

// low : l'inventaire est plus bas sur la même page (les anciens designs).
export function avisOf(S, low) {
  const L = S.lib || {}, n1 = L.back && !L.back.seen ? L.back.n : 0, n2 = L.back2 && !L.back2.seen ? L.back2.n : 0, old = S.tree && S.tree.refund && !S.tree.refundSeen ? S.tree.refund : 0, x = (catOf(S) || {}).name || t('Ton chat');
  return [
    n1 && { id: 'back', title: t('Tes pièces te reviennent'), text: t('Le bonsaï laisse la place à ton chat. Les {n} pièces dépensées pour ses pots, feuillages et décorations te sont rendues. Tes murs, objets et paysages sont gardés.', { n: n1 }), seen: (s) => { s.lib.back.seen = 1; } },
    n2 && { id: 'back2', title: t('Ta pièce se libère'), text: t('Tu peux maintenant tout déplacer, et même la fenêtre. Ton canapé, ta table et ta commode te sont offerts. Les couleurs de canapé sont devenues gratuites, et trois objets quittent la boutique : les {n} pièces dépensées te sont rendues.', { n: n2 }), seen: (s) => { s.lib.back2.seen = 1; } },
    old && { id: 'refund', title: t('Le compagnon laisse sa place'), text: t('Les {n} pièces dépensées pour l’ancien compagnon te sont rendues. Elles t’attendent dans la boutique.', { n: old }), seen: (s) => { s.tree.refundSeen = 1; } },
    L.gift && { id: 'gift', title: t('Un cadeau pour le patron'), text: low ? t('{x} est Mini-boss : son habit et sa robe sont dans ton inventaire, plus bas sur cette page. À toi de choisir s’il les porte.', { x }) : t('{x} est Mini-boss : son habit et sa robe sont dans ton inventaire. À toi de choisir s’il les porte.', { x }), seen: (s) => { delete s.lib.gift; } },
  ].filter(Boolean);
}
