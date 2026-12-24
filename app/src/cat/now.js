// Le chat d'aujourd'hui, comme on le dessine : son état (state.js) et son étape (bonsai/growth.js), recalculés à partir de
// l'historique, jamais enregistrés. Tous les écrans passent par ici : celui qui oublierait l'étape montrerait un autre chat.
import { growthOf } from '../bonsai/growth';
import { catState, drawState } from './state';

export const stageOf = (S) => growthOf(S).st;
// st : son état, s'il est déjà calculé. Sans la date (T), on ne donne que son étape.
export const nowOf = (S, T, st = T ? catState(S, T) : null) => ({ ...(st ? drawState(st) : null), stage: stageOf(S) });
