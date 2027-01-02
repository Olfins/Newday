// Les post-it du tableau de tâches, prêts à dessiner (board.js). La case de chacun est retenue sur cet appareil : un post-it ne
// change jamais de place parce qu'une autre tâche arrive ou s'en va.
import { useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notesOf, openTasks, slotsOf } from './board';

const KEY = 'newday.tableau'; // des identifiants et des numéros de case, rien d'autre
let slots = null;
const read = (x) => { try { const o = JSON.parse(x); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };

// hold : on regarde ailleurs (la vue en grand est ouverte) ; la pièce garde ses post-it, et se met à jour après, d'un coup.
// Rend la liste (notesOf), ou null tant qu'elle n'est pas lue.
export function useNotes(S, hold = false) {
  const [ready, setReady] = useState(!!slots), last = useRef(null), ids = openTasks(S).map((x) => x.id), key = ids.join();
  useEffect(() => { let off = false; if (!slots) AsyncStorage.getItem(KEY).catch(() => null).then((x) => { slots = slots || read(x); if (!off) setReady(true); }); return () => { off = true; }; }, []);
  const at = useMemo(() => (ready ? slotsOf(ids, slots) : null), [ready, key]);
  useEffect(() => { if (at && JSON.stringify(at) !== JSON.stringify(slots)) { slots = at; AsyncStorage.setItem(KEY, JSON.stringify(at)).catch(() => {}); } }, [at]);
  const list = useMemo(() => (at ? notesOf(ids, at) : null), [at]);
  if (!hold || !last.current) last.current = list;
  return last.current;
}
