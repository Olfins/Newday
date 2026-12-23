// Les petits bruits de la pièce, faits à la volée (Web Audio) : prendre, poser, cogner, ranger. Discrets, et
// coupables (s.lib.free.mute). Sans Web Audio (téléphone natif), rien.
let ctx = null, last = {}, asked = false;
const AC = () => (typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null);

// À appeler à la fin d'un geste (le navigateur n'ouvre le son qu'après un geste). Le son déjà ouvert est réveillé
// tout de suite ; sinon on l'ouvrira au calme (idle) : l'ouvrir peut bloquer l'image un long moment sur certains
// appareils, jamais pendant un geste ni pendant qu'un meuble tombe.
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* rien */ } } return; }
  asked = true;
}
// À appeler quand rien ne bouge et que personne ne touche la pièce. On l'ouvre hors de l'image en cours, quand le
// navigateur n'a rien d'autre à faire ; si entre-temps on a repris un meuble (calm() faux), ce sera pour le prochain calme.
let pending = 0;
export function idle(mute, calm) {
  if (ctx || !asked || mute || pending) return;
  const A = AC();
  if (!A) { asked = false; return; }
  const open = () => {
    pending = 0;
    if (ctx || !asked || (calm && !calm())) return;
    try { ctx = new A(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; asked = false; }
  };
  pending = typeof requestIdleCallback === 'function' ? requestIdleCallback(open, { timeout: 1500 }) : setTimeout(open, 80);
}

function tone(f0, f1, dur, vol, type = 'sine', at = 0) {
  const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
function thump(vol, f, dur) {
  const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; lp.type = 'lowpass'; lp.frequency.value = f; g.gain.value = vol;
  s.connect(lp).connect(g).connect(ctx.destination); s.start();
}

// Un ronron : un souffle grave, qui bat vingt-cinq fois par seconde.
function purr() {
  const T = 1.5, n = Math.floor(ctx.sampleRate * T), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) { const s = i / ctx.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.max(0, Math.sin(s * 2 * Math.PI * 25)) ** 2 * Math.sin((Math.PI * i) / n); }
  const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; lp.type = 'lowpass'; lp.frequency.value = 210; g.gain.value = 0.42;
  s.connect(lp).connect(g).connect(ctx.destination); s.start();
}

// type : grab, land (v : la vitesse), hit, tick (un cran : le meuble qui tourne est droit), store, bring, purr ;
// m : le poids (les lourds sonnent plus bas).
export function play(type, v = 1, m = 5, mute = false) {
  if (mute || !ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (last[type] && now - last[type] < (type === 'hit' ? 0.12 : type === 'purr' ? 1.1 : 0.05)) return;
  last[type] = now;
  const low = Math.min(1, Math.log(1 + m) / Math.log(120)); // 0 : léger, 1 : très lourd
  try {
    if (type === 'grab') tone(620 - 260 * low, 420 - 200 * low, 0.07, 0.05);
    else if (type === 'land') { const a = Math.min(1, v / 7); if (a < 0.08) return; tone(170 - 80 * low, 60, 0.12, 0.09 * a + 0.02); thump(0.1 * a, 500 - 250 * low, 0.08); }
    else if (type === 'hit') tone(240 - 90 * low, 140, 0.06, 0.035, 'triangle');
    else if (type === 'tick') tone(1150 - 450 * low, 700 - 300 * low, 0.03, 0.03, 'triangle');
    else if (type === 'store') { tone(380, 760, 0.09, 0.05); tone(760, 980, 0.06, 0.03, 'sine', 0.06); }
    else if (type === 'bring') { tone(520, 300, 0.1, 0.045); }
    else if (type === 'purr') purr();
  } catch (e) { /* le son n'est qu'un plus */ }
}
