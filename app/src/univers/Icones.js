// Les icônes au trait fin du design « Univers » (les tracés viennent des maquettes).
import React from 'react';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { categoryOf } from '../cat/categories';

const I = {
  day: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  week: '<path d="M5 6.500h14M5 12h14M5 17.500h9"/>',
  cal: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M12 3.5V9M12 15v5.500M3.500 12H9M15 12h5.500"/>',
  tree: '<path d="M5 20V5l4 3.500h6L19 5v15z"/><path d="M9.500 13v.5M14.500 13v.5M11 16.500h2"/>',
  shop: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  mine: '<path d="M4 9h16v10H4zM4 9l2-4h12l2 4M10 13h4"/>',
  amis: '<circle cx="9" cy="9" r="3"/><path d="M3.500 19c0-3 2.500-5 5.500-5s5.500 2 5.500 5M15 6.300a3 3 0 0 1 0 5.400M17 14.500c2 .6 3.500 2.300 3.500 4.500"/>',
  pomo: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M10 3h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', ok: '<path d="m6 12.500 4 4 8-9"/>', left: '<path d="m14 6-6 6 6 6"/>', right: '<path d="m10 6 6 6-6 6"/>', down: '<path d="m6 10 6 6 6-6"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
  grid: '<path d="M4 5h16v15H4zM4 10h16M9.300 10v10M14.700 10v10"/>', dots: '<path d="M5.500 12v.01M12 12v.01M18.500 12v.01" stroke-width="2.600"/>',
  gear: '<circle cx="12" cy="12" r="2.800"/><path d="M12 3.200v2.400M12 18.400v2.400M3.200 12h2.400M18.400 12h2.400M5.800 5.800l1.700 1.700M16.500 16.500l1.700 1.700M5.800 18.200l1.700-1.700M16.500 7.500l1.700-1.700"/><circle cx="12" cy="12" r="6.400"/>',
  place: '<path d="M12 21c-4-4.600-6.500-8-6.500-11.200a6.500 6.500 0 0 1 13 0C18.500 13 16 16.400 12 21z"/><circle cx="12" cy="9.800" r="2.300"/>', search: '<circle cx="11" cy="11" r="6"/><path d="m15.500 15.500 4.500 4.500"/>',
  help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.600 9.600a2.500 2.500 0 1 1 3.500 2.300c-.8.4-1.100.9-1.100 1.800M12 16.700v.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>', away: '<path d="M4 12a8 7 0 0 1 16 0zM12 5V3.500M12 12v7a1.800 1.800 0 0 1-3.500 0"/>', bed: '<path d="M19.500 14.500A7.500 7.500 0 1 1 11 4.600a6 6 0 0 0 8.500 9.900z"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500a2 2 0 0 0 4 0"/>', bin: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7"/>', pen: '<path d="m4.500 19.500 1-4.200L16 4.800a2.100 2.100 0 0 1 3.200 3.200L8.700 18.500z"/>',
  // les habitudes : la salle, puis une icône par catégorie (jamais devinée d'après le nom)
  gym: '<path d="M3 12h18M6 7.500v9M18 7.500v9M8.800 9.500v5M15.200 9.500v5"/>', sport: '<path d="M3 12h18M6 7.500v9M18 7.500v9M8.800 9.500v5M15.200 9.500v5"/>',
  tete: '<path d="m3 10 9-4.500 9 4.500-9 4.500zM7 12.300V16c1.500 1.300 3 1.900 5 1.900s3.500-.6 5-1.900v-3.700M21 10v5"/>',
  repas: '<path d="M4 11.500h16c0 4-3 7-6 7.500h-4c-3-.5-6-3.500-6-7.500zM9 8c0-1.500 1-1.500 1-3M14 8c0-1.500 1-1.500 1-3"/>',
  soin: '<path d="M12 4c3.200 4 5.500 6.600 5.500 9.700a5.500 5.500 0 0 1-11 0C6.500 10.600 8.800 8 12 4zM9.300 14a2.800 2.800 0 0 0 2.400 2.700"/>',
  autre: '<path d="M12 4.500c.7 4.400 2.600 6.500 7.500 7.500-4.900 1-6.800 3.100-7.500 7.500-.7-4.400-2.600-6.500-7.500-7.500 4.900-1 6.800-3.100 7.500-7.500z"/>',
};
export const Ic = React.memo(function Ic({ n, size = 22, color = C.tx, w = 1.6 }) {
  return <SvgXml width={size} height={size} xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`} />;
});
export const habitIcon = (h, gymId) => (h.id === gymId ? 'gym' : categoryOf(h));
export const trace = (n) => I[n];
