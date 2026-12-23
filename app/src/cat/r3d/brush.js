// La touche de pinceau : une image qui se répète, faite de milliers de coups. r : la valeur ; g, b : l'inclinaison
// (chaque coup prend la lumière à sa façon) ; a : de grandes nuées.
export function brushStrokes(size = 256) {
  const c = typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); let s = 7;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, size, size); g.lineCap = 'round';
  for (let i = 0; i < 3600; i++) {
    const x = r() * size, y = r() * size, l = (10 + r() * 34) * (size / 512), a = (r() - 0.5) * 0.9, w = (2.2 + r() * 5.5) * (size / 512), v = 128 + (r() - 0.5) * 150, t = 128 + (r() - 0.5) * 190, b = 128 + (r() - 0.5) * 190, bend = (r() - 0.5) * 10;
    g.strokeStyle = `rgba(${v | 0},${t | 0},${b | 0},${0.35 + r() * 0.5})`; g.lineWidth = w;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { const X = x + ox, Y = y + oy; if (X < -60 || X > size + 60 || Y < -60 || Y > size + 60) continue; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + (Math.cos(a) * l) / 2, Y + (Math.sin(a) * l) / 2 + bend, X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); }
  }
  const d = g.getImageData(0, 0, size, size).data, out = new Uint8Array(d.length), K = (2 * Math.PI) / size;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const p = (j * size + i) * 4; out[p] = d[p]; out[p + 1] = d[p + 1]; out[p + 2] = d[p + 2]; const x = i * K, y = j * K; out[p + 3] = 128 + 42 * (Math.sin(x * 2 + 1.7 * Math.sin(y * 3)) * 0.5 + Math.sin(y * 3 + 1.3 * Math.sin(x * 2 + 1)) * 0.5 + 0.6 * Math.sin(x * 5 + y * 4 + 2 * Math.sin(x * 3)) + 0.5 * Math.sin(y * 7 - x * 3)); }
  return out;
}
