// La finesse suit l'appareil. On compte la durée des images (seulement quand la pièce bouge) : trop lentes deux fois de
// suite, un cran de moins ; si tout est lent même au plus bas, baisser n'y change rien (écran bridé à 30 images par
// seconde pour économiser la batterie, par exemple) et on garde la plus belle finesse qui va aussi vite. Quand tout
// roule, on retente un cran de plus, de moins en moins souvent si ça échoue. Un à-coup isolé ne compte pas.
// js : le temps de calcul de l'image. S'il en prend plus de la moitié, c'est le processeur qui peine : au-delà du premier
// cran, moins de finesse n'y changerait presque rien, sinon une image floue.
// Module pur, testé dans scripts/r3d.test.mjs.
const N = 40, SLOW = 19.5, GOOD = 17.9;

export function createPace({ levels, level = 0, set }) {
  let buf = [], wait = 30, bad = 0, good = 0, need = 8, seen = {}, falling = false, trying = false, held = 0, hold = 120, ema = 16.7, work = 0;
  const go = (l) => { level = l; wait = 14; bad = good = work = 0; buf = []; set(l); };
  return {
    level: () => level, rate: () => 1000 / ema,
    tick(ms, js = 0) {
      if (ms > 250) return; ema += (ms - ema) * 0.06; if (wait > 0) { wait--; return; }
      buf.push(ms); work += js; if (buf.length < N) return;
      const k = Math.ceil(N * 0.95), avg = buf.sort((a, b) => a - b).slice(0, k).reduce((a, b) => a + b, 0) / k, cpu = work > 0.5 * buf.reduce((a, b) => a + b, 0); buf = []; work = 0;
      if (avg <= SLOW) {
        bad = 0; falling = false; held = 0; good++; if (trying && good >= 2) { trying = false; need = 8; }
        if (avg <= GOOD && level > 0 && good >= need) { trying = true; go(level - 1); }
        return;
      }
      good = 0; if (++bad < 2 && avg < 34) return; if (cpu && level > 0) return; if (held > 0) { held--; return; }
      if (trying) { trying = false; need *= 4; }
      if (!falling) { falling = true; seen = {}; } seen[level] = avg;
      if (level < levels - 1) { go(Math.min(levels - 1, level + (avg > 45 ? 2 : 1))); return; }
      const min = Math.min(...Object.values(seen)); let i = 0; while (seen[i] == null || seen[i] > min * 1.08) i++;
      falling = false; held = hold; hold *= 4; if (i !== level) go(i);
    },
  };
}
