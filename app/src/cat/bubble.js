// La bulle du chat, dans la pièce : elle suit sa tête. Sa taille n'est lue que quand elle change (ResizeObserver) : la
// demander à chaque image obligeait le navigateur à recalculer toute la page une fois de plus, pour rien.
// Module pur (des éléments, des nombres), testé dans scripts/bubble.test.mjs.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), f1 = (v) => Math.round(v * 10) / 10;

export function follower(Watch = globalThis.ResizeObserver) {
  let node = null, size = null, ro = null;
  const read = () => { const b = node && node.firstChild; if (b) size = [b.offsetWidth, b.offsetHeight]; };
  const stop = () => { if (ro) ro.disconnect(); ro = node = null; };
  return {
    // n : la bulle (son texte, puis sa pointe) ; x, top : où elle pointe ; w : la largeur de la pièce ; roof : ce que l'en-tête couvre, en haut
    place(n, [x, top], w, roof = 0) {
      if (n !== node) { stop(); node = n; read(); if (Watch) { ro = new Watch(read); ro.observe(n.firstChild); } } else if (!ro) read();
      const [bw, bh] = size, y = Math.max(roof + bh + 10, top), left = clamp(x - bw / 2, 8, Math.max(8, w - 8 - bw)), k = `${f1(left)},${f1(y)},${f1(x)},${bw}`; if (n._k === k) return; n._k = k;
      n.firstChild.style.transform = `translate(${f1(left)}px,${f1(y - bh)}px)`; n.lastChild.style.transform = `translate(${f1(clamp(x, left + 14, left + bw - 14) - 5.5)}px,${f1(y - 7)}px) rotate(45deg)`;
    },
    stop,
  };
}

// Combien de temps sa bulle reste : SAY_MS à l'écran, sans compter quand on ne la voit pas (il marche, la page dort, on
// arrange la pièce). tick(id : la phrase, on : on pourrait la voir, now) → { on : on la montre, over : elle vient de finir }.
export const SAY_MS = 8000;
export function createAir() {
  let id = null, ms = 0, at = 0, done = false;
  return {
    tick(n, on, now) {
      if (n !== id) { id = n; ms = 0; at = now; done = false; }
      if (on && !done) ms += Math.min(300, now - at);
      at = now; const over = !done && ms >= SAY_MS; if (over) done = true;
      return { on: on && !done, over };
    },
  };
}
