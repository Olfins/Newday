// Le chat de l'utilisateur, pour les autres écrans (jour off, bilans, pomodoro) ; sa tête seule (head) est une image fixe.
// Habillé comme dans sa pièce ; son humeur suit son état, sauf si on en impose une (mood).
// Sans chat créé, c'est le chat de départ qui apparaît.
import React from 'react';
import Cat from './Cat';
import { catOf, lookOf } from './catalog';
import { homeOf, wearOf } from './home';
import { catState, drawState } from './state';

export default function CatArt({ S, T, size = 140, pose = 'front', mood, wave, cup, head, label }) {
  const cat = catOf(S), look = cat ? cat.look : lookOf(null);
  const st = cat && T ? drawState(catState(S, T)) : {};
  const state = { ...st, pose, wear: wearOf(homeOf(S)), ...(mood ? { mood } : null), wave: !!wave, cup: !!cup };
  return <Cat look={look} state={state} size={size} head={head} label={label} live={!head} />;
}

// L'humeur d'une semaine selon sa régularité (0 à 1) : jamais plus triste que « calme ».
export const moodOfWeek = (health) => (health >= 0.6 ? 'happy' : 'calm');
