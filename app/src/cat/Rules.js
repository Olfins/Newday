// « Comment ça marche » : ce qui fait grandir le chat, ce qui change son état, et d'où viennent les pièces. Les mêmes mots partout : en
// bas de l'onglet Chat dans les anciens designs, derrière le « ? » de la pièce dans « Univers ». openGuide : revoir les images du début.
import React from 'react';
import { growthOf } from '../bonsai/growth';
import { GAIN } from '../bonsai/coins';
import { Btn, H, Mu } from '../components/ui';
import { t } from '../i18n';
import { STAGES } from './stages';

export default function Rules({ S, openGuide }) {
  return (
    <>
      <H>{t('Comment ça marche')}</H>
      <Mu style={{ lineHeight: 20 }}>
        {t('Chaque habitude cochée compte pour toujours : ton chat grandit avec leur total et ne revient jamais en arrière.')}{'\n'}
        {t('Étapes déjà atteintes : {x}. Les suivantes restent une surprise.', { x: STAGES.slice(0, growthOf(S).st + 1).map((x) => t(x).toLowerCase()).join(', ') })}{'\n'}
        {t('Son état suit tes habitudes récentes : le sport pour sa silhouette, le soin pour son pelage, l’intellectuel pour ses mots, la nutrition pour son énergie. Tout se rattrape, et les jours off ne comptent pas.')}
      </Mu>
      <H style={{ marginTop: 14 }}>{t('Les pièces')}</H>
      <Mu style={{ lineHeight: 20 }}>
        {t('Chaque habitude cochée rapporte {h} pièces, et {all} de plus si tu fais toutes tes habitudes du jour. Une tâche faite : {t}. Un rendez-vous ou un cours passé : {ev}. Une séance de salle : {w}. Un pomodoro terminé : {p} pour 15 minutes, {p25} pour 25, {p50} pour 50.', GAIN)}{'\n'}
        {t('Tu peux aussi cocher un jour oublié dans l’onglet Semaine : les pièces tombent pareil. Décocher les retire.')}
      </Mu>
      {S.cat ? <Btn label={t('Revoir l’explication')} onPress={openGuide} style={{ marginTop: 14, alignSelf: 'flex-start' }} /> : null}
    </>
  );
}
