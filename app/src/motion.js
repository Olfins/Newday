// Réglage « Réduire les animations » du téléphone (ou de l'ordinateur sur le web).
// Quand il est activé, les animations décoratives (neige, pluie de pièces, feuilles du bonsaï) ne bougent plus.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReduceMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    let alive = true;
    try {
      const p = AccessibilityInfo.isReduceMotionEnabled && AccessibilityInfo.isReduceMotionEnabled();
      if (p && p.then) p.then((v) => alive && setR(!!v)).catch(() => {});
    } catch (e) {}
    let sub;
    try { sub = AccessibilityInfo.addEventListener && AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => setR(!!v)); } catch (e) {}
    return () => { alive = false; try { sub && sub.remove && sub.remove(); } catch (e) {} };
  }, []);
  return r;
}

// Fait lire un court message par VoiceOver / TalkBack (par exemple les pièces gagnées).
export function announce(msg) {
  try { if (msg && AccessibilityInfo.announceForAccessibility) AccessibilityInfo.announceForAccessibility(msg); } catch (e) {}
}
