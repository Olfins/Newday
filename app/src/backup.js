// Sauvegarde des données : fichier (ou menu Partager sur iPhone), date de la dernière
// sauvegarde faite sur cet appareil, et stockage persistant du navigateur.
// Utilisé par la carte Sauvegarde (Progress.js) et le bandeau de l'écran Jour (BackupBanner.js).
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { t } from './i18n';

export const LAST_KEY = 'newday.lastBackup';

export async function getLast() {
  try { const v = await AsyncStorage.getItem(LAST_KEY); return v ? Number(v) : 0; } catch (e) { return 0; }
}

export async function markSaved() {
  const n = Date.now();
  try { await AsyncStorage.setItem(LAST_KEY, String(n)); } catch (e) {}
  return n;
}

// Enregistre la sauvegarde dans un fichier. Sur iPhone, ouvre le menu Partager
// (« Enregistrer dans Fichiers », Notes, mail…). Sinon, le fichier est téléchargé.
export async function saveFile(j) {
  const d = new Date();
  const name = t('newday-sauvegarde-') + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
  const blob = new Blob([j], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: t('Sauvegarde Newday') });
      return 'shared';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancel';
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}

// Demande au navigateur de ne pas effacer les données de Newday quand la place manque.
// Silencieux : certains navigateurs accordent, d'autres ignorent.
export async function askPersist() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.storage || !navigator.storage.persist) return;
  try {
    if (navigator.storage.persisted && (await navigator.storage.persisted())) return;
    await navigator.storage.persist();
  } catch (e) {}
}

// iPhone ou iPad dans Safari, sans l'app ajoutée à l'écran d'accueil.
export function iosNotInstalled() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  return ios && !standalone;
}
