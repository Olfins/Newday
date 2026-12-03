// Rappels sur le site (navigateur ou app ajoutée à l'écran d'accueil).
// Le web ne sait pas programmer une notification à l'avance sans serveur : on garde
// des minuteurs dans la page. Les rappels arrivent donc tant que Newday est ouvert
// (ou en arrière-plan, tant que le navigateur ne met pas la page en veille).
// La notification passe par le service worker (sw.js) quand il existe : c'est
// obligatoire sur Android et sur iPhone (app ajoutée à l'écran d'accueil).
const DAY = 24 * 3600000;
let timers = [];

const supported = () => typeof window !== 'undefined' && 'Notification' in window;

export function setup() {}

export async function permission() {
  if (!supported()) return 'unsupported';
  return Notification.permission; // 'granted' | 'denied' | 'default'
}

export async function ask() {
  if (!supported()) return 'unsupported';
  try { return await Notification.requestPermission(); } catch (e) { return Notification.permission; }
}

async function swReg() {
  try {
    if (!('serviceWorker' in navigator)) return null;
    return (await navigator.serviceWorker.getRegistration()) || null;
  } catch (e) { return null; }
}

export async function show(n) {
  if (!supported() || Notification.permission !== 'granted') return;
  const opts = { body: n.body, tag: 'newday-' + n.id, icon: '/Newday/icon-192.png', badge: '/Newday/icon-192.png', data: { url: '/Newday/' } };
  const reg = await swReg();
  if (reg && reg.showNotification) {
    try { await reg.showNotification(n.title, opts); return; } catch (e) {}
  }
  try { new Notification(n.title, opts); } catch (e) {}
}

export async function schedule(list) {
  timers.forEach(clearTimeout);
  timers = [];
  const now = Date.now();
  // Seulement les 24 prochaines heures : la liste est recalculée souvent (toutes les 30 minutes).
  list.filter((n) => n.at > now && n.at - now < DAY).forEach((n) => {
    timers.push(setTimeout(() => show(n), n.at - now));
  });
}

// Sur iPhone, Safari ne propose les notifications qu'une fois Newday ajouté à l'écran d'accueil.
export function info() {
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent || '');
  const standalone = typeof window !== 'undefined' && ((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone);
  return { background: false, needsInstall: ios && !standalone && !supported() };
}
