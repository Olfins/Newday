// Rappels sur iPhone et Android : de vraies notifications programmées par le téléphone.
// Elles arrivent même quand l'app est fermée. À chaque changement, on efface celles
// de Newday et on reprogramme la liste calculée dans reminders.js.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { t } from './i18n';

const CHANNEL = 'rappels';
let ready = false;

export function setup() {
  if (ready) return;
  ready = true;
  // App ouverte : on affiche quand même le rappel en bannière.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(CHANNEL, {
      name: t('Rappels'),
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 120, 250],
    }).catch(() => {});
  }
}

const state = (r) => (r.granted || (r.ios && r.ios.status === Notifications.IosAuthorizationStatus.PROVISIONAL) ? 'granted' : r.canAskAgain === false ? 'denied' : r.status === 'denied' ? 'denied' : 'default');

export async function permission() {
  try { return state(await Notifications.getPermissionsAsync()); } catch (e) { return 'unsupported'; }
}

export async function ask() {
  try {
    setup();
    const cur = await Notifications.getPermissionsAsync();
    if (state(cur) === 'granted') return 'granted';
    return state(await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
  } catch (e) { return 'unsupported'; }
}

const content = (n) => ({ title: n.title, body: n.body, sound: true, data: { id: n.id } });

export async function schedule(list) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = Date.now();
  for (const n of list) {
    if (n.at <= now) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: content(n),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(n.at), channelId: CHANNEL },
    });
  }
}

export async function show(n) {
  setup();
  await Notifications.scheduleNotificationAsync({ content: content(n), trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null });
}

// Ici, les rappels arrivent même app fermée.
export const info = () => ({ background: true, needsInstall: false });
