
import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';
import { router } from 'expo-router';

import { useTema } from '../src/contexts/temaContext';
import { useIdioma } from '../src/contexts/idiomaContext';

import { Idioma } from '../src/traducoes/idiomas';

export default function Configuracoes() {
  const { tema, cores, alternarTema } = useTema();

  const { idioma, traduzir, selecionarIdioma } = useIdioma();

  const escuro = tema === 'escuro';

  const opcoesIdioma: {
    codigo: Idioma;
    nome: string;
    bandeira: string;
  }[] = [
    {
      codigo: 'pt',
      nome: traduzir('portugues'),
      bandeira: '🇧🇷',
    },
    {
      codigo: 'en',
      nome: traduzir('ingles'),
      bandeira: '🇺🇸',
    },
    {
      codigo: 'es',
      nome: traduzir('espanhol'),
      bandeira: '🇪🇸',
    },
  ];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
    >
      <StatusBar
        barStyle={escuro ? 'light-content' : 'dark-content'}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.conteudo}
      >
        {/* CABEÇALHO */}

        <View style={styles.cabecalho}>
          <TouchableOpacity
            style={[
              styles.botaoVoltar,
              { backgroundColor: cores.cartao },
            ]}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <FontAwesome
              name="arrow-left"
              size={18}
              color={cores.texto}
            />
          </TouchableOpacity>

          <View style={styles.tituloContainer}>
            <Text
              style={[
                styles.titulo,
                { color: cores.texto },
              ]}
            >
              {traduzir('configuracoes')}
            </Text>

            <Text
              style={[
                styles.subtitulo,
                { color: cores.textoSecundario },
              ]}
            >
              Personalize sua experiência
            </Text>
          </View>

          <View
            style={[
              styles.iconeCabecalho,
              { backgroundColor: cores.cartao },
            ]}
          >
            <FontAwesome
              name="cog"
              size={22}
              color={cores.primario}
            />
          </View>
        </View>

        {/* APARÊNCIA */}

        <View style={styles.secaoTitulo}>
          <FontAwesome
            name="paint-brush"
            size={17}
            color={cores.primario}
          />

          <Text
            style={[
              styles.tituloSecao,
              { color: cores.texto },
            ]}
          >
            {traduzir('aparencia')}
          </Text>
        </View>

        <View
          style={[
            styles.cartao,
            {
              backgroundColor: cores.cartao,
              borderColor: cores.borda,
            },
          ]}
        >
          <Text
            style={[
              styles.descricao,
              { color: cores.textoSecundario },
            ]}
          >
            Escolha como deseja visualizar o aplicativo.
          </Text>

          <View style={styles.opcoesTema}>
            {/* MODO ESCURO */}

            <TouchableOpacity
              style={[
                styles.opcaoTema,
                {
                  backgroundColor: escuro
                    ? cores.primario
                    : cores.fundo,
                  borderColor: escuro
                    ? cores.primario
                    : cores.borda,
                },
              ]}
              onPress={() => {
                if (!escuro) {
                  alternarTema();
                }
              }}
              activeOpacity={0.8}
            >
              <FontAwesome
                name="moon-o"
                size={25}
                color={escuro ? '#FFFFFF' : cores.texto}
              />

              <Text
                style={[
                  styles.nomeTema,
                  {
                    color: escuro
                      ? '#FFFFFF'
                      : cores.texto,
                  },
                ]}
              >
                {traduzir('modoEscuro')}
              </Text>

              {escuro && (
                <FontAwesome
                  name="check-circle"
                  size={17}
                  color="#FFFFFF"
                />
              )}
            </TouchableOpacity>

            {/* MODO CLARO */}

            <TouchableOpacity
              style={[
                styles.opcaoTema,
                {
                  backgroundColor: !escuro
                    ? cores.primario
                    : cores.fundo,
                  borderColor: !escuro
                    ? cores.primario
                    : cores.borda,
                },
              ]}
              onPress={() => {
                if (escuro) {
                  alternarTema();
                }
              }}
              activeOpacity={0.8}
            >
              <FontAwesome
                name="sun-o"
                size={25}
                color={!escuro ? '#FFFFFF' : cores.texto}
              />

              <Text
                style={[
                  styles.nomeTema,
                  {
                    color: !escuro
                      ? '#FFFFFF'
                      : cores.texto,
                  },
                ]}
              >
                {traduzir('modoClaro')}
              </Text>

              {!escuro && (
                <FontAwesome
                  name="check-circle"
                  size={17}
                  color="#FFFFFF"
                />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* IDIOMA */}

        <View style={styles.secaoTitulo}>
          <FontAwesome
            name="globe"
            size={19}
            color={cores.primario}
          />

          <Text
            style={[
              styles.tituloSecao,
              { color: cores.texto },
            ]}
          >
            {traduzir('idioma')}
          </Text>
        </View>

        <View
          style={[
            styles.cartao,
            {
              backgroundColor: cores.cartao,
              borderColor: cores.borda,
            },
          ]}
        >
          <Text
            style={[
              styles.descricao,
              { color: cores.textoSecundario },
            ]}
          >
            Selecione o idioma do aplicativo.
          </Text>

          {opcoesIdioma.map((opcao, index) => {
            const selecionado = idioma === opcao.codigo;

            return (
              <TouchableOpacity
                key={opcao.codigo}
                style={[
                  styles.opcaoIdioma,
                  {
                    borderBottomWidth:
                      index !== opcoesIdioma.length - 1
                        ? 1
                        : 0,
                    borderBottomColor: cores.borda,
                    backgroundColor: selecionado
                      ? `${cores.primario}15`
                      : 'transparent',
                  },
                ]}
                onPress={() => selecionarIdioma(opcao.codigo)}
                activeOpacity={0.7}
              >
                <View style={styles.ladoIdioma}>
                  <Text style={styles.bandeira}>
                    {opcao.bandeira}
                  </Text>

                  <Text
                    style={[
                      styles.nomeIdioma,
                      {
                        color: cores.texto,
                        fontWeight: selecionado
                          ? 'bold'
                          : '500',
                      },
                    ]}
                  >
                    {opcao.nome}
                  </Text>
                </View>

                {selecionado && (
                  <FontAwesome
                    name="check-circle"
                    size={20}
                    color={cores.primario}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* RODAPÉ */}

        <View style={styles.rodape}>
          <FontAwesome
            name="gamepad"
            size={20}
            color={cores.primario}
          />

          <Text
            style={[
              styles.nomeAplicativo,
              { color: cores.texto },
            ]}
          >
            PixelCritic
          </Text>

          <Text
            style={[
              styles.versao,
              { color: cores.textoSecundario },
            ]}
          >
            Personalize. Explore. Descubra.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  conteudo: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 40,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    gap: 13,
  },

  botaoVoltar: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tituloContainer: {
    flex: 1,
  },

  titulo: {
    fontSize: 23,
    fontWeight: 'bold',
  },

  subtitulo: {
    fontSize: 12,
    marginTop: 4,
  },

  iconeCabecalho: {
    width: 45,
    height: 45,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secaoTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 13,
    marginTop: 8,
  },

  tituloSecao: {
    fontSize: 17,
    fontWeight: 'bold',
  },

  cartao: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 17,
    marginBottom: 27,
  },

  descricao: {
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 17,
  },

  opcoesTema: {
    flexDirection: 'row',
    gap: 11,
  },

  opcaoTema: {
    flex: 1,
    minHeight: 112,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 10,
  },

  nomeTema: {
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  opcaoIdioma: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },

  ladoIdioma: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  bandeira: {
    fontSize: 25,
  },

  nomeIdioma: {
    fontSize: 14,
  },

  rodape: {
    alignItems: 'center',
    marginTop: 15,
    gap: 8,
  },

  nomeAplicativo: {
    fontSize: 15,
    fontWeight: 'bold',
  },

  versao: {
    fontSize: 11,
  },
});
