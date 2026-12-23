// Les doigts posés sur ce qu'on tient, sans écran (testé dans scripts/fingers.test.mjs) : un seul le déplace ; deux le
// déplacent (leur milieu) et le tournent (leur angle). Poser un doigt de plus, ou en lever un, ne fait rien sauter.
const CLOSE = 14, APART = 44; // deux doigts serrés ne disent pas de combien on tourne : rien, puis de plus en plus

export function createFingers() {
  let who = '', mid = null, ang = 0, at = null;
  return {
    // le geste part de ce point (sinon : du milieu des doigts)
    start(x, y) { who = ''; mid = null; at = [x, y]; },
    // P : [[identifiant, x, y], …] (les doigts posés) ; rend { x, y (le point qui guide), da (de combien tourner, dans le
    // sens des aiguilles d'une montre) }
    track(P) {
      const [a, b] = [...P].sort((p, q) => p[0] - q[0]), key = b ? a[0] + '+' + b[0] : String(a[0]), m = b ? [(a[1] + b[1]) / 2, (a[2] + b[2]) / 2] : [a[1], a[2]], t = b ? Math.atan2(b[2] - a[2], b[1] - a[1]) : 0;
      let da = 0;
      if (!at) at = m;
      else if (key === who) {
        at = [at[0] + m[0] - mid[0], at[1] + m[1] - mid[1]];
        if (b) da = Math.atan2(Math.sin(t - ang), Math.cos(t - ang)) * Math.max(0, Math.min(1, (Math.hypot(b[1] - a[1], b[2] - a[2]) - CLOSE) / (APART - CLOSE)));
      }
      who = key; mid = m; ang = t;
      return { x: at[0], y: at[1], da };
    },
    end() { who = ''; mid = at = null; },
  };
}
