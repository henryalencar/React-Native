
import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';

import { useTema } from '../../contexts/temaContext';

interface CartaoConteudoProps {
  titulo: string;
  categoria: string;
  nota?: string;
  emoji?: string;
  cor?: string;
  imagem?: string;
  onPress?: () => void;
}

export default function CartaoConteudo({
  titulo,
  categoria,
  nota,
  emoji = '🎬',
  cor = '#30204F',
  imagem,
  onPress,
}: CartaoConteudoProps) {
  const { cores } = useTema();

  return (
    <TouchableOpacity
      style={styles.container}
      activeOpacity={0.8}
      onPress={onPress}
    >
      <View style={[styles.capa, { backgroundColor: cor }]}>
        {imagem ? (
          <Image
            source={{ uri: imagem }}
            style={styles.imagem}
            resizeMode="cover"
          />
        ) : (
          <Text style={styles.emoji}>{emoji}</Text>
        )}

        {nota && (
          <View style={styles.nota}>
            <FontAwesome
              name="star"
              size={10}
              color="#FACC15"
            />

            <Text style={styles.textoNota}>
              {nota}
            </Text>
          </View>
        )}
      </View>

      <Text
        style={[styles.titulo, { color: cores.texto }]}
        numberOfLines={1}
      >
        {titulo}
      </Text>

      <Text
        style={[
          styles.categoria,
          { color: cores.textoSecundario },
        ]}
      >
        {categoria}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 135,
  },

  capa: {
    width: 135,
    height: 175,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },

  imagem: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },

  emoji: {
    fontSize: 53,
  },

  nota: {
    position: 'absolute',
    bottom: 10,
    left: 9,
    backgroundColor: '#17131FCC',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  textoNota: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },

  titulo: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 9,
  },

  categoria: {
    fontSize: 12,
    marginTop: 4,
  },
});
