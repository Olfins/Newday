// La vignette d'un article de l'appartement (la boutique, l'inventaire, la réglette, le panier) : elle remplit son cadre.
// Hors du web : le dessin des meubles en images. Sur le web (ItemPic.web.js) : les meubles en volume, déjà photographiés.
import React from 'react';
import { SvgXml } from 'react-native-svg';
import { PICS } from './free';
import { itemOf } from './home';
import { itemSvg } from './roomArt';

const thumbs = new Map();
function xmlOf(id, tint, duvet) {
  const k = id + '|' + (tint || '') + '|' + (/^(bed|duvet)/.test(id) ? duvet || '' : '');
  if (!thumbs.has(k)) thumbs.set(k, itemOf(id) ? itemSvg(id, tint, duvet) : PICS[id]
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 46"><rect x="16" y="8" width="20" height="30" fill="#F3E3D3" stroke="#2A1F1A" stroke-width="1.4"/><rect x="18.5" y="10.5" width="15" height="25" fill="${PICS[id].c}"/><path d="M18.5 30 l5-7 4 4 6-8 v16 h-15Z" fill="${PICS[id].d}"/></svg>`
    : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 46"><path d="M8 30 L44 30 L40 18 L12 18 Z" fill="#EADFC4" stroke="#2A1F1A" stroke-width="1.4"/><path d="M14 26 h24 M16 22 h20" stroke="#BF9558" stroke-width="2"/></svg>');
  return thumbs.get(k);
}
// tint : la couleur choisie ; duvet : le linge du lit.
export default React.memo(function ItemPic({ id, tint, duvet }) {
  return <SvgXml xml={xmlOf(id, tint, duvet)} width="100%" height="100%" preserveAspectRatio={id.startsWith('wall:') ? 'xMidYMid slice' : 'xMidYMid meet'} />;
});
