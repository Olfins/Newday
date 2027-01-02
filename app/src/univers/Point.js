// Le point d'une demande d'ami qui attend : sur l'onglet Chat, et sur le bouton Amis.
import React from 'react';
import { View } from 'react-native';

export const Point = ({ style, edge = '#241815' }) => <View style={[{ width: 11, height: 11, borderRadius: 6, backgroundColor: '#F0866A', borderWidth: 1.5, borderColor: edge }, style]} />;
