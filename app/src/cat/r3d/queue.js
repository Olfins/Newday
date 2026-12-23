// Une file d'attente : ce qui presse passe devant, n'importe quand ; quelques travaux à la fois seulement, le même jamais
// deux fois ; ce dont on n'a plus besoin en sort. Module pur, testé dans scripts/r3dPortrait.test.mjs.
// run(job) : fait le travail (une promesse) ; wide : combien à la fois.
export function createQueue(run, wide = 2) {
  const wait = new Map(), busy = new Set(); let n = 0;
  function next() {
    while (busy.size < wide && wait.size) {
      let key = null, best = null; for (const [k, w] of wait) if (!best || w.rank < best.rank || (w.rank === best.rank && w.n < best.n)) { key = k; best = w; }
      wait.delete(key); busy.add(key); const done = () => { busy.delete(key); next(); }; let p; try { p = Promise.resolve(run(best.job)); } catch (e) { p = Promise.resolve(); } p.then(done, done);
    }
  }
  return {
    // rank : plus c'est petit, plus ça presse ; redemander change seulement le rang
    ask(key, job, rank = 1) { if (busy.has(key)) return; const w = wait.get(key); if (w) { w.rank = rank; w.job = job; } else wait.set(key, { job, rank, n: ++n }); next(); },
    drop(key) { wait.delete(key); }, size: () => wait.size + busy.size,
  };
}
