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

export const findTask = (list, id) => list.findIndex((tk) => tk && tk.id === id);
