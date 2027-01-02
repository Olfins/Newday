// La voix du chat, dans sa carte (HomeCard.js) : une phrase quand on ouvre la pièce, une autre à chaque caresse ou quand une habitude vient
// d'être cochée, puis il se tait. Endormi, il ne parle pas. Ce qu'il dit : speech.js ; ce dont il se souvient d'une fois à l'autre : memory.js.
import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { readMemory, remember } from './memory';
import { nextPhrase } from './speech';

const KEY = 'newday.voix'; // sur cet appareil seulement
let mem = null; // sa mémoire, lue une fois
const recall = () => (mem ? Promise.resolve(mem) : AsyncStorage.getItem(KEY).catch(() => null).then((x) => (mem = mem || readMemory(x))));
const note = (text) => { mem = remember(mem || readMemory(null), text); AsyncStorage.setItem(KEY, JSON.stringify(mem)).catch(() => {}); };

// make() : { S, T, st, age } du moment. Rend { said : { id, text, vars, n } ou null, speak(why), onLife (ce qu'il fait, dit par la pièce), onSaid (sa bulle est finie) }.
export function useVoice(make) {
  const [said, setSaid] = useState(null), now = useRef(make); now.current = make;
  const V = useRef({ life: null, ready: !!mem, met: false, why: 'open', n: 0, said: null }).current;
  const set = (x) => { V.said = x; setSaid(x); };
  const speak = useCallback((why) => {
    if (!V.met && why === 'cheer') { V.why = why; return null; } // (la pièce s'ouvre : il le dira en nous voyant)
    const { S, T, st, age } = now.current(), doing = V.life ? V.life.doing : null, p = nextPhrase(S, T, st, new Date().getHours(), { age, doing, why, recent: mem ? mem.dit : [] });
    if (!p) return null; if (p.id !== 'sleep') note(p.text); const x = { ...p, n: ++V.n, doing }; set(x); return x;
  }, []);
  // la première fois qu'on le voit installé, sa mémoire lue
  const meet = () => { if (V.met || !V.ready || !V.life || V.life.moving || !V.life.doing) return; V.met = true; speak(V.why); };
  useEffect(() => { let on = true; recall().then(() => { if (on) { V.ready = true; meet(); } }); return () => { on = false; }; }, []);
  // (il s'endort, ou il passe à autre chose : ce qu'il disait ne va plus avec ce qu'il fait)
  const onLife = useCallback((l) => { V.life = l; if (V.said && !l.moving && l.doing !== V.said.doing && V.said.id !== 'done' && V.said.id !== 'some') set(null); meet(); }, []);
  const onSaid = useCallback((n) => { if (V.said && V.said.n === n) set(null); }, []);
  return { said, speak, onLife, onSaid };
}
