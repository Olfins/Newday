// Un prix à l'écran : la pièce et ce que l'article coûte ce jour-là ; pendant la promo des fêtes (fetes.js), l'ancien prix est barré
// à côté. Et ce que le lecteur d'écran en dit. La boutique, ses essayages et ses services passent tous par ici : aucun ne lit
// lui-même le prix de base, pour que le prix affiché soit toujours celui qu'on paie.
import React from 'react';
import { Text, View } from 'react-native';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { Coin } from '../components/Coin';
import { priceOf, wasOf } from '../fetes';

// « 260 pièces », ou « 130 pièces au lieu de 260 ».
export const amountSaid = (n, was) => (was ? tn(n, '{n} pièce au lieu de {m}', '{n} pièces au lieu de {m}', { m: was }) : t('{n} pièces', { n }));
export const priceSaid = (it, T) => amountSaid(priceOf(it, T), wasOf(it, T));

const NUM = { fontVariant: ['tabular-nums'] };
// L'ancien montant, barré.
export const Was = ({ n, size = 12 }) => <Text style={{ ...NUM, color: C.mu, fontSize: size, textDecorationLine: 'line-through' }}>{n}</Text>;

// it, T : l'article (ou le service) et le jour des prix ; ou n, was : un montant déjà compté (une ligne du panier, un total).
// size : celle du prix ; coin : celle de la pièce ; stack : l'ancien prix au-dessus, là où la largeur manque.
// said : le prix se lit tout seul au lecteur d'écran (dans un bouton, c'est le bouton qui le dit).
export default function PriceTag({ it, T, n = priceOf(it, T), was = wasOf(it, T), size = 13, coin = size + 1, weight = '600', color, stack, said, style }) {
  const read = said && was ? { accessible: true, accessibilityRole: 'image', accessibilityLabel: amountSaid(n, was) } : null;
  return (
    <View {...read} style={[stack ? { alignItems: 'flex-end' } : { flexDirection: 'row', alignItems: 'center', gap: 5 }, style]}>
      {was ? <Was n={was} size={size - 1} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Coin size={coin} />
        <Text style={{ ...NUM, color: color || C.tx, fontSize: size, fontWeight: weight }}>{n}</Text>
      </View>
    </View>
  );
}
