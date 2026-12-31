// Le morceau Firebase (nuage.js) : il n'arrive que si la personne a un profil, ou se sert de la page Amis. Sans internet, il
// peut manquer : la page montre alors la dernière liste connue, et on le redemande la fois d'après.
import { load as load3D } from '../cat/lazy3d';
let coming = null, cloud = null;
// EXPO_PUBLIC_AMIS_EMU : seulement pour les essais, l'app construite parle à l'émulateur de cet ordinateur (scripts/regles.mjs).
const EMU = process.env.EXPO_PUBLIC_AMIS_EMU ? { auth: 'http://127.0.0.1:9099', host: '127.0.0.1', port: 8085, projectId: 'demo-newday' } : undefined;
const load = () => coming || (coming = import('./nuage').catch((e) => { coming = null; const x = new Error('offline'); x.kind = 'offline'; x.from = e; throw x; }));
export const getCloud = () => load().then((m) => cloud || (cloud = m.openCloud({ emu: EMU })));
export const eraseLost = (account) => load().then((m) => m.eraseOther(account, { emu: EMU }));
export const loadVisite = () => Promise.all([import('./Visite'), load3D()]).then(([m]) => m.default); // (l'écran d'une visite, avec la 3D qu'il lui faut : seulement quand on en fait une)
export const cloudHere = () => cloud; // s'il est déjà ouvert
