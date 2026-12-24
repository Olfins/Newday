// Le chat de l'utilisateur, pour les autres écrans (jour off, bilans, pomodoro) ; sa tête seule (head) est une image fixe.
// Habillé comme dans sa pièce ; son humeur suit son état, sauf si on en impose une (mood).
// Sans chat créé, c'est le chat de départ qui apparaît. stage : une autre étape que celle d'aujourd'hui (un bilan passé) ;
// wear : une autre tenue que la sienne, sur cette image seulement (la fête du Mini-boss).
import React from 'react';
import Cat from './Cat';
import { catOf, lookOf } from './catalog';
import { homeOf, wearOf } from './home';
import { nowOf } from './now';

export default function CatArt({ S, T, size = 140, pose = 'front', mood, stage, wear, wave, cup, head, label, onReady }) {
  const cat = catOf(S), look = cat ? cat.look : lookOf(null);
  const state = { ...nowOf(S, cat && T), pose, wear: wear || wearOf(homeOf(S)), ...(stage == null ? null : { stage }), ...(mood ? { mood } : null), wave: !!wave, cup: !!cup };
  return <Cat look={look} state={state} size={size} head={head} label={label} live={!head} onReady={onReady} />;
}

// L'humeur d'une semaine selon sa régularité (0 à 1) : jamais plus triste que « calme ».
export const moodOfWeek = (health) => (health >= 0.6 ? 'happy' : 'calm');
