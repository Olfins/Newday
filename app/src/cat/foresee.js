// La pièce du chat se prépare en coulisse : peu après l'ouverture de l'app, ses meubles et lui se fabriquent à part
// (Room.web.js), et elle s'affiche presque tout de suite quand on vient le voir. Rien d'enregistré, rien d'affiché ici.
import { catOf } from './catalog';
import { layoutOf } from './free';
import { homeOf, wearOf } from './home';
import { ahead } from './Room';
import { catState, drawState } from './state';

export function foresee(S, T) {
  const cat = catOf(S), home = homeOf(S);
  ahead(home, layoutOf(S), cat ? { look: cat.look, state: { ...drawState(catState(S, T)), wear: wearOf(home) } } : null);
}
