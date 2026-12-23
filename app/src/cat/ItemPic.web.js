// La vignette d'un article de l'appartement, sur le web : le meuble en volume, photographié d'avance dans toutes ses
// couleurs (public/pieces, voir sheets.js et scripts/vignettes.mjs). Elle remplit son cadre sans se déformer.
import React from 'react';
import { cellOf, fileOf, PIECES, SHOT_H, SHOT_W } from './sheets';

export default React.memo(function ItemPic({ id, tint, duvet }) {
  const { n, i } = cellOf(id, tint, duvet), fit = id.startsWith('wall:') ? 'slice' : 'meet';
  return (
    <svg viewBox={`0 0 ${SHOT_W} ${SHOT_H}`} width="100%" height="100%" preserveAspectRatio={'xMidYMid ' + fit} style={{ display: 'block', overflow: 'hidden' }} aria-hidden="true">
      <svg x="0" y="0" width={SHOT_W} height={SHOT_H} viewBox={`${i * SHOT_W} 0 ${SHOT_W} ${SHOT_H}`}><image href={PIECES + fileOf(id)} width={SHOT_W * n} height={SHOT_H} /></svg>
    </svg>
  );
});
