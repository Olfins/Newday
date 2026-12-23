// La forge dans un fil à part (Web Worker) : une demande, une réponse. Les tableaux changent de main sans être recopiés.
import { FORGE } from './forge.js';

const buffers = (x, out = new Set()) => { if (ArrayBuffer.isView(x)) out.add(x.buffer); else if (x && typeof x === 'object') for (const v of Object.values(x)) buffers(v, out); return out; };
self.onmessage = (e) => {
  const { n, kind, args } = e.data;
  try { const r = FORGE[kind](...args); self.postMessage({ n, r }, [...buffers(r)]); } catch (err) { self.postMessage({ n, err: String(err) }); }
};
self.postMessage({ up: true });
