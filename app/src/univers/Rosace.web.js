// Le mois en rosace : un pétale de verre par jour, du brun-rouge à l'or selon la part des habitudes faites, la lettre du jour de la semaine
// au pied, et le chat assis au milieu. Les tracés : vitrail.js.
// Toute la part du cercle répond. On touche, ou on garde le doigt posé puis on le glisse de jour en jour (un mouvement rapide fait défiler
// la page, comme partout). Au clavier : un seul arrêt, puis les flèches. Au lecteur d'écran : un bouton par jour, à sa place.
import React, { useEffect, useMemo, useRef } from 'react';
import { letter } from '../dates';
import { sayDay } from '../screens/Calendar';
import { t } from '../i18n';
import { BODY } from './etoffe';
import { dayAt, dayIn, dayPath, initialPath, INK, LEVELS, rays, sector } from './vitrail';

const ALL = { position: 'absolute', inset: 0 };
// Le chat, assis, vu de dos : ses oreilles, son dos, et sa queue posée sur le côté.
const CAT = 'M-25 54C-34 53 -37 45 -35 35C-34 26 -30 19 -24 13C-32 7 -36 -3 -36 -14C-36 -22 -36 -31 -35 -40C-35 -43 -32 -44 -30 -42L-17 -32C-6 -35 6 -35 17 -32L30 -42C32 -44 35 -43 35 -40C36 -31 36 -22 36 -14C36 -3 32 7 24 13C30 19 34 26 35 35C37 45 34 53 25 54Z';
const TAIL = 'M-27 50C-40 54 -47 48 -46 38C-46 33 -44 30 -42 28';

