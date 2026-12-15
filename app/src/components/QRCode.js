// Un QR code dessiné en SVG (encodeur du paquet « qrcode », sans image ni réseau).
import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import QR from 'qrcode/lib/core/qrcode';

export default function QRCode({ value, size = 220 }) {
  let m;
  try { m = QR.create(value, { errorCorrectionLevel: 'M' }).modules; } catch (e) { return null; }
  const n = m.size, pad = 3, full = n + pad * 2;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m.data[y * n + x]) d += `M${x + pad} ${y + pad}h1v1h-1z`;
  // Toujours noir sur blanc, quel que soit le design : c'est ce que les appareils photo lisent le mieux.
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${full} ${full}`} accessibilityLabel="QR code">
      <Rect x="0" y="0" width={full} height={full} fill="#FFFFFF" />
      <Path d={d} fill="#000000" />
    </Svg>
  );
}
