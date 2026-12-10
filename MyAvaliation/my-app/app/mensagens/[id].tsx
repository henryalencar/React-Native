
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import {
  router,
  useLocalSearchParams,
  useFocusEffect,
} from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { FontAwesome } from '@expo/vector-icons';

import { useTema } from '../../src/contexts/temaContext';

import {
  listarMensagens,
  enviarMensagem,
  marcarMensagensLidas,
} from '../../src/services/api/mensagemService';

// ======================================
// TIPOS
// ======================================

interface Mensagem {
  id: number;
  conversa_id: number;
  remetente_id: number;
  mensagem: string;
  lida_em: string | null;
  criado_em: string;
}

// ======================================
// FORMATAR HORÁRIO
// ======================================

function formatarHorario(data: string): string {
  if (!data) return '';

  const convertida = new Date(data.replace(' ', 'T'));

  if (Number.isNaN(convertida.getTime())) {
    return '';
  }

  return convertida.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ======================================
// TELA
// ======================================

export default function ConversaScreen() {
  const { cores } = useTema();

  const parametros = useLocalSearchParams<{
    id: string;
    usuarioId: string;
    nome: string;
    foto: string;
    usuarioLogadoId: string;
  }>();

  const conversaId = Number(parametros.id);
  const usuarioId = Number(parametros.usuarioId);
  const usuarioLogadoId = Number(parametros.usuarioLogadoId);

  const nome = parametros.nome || 'Usuário';
  const foto = parametros.foto || '';

  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState('');

  const [token, setToken] = useState('');

  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const listaRef = useRef<FlatList<Mensagem>>(null);

  // ======================================
  // CARREGAR TOKEN
  // ======================================

  useEffect(() => {
    async function carregarToken() {
      try {
        const tokenSalvo = await AsyncStorage.getItem(
          '@myEntertainment:token'
        );

        if (!tokenSalvo) {
          router.replace('/login');
          return;
        }

        setToken(tokenSalvo);
      } catch {
        setErro('Não foi possível acessar sua conta.');
        setCarregando(false);
      }
    }

    carregarToken();
  }, []);

  // ======================================
  // BUSCAR MENSAGENS
  // ======================================

  const carregarMensagens = useCallback(async (
    mostrarCarregamento = false
  ) => {
    if (!token || !conversaId) return;

    try {
      if (mostrarCarregamento) {
        setCarregando(true);
      }

      const resposta = await listarMensagens(
        conversaId,
        token
      );

      const lista: Mensagem[] = Array.isArray(resposta.mensagens)
        ? resposta.mensagens
        : [];

      setMensagens(lista);
      setErro('');

      await marcarMensagensLidas(conversaId, token);

    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar as mensagens.'
      );
    } finally {
      setCarregando(false);
    }
  }, [token, conversaId]);

  // ======================================
  // CARREGAR AO ABRIR A TELA
  // ======================================

  useFocusEffect(
    useCallback(() => {
      if (!token) return;

      carregarMensagens(true);
    }, [token, carregarMensagens])
  );

  // ======================================
  // ATUALIZAÇÃO AUTOMÁTICA
  // ======================================

  useEffect(() => {
    if (!token || !conversaId) return;

    const intervalo = setInterval(() => {
      carregarMensagens(false);
    }, 4000);

    return () => clearInterval(intervalo);
  }, [token, conversaId, carregarMensagens]);

  // ======================================
  // ENVIAR MENSAGEM
  // ======================================

  async function enviar() {
    const mensagem = texto.trim();

    if (!mensagem || !token || enviando) {
      return;
    }

    try {
      setEnviando(true);
      setErro('');

      const resposta = await enviarMensagem(
        conversaId,
        mensagem,
        token
      );

      if (resposta.dados) {
        setMensagens((anteriores) => {
          const existe = anteriores.some(
            (item) => item.id === Number(resposta.dados.id)
          );

          if (existe) return anteriores;

          return [...anteriores, resposta.dados as Mensagem];
        });
      }

      setTexto('');

      await marcarMensagensLidas(conversaId, token);

      setTimeout(() => {
        listaRef.current?.scrollToEnd({
          animated: true,
        });
      }, 100);

    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível enviar a mensagem.'
      );
    } finally {
      setEnviando(false);
    }
  }

  // ======================================
  // RENDERIZAR MENSAGEM
  // ======================================

  function renderizarMensagem({ item }: { item: Mensagem }) {
    const minhaMensagem =
      Number(item.remetente_id) === usuarioLogadoId;

    return (
      <View
        style={[
          estilos.linhaMensagem,
          minhaMensagem
            ? estilos.mensagemDireita
            : estilos.mensagemEsquerda,
        ]}
      >
        <View
          style={[
            estilos.balao,
            minhaMensagem
              ? {
                  backgroundColor: cores.primario,
                  borderBottomRightRadius: 4,
                }
              : {
                  backgroundColor: cores.cartao,
                  borderColor: cores.borda,
                  borderWidth: 1,
                  borderBottomLeftRadius: 4,
                },
          ]}
        >
          <Text
            style={[
              estilos.textoMensagem,
              {
                color: minhaMensagem
                  ? '#FFFFFF'
                  : cores.texto,
              },
            ]}
          >
            {item.mensagem}
          </Text>

          <View style={estilos.rodapeMensagem}>
            <Text
              style={[
                estilos.horario,
                {
                  color: minhaMensagem
                    ? '#FFFFFFCC'
                    : cores.textoSecundario,
                },
              ]}
            >
              {formatarHorario(item.criado_em)}
            </Text>

            {minhaMensagem && (
              <FontAwesome
                name="check"
                size={11}
                color="#FFFFFFCC"
              />
            )}
          </View>
        </View>
      </View>
    );
  }

  // ======================================
  // CARREGAMENTO
  // ======================================

  if (carregando && mensagens.length === 0) {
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
          Carregando conversa...
        </Text>
      </View>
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
      keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
    >
      <StatusBar barStyle="light-content" />

      {/* CABEÇALHO */}

      <View
        style={[
          estilos.cabecalho,
          {
            backgroundColor: cores.fundo,
            borderBottomColor: cores.borda,
          },
        ]}
      >
        <TouchableOpacity
          style={estilos.botaoVoltar}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <FontAwesome
            name="arrow-left"
            size={19}
            color={cores.texto}
          />
        </TouchableOpacity>

        {foto ? (
          <Image
            source={{ uri: foto }}
            style={estilos.avatar}
          />
        ) : (
          <View
            style={[
              estilos.avatarPadrao,
              { backgroundColor: cores.cartao },
            ]}
          >
            <FontAwesome
              name="user"
              size={23}
              color={cores.textoSecundario}
            />
          </View>
        )}

        <View style={estilos.infoCabecalho}>
          <Text
            style={[
              estilos.nomeUsuario,
              { color: cores.texto },
            ]}
            numberOfLines={1}
          >
            {nome}
          </Text>

          <Text
            style={[
              estilos.statusUsuario,
              { color: cores.textoSecundario },
            ]}
          >
            Conversa privada
          </Text>
        </View>
      </View>

      {/* ERRO */}

      {erro !== '' && (
        <View style={estilos.areaErro}>
          <Text style={estilos.textoErro}>
            {erro}
          </Text>

          <TouchableOpacity
            onPress={() => carregarMensagens(true)}
          >
            <Text
              style={{
                color: cores.primario,
                fontWeight: 'bold',
              }}
            >
              Tentar novamente
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* LISTA DE MENSAGENS */}

      <FlatList
        ref={listaRef}
        data={mensagens}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderizarMensagem}
        contentContainerStyle={estilos.lista}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          listaRef.current?.scrollToEnd({
            animated: true,
          });
        }}
        ListEmptyComponent={
          !carregando ? (
            <View style={estilos.vazio}>
              <FontAwesome
                name="comments-o"
                size={42}
                color={cores.primario}
              />

              <Text
                style={[
                  estilos.textoVazio,
                  { color: cores.textoSecundario },
                ]}
              >
                Nenhuma mensagem ainda.
                Envie uma mensagem para começar!
              </Text>
            </View>
          ) : undefined
        }
      />

      {/* CAMPO DE ENVIO */}

      <View
        style={[
          estilos.areaEnvio,
          {
            backgroundColor: cores.fundo,
            borderTopColor: cores.borda,
          },
        ]}
      >
        <TextInput
          style={[
            estilos.inputMensagem,
            {
              backgroundColor: cores.cartao,
              borderColor: cores.borda,
              color: cores.texto,
            },
          ]}
          value={texto}
          onChangeText={setTexto}
          placeholder="Digite sua mensagem..."
          placeholderTextColor={cores.textoSecundario}
          multiline
          maxLength={5000}
          editable={!enviando}
        />

        <TouchableOpacity
          style={[
            estilos.botaoEnviar,
            {
              backgroundColor: cores.primario,
              opacity: !texto.trim() || enviando ? 0.5 : 1,
            },
          ]}
          onPress={enviar}
          disabled={!texto.trim() || enviando}
          activeOpacity={0.8}
        >
          {enviando ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <FontAwesome
              name="send"
              size={17}
              color="#FFFFFF"
            />
          )}
        </TouchableOpacity>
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
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    gap: 12,
  },

  botaoVoltar: {
    width: 35,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
  },

  avatarPadrao: {
    width: 43,
    height: 43,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoCabecalho: {
    flex: 1,
  },

  nomeUsuario: {
    fontSize: 16,
    fontWeight: 'bold',
  },

  statusUsuario: {
    fontSize: 11,
    marginTop: 4,
  },

  lista: {
    paddingHorizontal: 15,
    paddingVertical: 18,
    flexGrow: 1,
  },

  linhaMensagem: {
    width: '100%',
    flexDirection: 'row',
    marginBottom: 12,
  },

  mensagemDireita: {
    justifyContent: 'flex-end',
  },

  mensagemEsquerda: {
    justifyContent: 'flex-start',
  },

  balao: {
    maxWidth: '82%',
    minWidth: 75,
    paddingHorizontal: 13,
    paddingTop: 11,
    paddingBottom: 7,
    borderRadius: 16,
  },

  textoMensagem: {
    fontSize: 14,
    lineHeight: 21,
  },

  rodapeMensagem: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
  },

  horario: {
    fontSize: 10,
  },

  vazio: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 35,
    paddingVertical: 100,
  },

  textoVazio: {
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 15,
  },

  areaEnvio: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 10,
  },

  inputMensagem: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },

  botaoEnviar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  areaErro: {
    margin: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#EF444415',
    gap: 7,
  },

  textoErro: {
    color: '#EF4444',
    fontSize: 12,
  },
});