export default function Rosace({ S, T, cm, cd, onPick, size }) {
  const box = useRef(null), drag = useRef(null), n = new Date(+cm.slice(0, 4), +cm.slice(5), 0).getDate(), keyOf = (i) => cm + '-' + String(i + 1).padStart(2, '0');
  const pick = useRef(onPick); pick.current = onPick;
  const days = useMemo(() => Array.from({ length: n }, (_, i) => { const k = keyOf(i), w = (new Date(+cm.slice(0, 4), +cm.slice(5) - 1, i + 1).getDay() + 6) % 7; return { k, i, we: w > 4, l: letter(k), ...dayIn(S, k, T), ...sayDay(S, k, T), ...sector(i, n) }; }), [S, T, cm]);
  const sel = days.find((d) => d.k === cd), rest = days.find((d) => d.k === T) || days[0];
  useEffect(() => {
    const e = box.current; let hold = 0;
    const at = (x, y, loose) => { const r = e.getBoundingClientRect(), u = 388 / r.width; return dayAt((x - r.left - r.width / 2) * u, (y - r.top - r.height / 2) * u, n, loose); };
    const go = (i) => { const g = drag.current; if (i < 0 || (g && g.last === i)) return; if (g) g.last = i; pick.current(keyOf(i)); };
    const start = (x, y, mouse) => { const i = at(x, y); if (i < 0) return; drag.current = { x, y, i, last: -1, on: mouse }; clearTimeout(hold); if (mouse) go(i); else hold = setTimeout(() => { const g = drag.current; if (g) { g.on = true; go(g.i); } }, 170); };
    const move = (x, y) => { const g = drag.current; if (!g) return false; if (!g.on) { if (Math.hypot(x - g.x, y - g.y) > 9) { clearTimeout(hold); drag.current = null; } return false; } go(at(x, y, true)); return true; };
    const end = (tap) => { const g = drag.current; clearTimeout(hold); drag.current = null; if (g && !g.on && tap) pick.current(keyOf(g.i)); };
    const ts = (v) => { if (v.touches.length > 1) { end(false); return; } start(v.touches[0].clientX, v.touches[0].clientY, false); }, tm = (v) => { if (move(v.touches[0].clientX, v.touches[0].clientY) && v.cancelable) v.preventDefault(); };
    const te = (v) => { const g = drag.current; end(true); if (g && v.cancelable) v.preventDefault(); }, tc = () => end(false); // (preventDefault : pas de clic en plus derrière)
    const md = (v) => { if (v.button === 0) start(v.clientX, v.clientY, true); }, mm = (v) => move(v.clientX, v.clientY), mu = () => end(true);
    e.addEventListener('touchstart', ts, { passive: true }); e.addEventListener('touchmove', tm, { passive: false }); e.addEventListener('touchend', te); e.addEventListener('touchcancel', tc);
    e.addEventListener('mousedown', md); window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
    return () => { clearTimeout(hold); e.removeEventListener('touchstart', ts); e.removeEventListener('touchmove', tm); e.removeEventListener('touchend', te); e.removeEventListener('touchcancel', tc); e.removeEventListener('mousedown', md); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); };
  }, [cm, n]);
  const key = (v, i) => { const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[v.key], to = by ? (i + by + n) % n : v.key === 'Home' ? 0 : v.key === 'End' ? n - 1 : v.key === ' ' || v.key === 'Enter' ? i : -1; if (to < 0) return; v.preventDefault(); onPick(keyOf(to)); const b = box.current.querySelector(`[data-jour="${to}"]`); if (b) b.focus({ preventScroll: true }); };
  const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  return (
    <div ref={box} role="radiogroup" aria-label={t('Les jours du mois')} style={{ position: 'relative', width: size, height: size, borderRadius: '50%', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', WebkitTapHighlightColor: 'transparent', cursor: 'pointer' }}>
      <style>{'.nd-jour:focus-visible{outline:3px solid #fff6de;outline-offset:1px}.nd-jour:focus{outline-width:0}.nd-jour:focus-visible{outline-width:3px}'}</style>
      <svg viewBox="-194 -194 388 388" width={size} height={size} aria-hidden style={{ ...ALL, display: 'block', filter: 'drop-shadow(0 10px 18px rgba(0,0,0,.45))' }}>
        <defs>
          {LEVELS.map((c, i) => (i ? <linearGradient key={i} id={'nd-v' + i} gradientUnits="userSpaceOnUse" x1="-150" y1="-170" x2="150" y2="170"><stop offset="0" stopColor={c} /><stop offset=".48" stopColor={c} stopOpacity=".9" /><stop offset="1" stopColor={c} /></linearGradient> : null))}
          <radialGradient id="nd-soleil"><stop offset="0" stopColor="#f2c775" stopOpacity=".55" /><stop offset="1" stopColor="#f2c775" stopOpacity="0" /></radialGradient>
          <clipPath id="nd-rond"><circle r="82" /></clipPath>
        </defs>
        <circle r="192" fill="#0c0a08" /><circle r="191" fill="none" stroke="#4a3324" strokeWidth="5" />
        {days.map((d) => {
          const day = d.kind === 'day', zero = day && d.level === 0, lit = day && !zero, calm = d.kind === 'off' || d.kind === 'rest', p = dayPath(d.i, n), [x, y] = polar(167, d.m), [ix, iy] = polar(95, d.m), [ex, ey] = polar(122, d.m), now = d.k === T;
          const ink = lit ? INK[d.level] : calm ? '#dfe8d6' : d.kind === 'next' ? '#b99c78' : '#fdebcb';
          return (
            <g key={d.k}>
              <path d={p} fill={lit ? `url(#nd-v${d.level})` : calm ? '#2c4034' : d.kind === 'next' ? '#1a1410' : '#0c0a08'} stroke={zero ? '#a07c58' : calm ? '#58735f' : d.kind === 'next' ? '#4b3828' : 'none'} strokeWidth={zero ? 1.5 : 1} strokeDasharray={zero ? '3 3' : undefined} />

              <path d={initialPath(d.i, n)} fill={now ? '#f3c05b' : d.we ? '#5b1a22' : '#22352a'} />
              <text x={ix} y={iy} dy=".34em" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily={BODY} fill={now ? '#241608' : '#f5dfb8'}>{d.l}</text>
              <text x={x} y={y} dy=".34em" textAnchor="middle" fontSize="14.5" fontWeight="700" fontFamily={BODY} fill={ink} style={{ fontFeatureSettings: '"lnum"' }}>{d.i + 1}</text>
              {d.kind === 'off' ? <path transform={`translate(${polar(142, d.m)}) scale(.6) translate(-12 -12)`} d="M19.500 14.500A7.500 7.500 0 1 1 11 4.600a6 6 0 0 0 8.500 9.900z" fill="#dfe8d6" /> : null}
              {d.n ? <circle cx={ex} cy={ey} r="3.4" fill="#fff6de" stroke="#241608" strokeWidth="1.5" /> : null}
            </g>
          );
        })}
        <g clipPath="url(#nd-rond)">
          {rays().map((r, i) => <path key={i} d={r.d} fill={r.c} />)}
          <circle r="82" cy="6" fill="url(#nd-soleil)" />
          <rect x="-90" y="55" width="180" height="40" fill="#1a120e" /><path d="M-90 55H90" stroke="#a8692d" strokeWidth="1.6" />
          <path d={TAIL} fill="none" stroke="#0c0a08" strokeWidth="9" strokeLinecap="round" /><path d={CAT} fill="#0c0a08" />
        </g>
        <circle r="83" fill="none" stroke="#0c0a08" strokeWidth="3" />
        {sel ? <path d={dayPath(sel.i, n)} fill="none" stroke="#fff6de" strokeWidth="3.6" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 5px #ffd873)' }} /> : null}
      </svg>
      {days.map((d) => {
        const [x, y] = polar(143, d.m), on = d.k === cd;
        return <div key={d.k} className="nd-jour" data-jour={d.i} role="radio" aria-checked={on} aria-label={d.said + (d.k === T ? ', ' + t('aujourd’hui') : '')} tabIndex={(sel ? on : d === rest) ? 0 : -1} onKeyDown={(v) => key(v, d.i)} onClick={(v) => { if (!v.detail) onPick(d.k); }}
          style={{ position: 'absolute', left: 50 + x / 3.88 + '%', top: 50 + y / 3.88 + '%', width: '8.4%', height: '23%', borderRadius: 14, transform: `translate(-50%,-50%) rotate(${(d.m * 180) / Math.PI + 90}deg)` }} />;
      })}
    </div>
  );
}
