import React from 'react';
import { ScrollView } from 'react-native';
import Bonsai from '../screens/Bonsai';

export default function Chat(p) { return <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 50 }}><Bonsai {...p} /></ScrollView>; }
