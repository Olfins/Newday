// Rappels sur le site (navigateur ou app ajoutée à l'écran d'accueil).
// Le web ne sait pas programmer une notification à l'avance sans serveur : la liste des
// rappels part au relais Newday (src/relay.js), qui les envoie à l'heure (Web Push), même
// page fermée. Sans relais (hors ligne, navigateur sans Web Push), on garde des minuteurs
// dans la page : les rappels arrivent alors tant que Newday est ouvert.
// La notification passe par le service worker (sw.js) quand il existe : c'est
// obligatoire sur Android et sur iPhone (app ajoutée à l'écran d'accueil).
import { RELAY, PUSH_KEY, keyBytes, mustSend } from './relay';

const DAY = 24 * 3600000;
let timers = [];
let pushOn = false; // le relais a bien reçu la dernière liste
let last = null; // { body, at } : dernière liste envoyée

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

// Abonnement Web Push de ce navigateur (créé seulement si `create`).
async function pushSub(create) {
  const reg = await swReg();
  if (!reg || !reg.pushManager) return null;
  let sub = await reg.pushManager.getSubscription();
  // Abonnement fait avec une autre clé : on le refait.
  const k = sub && sub.options && sub.options.applicationServerKey;
  if (sub && k && btoa(String.fromCharCode(...new Uint8Array(k))) !== btoa(String.fromCharCode(...keyBytes(PUSH_KEY)))) {
    await sub.unsubscribe().catch(() => {});
    sub = null;
  }
  if (!sub && create) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUSH_KEY) });
  return sub;
}

// Envoie la liste au relais. Renvoie true si le relais s'en charge.
async function pushSave(list) {
  try {
    const want = list.length > 0 && Notification.permission === 'granted';
    const sub = await pushSub(want);
    if (!sub) return false;
    const items = list.map(({ id, at, title, body, urgent }) => ({ id, at, title, body, urgent: !!urgent }));
    const body = JSON.stringify({ sub: sub.toJSON(), list: items });
    const now = Date.now();
    if (!mustSend(last, body, now)) return pushOn;
    const r = await fetch(RELAY + '/push', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body });
    pushOn = r.ok && want;
    last = r.ok ? { body, at: now } : null;
    return pushOn;
  } catch (e) {
    pushOn = false;
    last = null;
    return false;
  }
}

let seq = 0;
export async function schedule(list) {
  const my = ++seq;
  const relay = await pushSave(list);
  if (my !== seq) return; // une liste plus récente est déjà en route
  timers.forEach(clearTimeout);
  timers = [];
  const now = Date.now();
  // Le relais envoie à la minute près ; le pomodoro (urgent) garde aussi son minuteur exact.
  // Sinon, minuteurs pour les 24 prochaines heures (la liste est recalculée toutes les 30 minutes).
  list.filter((n) => n.at > now && n.at - now < DAY && (!relay || n.urgent)).forEach((n) => {
    timers.push(setTimeout(() => show(n), n.at - now));
  });
}

// Sur iPhone, Safari ne propose les notifications qu'une fois Newday ajouté à l'écran d'accueil.
export function info() {
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent || '');
  const standalone = typeof window !== 'undefined' && ((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone);
  return { background: pushOn, needsInstall: ios && !standalone && !supported() };
}
