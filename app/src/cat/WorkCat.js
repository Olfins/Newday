// Le chat au travail pendant le pomodoro : à sa table basse, habillé comme dans sa pièce, il fait l'activité tirée pour cette
// séance (work.js ; en volume : r3d/crafts.js). Où la 3D n'est pas possible : WorkFlat.js.
import React from 'react';
import Cat from './Cat';
import { catOf, colorsOf, lookOf } from './catalog';
import { homeOf, wearOf } from './home';
import { catState, drawState } from './state';
import { workOf } from './work';
import WorkFlat from './WorkFlat';

export default function WorkCat({ S, T, task, size = 200, label }) {
  const cat = catOf(S), look = cat ? cat.look : lookOf(null), id = workOf(task), st = cat && T ? drawState(catState(S, T)) : {};
  // (sa table est à sa mesure, et sa toile à ses couleurs : un autre chat, une autre scène)
  return <Cat key={id + (st.weight || 0) + colorsOf(look).base} look={look} state={{ ...st, pose: 'sit', mood: 'calm', wear: wearOf(homeOf(S)), work: id }} view={id} size={size} live flat={WorkFlat} label={label} />;
}
