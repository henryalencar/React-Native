
import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';

import { useTema } from '../../contexts/temaContext';

type IconeCategoria =
  | 'film'
  | 'tv'
  | 'gamepad';

interface CartaoCategoriaProps {
  nome: string;
  icone: IconeCategoria;
  onPress?: () => void;
}

export default function CartaoCategoria({
  nome,
  icone,
  onPress,
}: CartaoCategoriaProps) {
  const { cores } = useTema();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: cores.cartao,
          borderColor: cores.borda,
        },
      ]}
      activeOpacity={0.75}
      onPress={onPress}
    >
      <View
        style={[
          styles.iconeContainer,
          { backgroundColor: cores.primarioClaro },
        ]}
      >
        <FontAwesome
          name={icone}
          size={23}
          color={cores.primario}
        />
      </View>

      <Text
        style={[
          styles.nome,
          { color: cores.texto },
        ]}
      >
        {nome}
      </Text>

      <FontAwesome
        name="angle-right"
        size={17}
        color={cores.textoSecundario}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 15,
    borderWidth: 1,
    minWidth: 145,
    gap: 10,
  },

  iconeContainer: {
    width: 43,
    height: 43,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  nome: {
    flex: 1,
    fontSize: 13,
    fontWeight: 'bold',
  },
});
