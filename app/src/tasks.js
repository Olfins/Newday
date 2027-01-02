// Tâches : chacune a un identifiant (id) qui ne change pas, pour qu'une coche, une suppression
// ou un rappel vise toujours la bonne tâche, même si la liste a changé entre-temps (synchro).
// Règles pures (sans import), testées dans scripts/tasks.test.mjs.

let seq = 0;
const uid = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

export const newTask = (t, d) => ({ id: uid(), t, x: false, d });

// Les anciennes tâches n'ont pas d'identifiant : on leur en donne un.
export function withIds(list) {
  list.forEach((tk) => { if (tk && !tk.id) tk.id = uid(); });
  return list;
}

// Cocher, décocher (dans update) : d devient le jour où c'est fait.
export function toggleTask(s, id, T) { const j = findTask(s.t, id); if (j < 0) return false; s.t[j].x = !s.t[j].x; s.t[j].d = T; return true; }
// « Pas aujourd'hui » (z : ce jour-là) : elle reste sur la liste, mais le chat n'en parle plus avant demain. T : null, finalement si.
export function skipToday(tk, T) { if (T) tk.z = T; else delete tk.z; }
export const skipped = (tk, T) => !!tk && !!T && tk.z === T;

export const findTask = (list, id) => list.findIndex((tk) => tk && tk.id === id);
