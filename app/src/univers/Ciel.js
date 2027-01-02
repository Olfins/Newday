// Le ciel de l'écran Jour hors du web : un dégradé selon le jour ou la nuit (la forêt peinte, la pluie et la lune : Ciel.web.js).
import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';

export default function Ciel({ sky, height }) {
  return <LinearGradient pointerEvents="none" colors={sky.night ? ['#16241F', '#1E2C24', 'rgba(46,30,26,0)'] : ['#56684F', '#4A5540', 'rgba(46,30,26,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height }} />;
}
