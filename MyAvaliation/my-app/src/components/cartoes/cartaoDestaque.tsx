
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

interface CartaoDestaqueProps {
  titulo: string;
  descricao: string;
  categoria: string;
  imagem?: string;
  emoji?: string;
  onPress?: () => void;
}

export default function CartaoDestaque({
  titulo,
  descricao,
  categoria,
  imagem,
  emoji = '🌌',
  onPress,
}: CartaoDestaqueProps) {
  const { cores } = useTema();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: cores.cartao },
      ]}
    >
      {imagem ? (
        <Image
          source={{ uri: imagem }}
          style={styles.imagem}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.fundoEmoji}>
          <Text style={styles.emoji}>
            {emoji}
          </Text>
        </View>
      )}

      <View style={styles.sobreposicao} />

      <View style={styles.conteudo}>
        <View style={styles.etiqueta}>
          <FontAwesome
            name="star"
            size={11}
            color="#FACC15"
          />

          <Text style={styles.textoEtiqueta}>
            {categoria.toUpperCase()}
          </Text>
        </View>

        <Text style={styles.titulo}>
          {titulo}
        </Text>

        <Text style={styles.descricao}>
          {descricao}
        </Text>

        <TouchableOpacity
          style={[
            styles.botao,
            { backgroundColor: cores.primario },
          ]}
          activeOpacity={0.8}
          onPress={onPress}
        >
          <Text style={styles.textoBotao}>
            Ver detalhes
          </Text>

          <FontAwesome
            name="arrow-right"
            size={13}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 22,
    marginTop: 15,
    minHeight: 250,
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
  },

  imagem: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },

  fundoEmoji: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#30204F',
    justifyContent: 'center',
    alignItems: 'center',
  },

  emoji: {
    fontSize: 100,
  },

  sobreposicao: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(16, 14, 23, 0.66)',
  },

  conteudo: {
    padding: 20,
    zIndex: 2,
  },

  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    backgroundColor: '#17131FCC',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },

  textoEtiqueta: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },

  titulo: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 15,
  },

  descricao: {
    color: '#E5E0ED',
    fontSize: 13,
    marginTop: 7,
    lineHeight: 19,
    maxWidth: 260,
  },

  botao: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 11,
    marginTop: 16,
  },

  textoBotao: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
