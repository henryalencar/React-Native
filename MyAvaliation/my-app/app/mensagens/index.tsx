
import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native';

import { router, useFocusEffect } from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { FontAwesome } from '@expo/vector-icons';

import { useTema } from '../../src/contexts/temaContext';

import {
  minhasConversas,
} from '../../src/services/api/mensagemService';

// ======================================
// TIPOS
// ======================================

interface Conversa {
  conversa_id: number;
  usuario_id: number;
  usuario_nome: string;
  usuario_foto: string | null;
  ultima_mensagem: string | null;
  ultimo_remetente_id: number | null;
  ultima_mensagem_em: string | null;
  mensagens_nao_lidas: number;
  criado_em: string;
}

// ======================================
// CHAVES
// ======================================

const CHAVE_TOKEN = '@myEntertainment:token';

const CHAVE_USUARIO = '@myEntertainment:usuario';

// ======================================
// FORMATAR DATA
// ======================================

function formatarData(data: string | null): string {
  if (!data) return '';

  try {
    const dataConvertida = new Date(
      data.replace(' ', 'T')
    );

    if (Number.isNaN(dataConvertida.getTime())) {
      return '';
    }

    const hoje = new Date();

    const mesmoDia =
      dataConvertida.getDate() === hoje.getDate() &&
      dataConvertida.getMonth() === hoje.getMonth() &&
      dataConvertida.getFullYear() === hoje.getFullYear();

    if (mesmoDia) {
      return dataConvertida.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    return dataConvertida.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    });

  } catch {
    return '';
  }
}

// ======================================
// TELA
// ======================================

