
import React, { useCallback, useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
 KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';

import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontAwesome } from '@expo/vector-icons';

import { useTema } from '../../src/contexts/temaContext';

import {
  buscarUsuarios,
  iniciarConversa,
} from '../../src/services/api/mensagemService';

// ======================================
// TIPOS
// ======================================

interface Usuario {
  id: number;
  nome: string;
  foto: string | null;
}

// ======================================
// TELA
// ======================================

export default function NovaConversaScreen() {
  const { cores } = useTema();

  const [busca, setBusca] = useState('');
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);

  const [carregando, setCarregando] = useState(false);
  const [iniciandoId, setIniciandoId] = useState<number | null>(null);

  const [erro, setErro] = useState('');
  const [token, setToken] = useState('');
  const [usuarioLogadoId, setUsuarioLogadoId] = useState<number>(0);

  const requisicaoAtual = useRef(0);

  // ======================================
  // CARREGAR DADOS DO USUÁRIO
  // ======================================

  useEffect(() => {
    async function carregarDados() {
      try {
        const tokenSalvo = await AsyncStorage.getItem(
          '@myEntertainment:token'
        );

        const usuarioSalvo = await AsyncStorage.getItem(
          '@myEntertainment:usuario'
        );

        if (!tokenSalvo) {
          router.replace('/login');
          return;
        }

        setToken(tokenSalvo);

        if (usuarioSalvo) {
          const usuario = JSON.parse(usuarioSalvo);
          setUsuarioLogadoId(Number(usuario.id));
        }
      } catch {
        setErro('Não foi possível carregar seus dados.');
      }
    }

    carregarDados();
  }, []);

  // ======================================
  // PESQUISAR USUÁRIOS
  // ======================================

  const pesquisar = useCallback(async (termo: string) => {
    const numeroRequisicao = ++requisicaoAtual.current;

    if (termo.trim().length < 2 || !token) {
      setUsuarios([]);
      setCarregando(false);
      setErro('');
      return;
    }

    setCarregando(true);
    setErro('');

    try {
      const resposta = await buscarUsuarios(termo.trim(), token);

      if (numeroRequisicao !== requisicaoAtual.current) {
        return;
      }

      setUsuarios(resposta.usuarios || []);
    } catch (error) {
      if (numeroRequisicao !== requisicaoAtual.current) {
        return;
      }

      setUsuarios([]);

      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível pesquisar usuários.'
      );
    } finally {
      if (numeroRequisicao === requisicaoAtual.current) {
        setCarregando(false);
      }
    }
  }, [token]);

  // ======================================
  // PESQUISA AUTOMÁTICA
  // ======================================

  useEffect(() => {
    const termo = busca.trim();

    if (termo.length < 2) {
      requisicaoAtual.current++;
      setUsuarios([]);
      setCarregando(false);
      setErro('');
      return;
    }

    const intervalo = setTimeout(() => {
      pesquisar(termo);
    }, 500);

    return () => clearTimeout(intervalo);
  }, [busca, pesquisar]);

  // ======================================
  // INICIAR CONVERSA
  // ======================================

  async function abrirConversa(usuario: Usuario) {
    if (!token || iniciandoId !== null) {
      return;
    }

    try {
      setIniciandoId(usuario.id);
      setErro('');

      const resposta = await iniciarConversa(usuario.id, token);

      const conversaId = Number(resposta.conversa?.id);

      if (!conversaId) {
        throw new Error('Não foi possível identificar a conversa.');
      }

      router.replace({
       pathname: '/mensagens/[id]' as any,
        params: {
          id: String(conversaId),
          usuarioId: String(usuario.id),
          nome: usuario.nome,
          foto: usuario.foto || '',
          usuarioLogadoId: String(usuarioLogadoId),
        },
      });
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível iniciar a conversa.'
      );

      setIniciandoId(null);
    }
  }

  // ======================================
  // RENDERIZAR USUÁRIO
  // ======================================

  function renderizarUsuario({ item }: { item: Usuario }) {
    const iniciando = iniciandoId === item.id;

    return (
      <TouchableOpacity
        style={[
          estilos.usuario,
          {
            backgroundColor: cores.cartao,
            borderColor: cores.borda,
          },
        ]}
        onPress={() => abrirConversa(item)}
        disabled={iniciandoId !== null}
        activeOpacity={0.75}
      >
        {item.foto ? (
          <Image
            source={{ uri: item.foto }}
            style={estilos.avatar}
          />
        ) : (
          <View
            style={[
              estilos.avatarPadrao,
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

        <View style={estilos.informacoesUsuario}>
          <Text
            style={[
              estilos.nomeUsuario,
              { color: cores.texto },
            ]}
            numberOfLines={1}
          >
            {item.nome}
          </Text>

          <Text
            style={[
              estilos.subtituloUsuario,
              { color: cores.textoSecundario },
            ]}
          >
            Toque para iniciar uma conversa
          </Text>
        </View>

        {iniciando ? (
          <ActivityIndicator color={cores.primario} />
        ) : (
          <FontAwesome
            name="comment-o"
            size={21}
            color={cores.primario}
          />
        )}
      </TouchableOpacity>
    );
  }

  // ======================================
  // INTERFACE
  // ======================================

  return (
    <KeyboardAvoidingView
      style={[
        estilos.container,
        { backgroundColor: cores.fundo },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />

      {/* CABEÇALHO */}

      <View
        style={[
          estilos.cabecalho,
          { borderBottomColor: cores.borda },
        ]}
      >
        <TouchableOpacity
          style={estilos.botaoVoltar}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <FontAwesome
            name="arrow-left"
            size={20}
            color={cores.texto}
          />
        </TouchableOpacity>

        <View style={estilos.tituloContainer}>
          <Text
            style={[
              estilos.titulo,
              { color: cores.texto },
            ]}
          >
            Nova conversa
          </Text>

          <Text
            style={[
              estilos.subtitulo,
              { color: cores.textoSecundario },
            ]}
          >
            Encontre pessoas no PixelCritic
          </Text>
        </View>
      </View>

      {/* PESQUISA */}

      <View style={estilos.conteudo}>
        <View
          style={[
            estilos.caixaPesquisa,
            {
              backgroundColor: cores.cartao,
              borderColor: cores.borda,
            },
          ]}
        >
          <FontAwesome
            name="search"
            size={18}
            color={cores.textoSecundario}
          />

          <TextInput
            style={[
              estilos.inputPesquisa,
              { color: cores.texto },
            ]}
            placeholder="Pesquisar usuários..."
            placeholderTextColor={cores.textoSecundario}
            value={busca}
            onChangeText={setBusca}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />

          {busca.length > 0 && (
            <TouchableOpacity
              onPress={() => setBusca('')}
            >
              <FontAwesome
                name="times-circle"
                size={19}
                color={cores.textoSecundario}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* RESULTADOS */}

        <FlatList
          data={usuarios}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderizarUsuario}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={estilos.lista}
          ListEmptyComponent={
            carregando ? (
              <View style={estilos.estado}>
                <ActivityIndicator
                  size="large"
                  color={cores.primario}
                />

                <Text
                  style={[
                    estilos.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Pesquisando usuários...
                </Text>
              </View>
            ) : erro ? (
              <View style={estilos.estado}>
                <FontAwesome
                  name="exclamation-circle"
                  size={35}
                  color="#E05B65"
                />

                <Text
                  style={[
                    estilos.textoEstado,
                    { color: cores.texto },
                  ]}
                >
                  {erro}
                </Text>
              </View>
            ) : busca.trim().length < 2 ? (
              <View style={estilos.estado}>
                <FontAwesome
                  name="users"
                  size={42}
                  color={cores.primario}
                />

                <Text
                  style={[
                    estilos.tituloEstado,
                    { color: cores.texto },
                  ]}
                >
                  Encontre pessoas
                </Text>

                <Text
                  style={[
                    estilos.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Digite pelo menos 2 caracteres do nome
                  para pesquisar usuários.
                </Text>
              </View>
            ) : (
              <View style={estilos.estado}>
                <FontAwesome
                  name="user-o"
                  size={40}
                  color={cores.textoSecundario}
                />

                <Text
                  style={[
                    estilos.tituloEstado,
                    { color: cores.texto },
                  ]}
                >
                  Nenhum usuário encontrado
                </Text>

                <Text
                  style={[
                    estilos.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Tente pesquisar com outro nome.
                </Text>
              </View>
            )
          }
        />
      </View>
    </KeyboardAvoidingView>
  );
}

// ======================================
// ESTILOS
// ======================================

const estilos = StyleSheet.create({
  container: {
    flex: 1,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
    borderBottomWidth: 1,
  },

  botaoVoltar: {
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  tituloContainer: {
    flex: 1,
  },

  titulo: {
    fontSize: 21,
    fontWeight: 'bold',
  },

  subtitulo: {
    fontSize: 12,
    marginTop: 4,
  },

  conteudo: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 20,
  },

  caixaPesquisa: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    gap: 12,
  },

  inputPesquisa: {
    flex: 1,
    fontSize: 15,
    height: '100%',
  },

  lista: {
    paddingTop: 18,
    paddingBottom: 30,
    flexGrow: 1,
  },

  usuario: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 11,
  },

  avatar: {
    width: 51,
    height: 51,
    borderRadius: 26,
    backgroundColor: '#302B3D',
  },

  avatarPadrao: {
    width: 51,
    height: 51,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },

  informacoesUsuario: {
    flex: 1,
    marginLeft: 13,
    marginRight: 10,
  },

  nomeUsuario: {
    fontSize: 15,
    fontWeight: 'bold',
  },

  subtituloUsuario: {
    fontSize: 12,
    marginTop: 5,
  },

  estado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 65,
  },

  tituloEstado: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 17,
  },

  textoEstado: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 12,
  },
});