export default function MensagensScreen() {
  const { cores } = useTema();

  const [conversas, setConversas] = useState<Conversa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');

  // ======================================
  // CARREGAR CONVERSAS
  // ======================================

  const carregarConversas = useCallback(async () => {
    try {
      setErro('');

      const token = await AsyncStorage.getItem(CHAVE_TOKEN);

      if (!token) {
        setErro('Faça login para acessar suas mensagens.');
        setConversas([]);
        return;
      }

      const resposta = await minhasConversas(token);

      setConversas(
        Array.isArray(resposta.conversas)
          ? resposta.conversas
          : []
      );

    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : 'Não foi possível carregar suas conversas.'
      );
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  // ======================================
  // ATUALIZAR AO ABRIR A TELA
  // ======================================

  useFocusEffect(
    useCallback(() => {
      carregarConversas();
    }, [carregarConversas])
  );

  // ======================================
  // ATUALIZAR MANUALMENTE
  // ======================================

  async function atualizar() {
    setAtualizando(true);
    await carregarConversas();
  }

  // ======================================
  // ABRIR CONVERSA
  // ======================================

  async function abrirConversa(conversa: Conversa) {
    const usuarioSalvo = await AsyncStorage.getItem(CHAVE_USUARIO);

    let usuarioLogadoId = 0;

    if (usuarioSalvo) {
      try {
        const usuario = JSON.parse(usuarioSalvo);
        usuarioLogadoId = Number(usuario.id);
      } catch {
        usuarioLogadoId = 0;
      }
    }

    router.push({
      pathname: '/mensagens/[id]' as any,
      params: {
        id: String(conversa.conversa_id),
        usuarioId: String(conversa.usuario_id),
        nome: conversa.usuario_nome,
        foto: conversa.usuario_foto || '',
        usuarioLogadoId: String(usuarioLogadoId),
      },
    } as any);
  }

  // ======================================
  // NOVA CONVERSA
  // ======================================

  function novaConversa() {
    router.push('/mensagens/novo' as any);
  }

  // ======================================
  // ITEM DA LISTA
  // ======================================

  function renderizarConversa({ item }: { item: Conversa }) {
    const naoLidas = Number(item.mensagens_nao_lidas || 0);

    return (
      <TouchableOpacity
        style={[
          estilos.itemConversa,
          {
            backgroundColor: cores.cartao,
            borderColor: cores.borda,
          },
        ]}
        activeOpacity={0.75}
        onPress={() => abrirConversa(item)}
      >
        <View style={estilos.areaFoto}>
          {item.usuario_foto ? (
            <Image
              source={{ uri: item.usuario_foto }}
              style={estilos.foto}
            />
          ) : (
            <View
              style={[
                estilos.fotoPadrao,
                { backgroundColor: cores.superficie },
              ]}
            >
              <FontAwesome
                name="user"
                size={25}
                color={cores.textoSecundario}
              />
            </View>
          )}
        </View>

        <View style={estilos.conteudoConversa}>
          <View style={estilos.linhaSuperior}>
            <Text
              style={[
                estilos.nomeUsuario,
                { color: cores.texto },
              ]}
              numberOfLines={1}
            >
              {item.usuario_nome}
            </Text>

            <Text
              style={[
                estilos.data,
                { color: cores.textoSecundario },
              ]}
            >
              {formatarData(item.ultima_mensagem_em)}
            </Text>
          </View>

          <View style={estilos.linhaInferior}>
            <Text
              style={[
                estilos.ultimaMensagem,
                {
                  color: naoLidas > 0
                    ? cores.texto
                    : cores.textoSecundario,
                  fontWeight: naoLidas > 0 ? '600' : '400',
                },
              ]}
              numberOfLines={1}
            >
              {item.ultima_mensagem || 'Comece uma conversa'}
            </Text>

            {naoLidas > 0 && (
              <View
                style={[
                  estilos.contador,
                  { backgroundColor: cores.primario },
                ]}
              >
                <Text style={estilos.contadorTexto}>
                  {naoLidas > 99 ? '99+' : naoLidas}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  // ======================================
  // CARREGAMENTO
  // ======================================

  if (carregando) {
    return (
      <View
        style={[
          estilos.centralizado,
          { backgroundColor: cores.fundo },
        ]}
      >
        <StatusBar barStyle="light-content" />

        <ActivityIndicator
          size="large"
          color={cores.primario}
        />

        <Text
          style={[
            estilos.textoCarregando,
            { color: cores.textoSecundario },
          ]}
        >
          Carregando conversas...
        </Text>
      </View>
    );
  }

  // ======================================
  // INTERFACE
  // ======================================

  return (
    <View
      style={[
        estilos.container,
        { backgroundColor: cores.fundo },
      ]}
    >
      <StatusBar barStyle="light-content" />

      {/* CABEÇALHO */}

      <View style={estilos.cabecalho}>
        <TouchableOpacity
          style={[
            estilos.botaoVoltar,
            { backgroundColor: cores.cartao },
          ]}
          onPress={() => router.back()}
        >
          <FontAwesome
            name="arrow-left"
            size={18}
            color={cores.texto}
          />
        </TouchableOpacity>

        <View style={estilos.tituloArea}>
          <Text
            style={[
              estilos.titulo,
              { color: cores.texto },
            ]}
          >
            Mensagens
          </Text>

          <Text
            style={[
              estilos.subtitulo,
              { color: cores.textoSecundario },
            ]}
          >
            Suas conversas privadas
          </Text>
        </View>

        <TouchableOpacity
          style={[
            estilos.botaoNovaConversa,
            { backgroundColor: cores.primario },
          ]}
          onPress={novaConversa}
        >
          <FontAwesome
            name="plus"
            size={18}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>

      {/* ERRO */}

      {erro !== '' && (
        <View style={estilos.areaErro}>
          <FontAwesome
            name="exclamation-circle"
            size={20}
            color="#EF4444"
          />

          <Text style={estilos.textoErro}>
            {erro}
          </Text>

          <TouchableOpacity onPress={carregarConversas}>
            <Text style={{ color: cores.primario, fontWeight: '700' }}>
              Tentar novamente
            </Text>
          </TouchableOpacity>
        </View>
      )}

           {/* LISTA */}

      <FlatList
        data={conversas}
        keyExtractor={(item) => String(item.conversa_id)}
        renderItem={renderizarConversa}
        contentContainerStyle={estilos.lista}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={atualizar}
            tintColor={cores.primario}
          />
        }
        ListEmptyComponent={
          !erro ? (
            <View style={estilos.vazio}>
              <View
                style={[
                  estilos.iconeVazio,
                  { backgroundColor: cores.cartao },
                ]}
              >
                <FontAwesome
                  name="comments-o"
                  size={42}
                  color={cores.primario}
                />
              </View>

              <Text
                style={[
                  estilos.tituloVazio,
                  { color: cores.texto },
                ]}
              >
                Nenhuma conversa ainda
              </Text>

              <Text
                style={[
                  estilos.descricaoVazio,
                  { color: cores.textoSecundario },
                ]}
              >
                Inicie uma conversa com outros usuários
                do PixelCritic.
              </Text>

              <TouchableOpacity
                style={[
                  estilos.botaoComecar,
                  { backgroundColor: cores.primario },
                ]}
                onPress={novaConversa}
                activeOpacity={0.8}
              >
                <FontAwesome
                  name="plus"
                  size={15}
                  color="#FFFFFF"
                />

                <Text style={estilos.textoBotaoComecar}>
                  Nova conversa
                </Text>
              </TouchableOpacity>
            </View>
          ) :  undefined
        }
      />
    </View>
  );
}
// ======================================
// ESTILOS
// ======================================

const estilos = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 12,
  },

  centralizado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoCarregando: {
    marginTop: 14,
    fontSize: 14,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 22,
    gap: 13,
  },

  botaoVoltar: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tituloArea: {
    flex: 1,
  },

  titulo: {
    fontSize: 25,
    fontWeight: '800',
  },

  subtitulo: {
    fontSize: 12,
    marginTop: 3,
  },

  botaoNovaConversa: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  lista: {
    paddingHorizontal: 16,
    paddingBottom: 30,
    flexGrow: 1,
  },

  itemConversa: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 17,
    borderWidth: 1,
    marginBottom: 10,
  },

  areaFoto: {
    marginRight: 13,
  },

  foto: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },

  fotoPadrao: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },

  conteudoConversa: {
    flex: 1,
    minWidth: 0,
  },

  linhaSuperior: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 7,
  },

  nomeUsuario: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },

  data: {
    fontSize: 10,
  },

  linhaInferior: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  ultimaMensagem: {
    flex: 1,
    fontSize: 12,
  },

  contador: {
    minWidth: 21,
    height: 21,
    borderRadius: 11,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  contadorTexto: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },

  vazio: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingTop: 100,
  },

  iconeVazio: {
    width: 90,
    height: 90,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },

  tituloVazio: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },

  descricaoVazio: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 9,
  },

  botaoComecar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 13,
    gap: 9,
    marginTop: 22,
  },

  textoBotaoComecar: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  areaErro: {
    marginHorizontal: 18,
    marginBottom: 15,
    padding: 15,
    borderRadius: 13,
    backgroundColor: '#EF444415',
    gap: 9,
  },

  textoErro: {
    color: '#EF4444',
    fontSize: 13,
  },
});
