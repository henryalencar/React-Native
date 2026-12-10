
import React, { useCallback, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';

import {
  useLocalSearchParams,
  useFocusEffect,
  router,
} from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontAwesome } from '@expo/vector-icons';

import { useTema } from '../../../src/contexts/temaContext';
import { API_URL } from '../../../src/services/api/config';

// ======================================
// TIPOS
// ======================================

type TipoMensagem = 'usuario' | 'sistema';

type Mensagem = {
  id: number;
  comunidade_id: number;
  usuario_id: number;
  usuario_nome: string;
  usuario_foto: string | null;
  mensagem: string;
  tipo?: TipoMensagem | string;
  criado_em: string;
  atualizado_em?: string;
};

type RespostaAPI = {
  sucesso: boolean;
  mensagem?: string;
  mensagens?: Mensagem[];
  dados?: Mensagem;
  total?: number;
};

// ======================================
// TELA
// ======================================

export default function ChatComunidade() {
  const { cores } = useTema();

  const parametros = useLocalSearchParams<{
    id: string;
    nome?: string;
  }>();

  const comunidadeId = Number(parametros.id);
  const nomeComunidade = parametros.nome || 'Comunidade';

  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [usuarioId, setUsuarioId] = useState<number | null>(null);

  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const [mensagemEditando, setMensagemEditando] =
    useState<number | null>(null);

  const [textoEdicao, setTextoEdicao] = useState('');

  const listaRef = useRef<FlatList<Mensagem>>(null);

  // ======================================
  // TOKEN E REQUISIÇÕES
  // ======================================

  async function obterToken() {
    const token = await AsyncStorage.getItem(
      '@myEntertainment:token'
    );

    if (!token) {
      throw new Error('Sua sessão expirou. Entre novamente.');
    }

    return token;
  }

  async function requisicao(
    endpoint: string,
    metodo: 'GET' | 'POST' = 'GET',
    dados?: Record<string, any>
  ): Promise<RespostaAPI> {
    const token = await obterToken();

    const resposta = await fetch(`${API_URL}${endpoint}`, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      ...(dados ? { body: JSON.stringify(dados) } : {}),
    });

    const resultado = await resposta.json();

    if (!resposta.ok || !resultado.sucesso) {
      throw new Error(
        resultado.mensagem || 'Não foi possível realizar a operação.'
      );
    }

    return resultado;
  }

  // ======================================
  // CARREGAR USUÁRIO
  // ======================================

  const carregarUsuario = useCallback(async () => {
    try {
      const usuarioSalvo = await AsyncStorage.getItem(
        '@myEntertainment:usuario'
      );

      if (usuarioSalvo) {
        const usuario = JSON.parse(usuarioSalvo);
        setUsuarioId(Number(usuario.id));
      }
    } catch (erro) {
      console.error('Erro ao carregar usuário:', erro);
    }
  }, []);

  // ======================================
  // LISTAR MENSAGENS
  // ======================================

  const carregarMensagens = useCallback(
    async (silencioso = false) => {
      if (!comunidadeId || Number.isNaN(comunidadeId)) {
        setCarregando(false);
        return;
      }

      try {
        if (!silencioso) {
          setCarregando(true);
        }

        const resultado = await requisicao(
          `/comunidades/listar_mensagens.php?comunidade_id=${comunidadeId}&pagina=1&limite=30`
        );

        const lista = resultado.mensagens || [];

        lista.sort((a, b) => a.id - b.id);

        setMensagens(lista);
      } catch (erro: any) {
        console.error('Erro ao carregar mensagens:', erro);

        if (!silencioso) {
          Alert.alert(
            'Erro ao carregar chat',
            erro.message || 'Tente novamente.'
          );
        }
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [comunidadeId]
  );

  // ======================================
  // ATUALIZAÇÃO AUTOMÁTICA
  // ======================================

  useFocusEffect(
    useCallback(() => {
      carregarUsuario();
      carregarMensagens();

      const intervalo = setInterval(() => {
        carregarMensagens(true);
      }, 5000);

      return () => clearInterval(intervalo);
    }, [carregarUsuario, carregarMensagens])
  );

  // ======================================
  // ENVIAR MENSAGEM
  // ======================================

  async function enviarMensagem() {
    const mensagem = texto.trim();

    if (!mensagem || enviando) return;

    if (mensagem.length > 5000) {
      Alert.alert(
        'Mensagem muito longa',
        'Sua mensagem deve ter no máximo 5000 caracteres.'
      );
      return;
    }

    try {
      setEnviando(true);

      const resultado = await requisicao(
        '/comunidades/enviar_mensagem.php',
        'POST',
        {
          comunidade_id: comunidadeId,
          mensagem,
        }
      );

      if (resultado.dados) {
        setMensagens((anterior) => {
          const existe = anterior.some(
            (item) => item.id === resultado.dados!.id
          );

          if (existe) return anterior;

          return [...anterior, resultado.dados!].sort(
            (a, b) => a.id - b.id
          );
        });
      } else {
        await carregarMensagens(true);
      }

      setTexto('');

      setTimeout(() => {
        listaRef.current?.scrollToEnd({ animated: true });
      }, 150);
    } catch (erro: any) {
      Alert.alert(
        'Não foi possível enviar',
        erro.message || 'Tente novamente.'
      );
    } finally {
      setEnviando(false);
    }
  }

  // ======================================
  // EDITAR MENSAGEM
  // ======================================

  function iniciarEdicao(item: Mensagem) {
    if (item.tipo === 'sistema') return;

    setMensagemEditando(item.id);
    setTextoEdicao(item.mensagem);
  }

  async function salvarEdicao() {
    const mensagem = textoEdicao.trim();

    if (!mensagem || !mensagemEditando) return;

    try {
      setEnviando(true);

      await requisicao(
        '/comunidades/editar_mensagem.php',
        'POST',
        {
          id: mensagemEditando,
          mensagem,
        }
      );

      setMensagens((anterior) =>
        anterior.map((item) =>
          item.id === mensagemEditando
            ? { ...item, mensagem }
            : item
        )
      );

      setMensagemEditando(null);
      setTextoEdicao('');
    } catch (erro: any) {
      Alert.alert(
        'Erro ao editar',
        erro.message || 'Não foi possível editar a mensagem.'
      );
    } finally {
      setEnviando(false);
    }
  }

  // ======================================
  // EXCLUIR MENSAGEM
  // ======================================

  function confirmarExclusao(item: Mensagem) {
    if (item.tipo === 'sistema') return;

    Alert.alert(
      'Excluir mensagem',
      'Tem certeza de que deseja excluir esta mensagem?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => excluirMensagem(item.id),
        },
      ]
    );
  }

  async function excluirMensagem(id: number) {
    try {
      await requisicao(
        '/comunidades/excluir_mensagem.php',
        'POST',
        { id }
      );

      setMensagens((anterior) =>
        anterior.filter((item) => item.id !== id)
      );
    } catch (erro: any) {
      Alert.alert(
        'Erro ao excluir',
        erro.message || 'Não foi possível excluir a mensagem.'
      );
    }
  }

  // ======================================
  // HORÁRIO
  // ======================================

  function formatarHorario(data: string) {
    if (!data) return '';

    const partes = data.split(' ');
    return partes[1]?.substring(0, 5) || '';
  }

  // ======================================
  // IDENTIFICAR AVISO DO SISTEMA
  // ======================================

  function identificarEvento(mensagem: string) {
    const texto = mensagem.toLowerCase();

    if (texto.includes('entrou na comunidade')) {
      return {
        icone: 'user-plus' as const,
        titulo: 'Novo membro',
        cor: '#22C55E',
      };
    }

    if (texto.includes('saiu da comunidade')) {
      return {
        icone: 'sign-out' as const,
        titulo: 'Saída da comunidade',
        cor: '#F59E0B',
      };
    }

    if (
      texto.includes('foi removido da comunidade') ||
      texto.includes('foi removida da comunidade')
    ) {
      return {
        icone: 'user-times' as const,
        titulo: 'Membro removido',
        cor: '#EF4444',
      };
    }

    return {
      icone: 'info-circle' as const,
      titulo: 'Aviso da comunidade',
      cor: cores.primario,
    };
  }

  // ======================================
  // RENDERIZAR AVISO DO SISTEMA
  // ======================================

  function renderizarAvisoSistema(item: Mensagem) {
    const evento = identificarEvento(item.mensagem);

    return (
      <View style={styles.linhaSistema}>
        <View
          style={[
            styles.avisoSistema,
            {
              backgroundColor: cores.cartao,
              borderColor: cores.borda,
            },
          ]}
        >
          <View
            style={[
              styles.iconeSistema,
              {
                backgroundColor: `${evento.cor}20`,
              },
            ]}
          >
            <FontAwesome
              name={evento.icone}
              size={14}
              color={evento.cor}
            />
          </View>

          <View style={styles.conteudoSistema}>
            <Text
              style={[
                styles.tituloSistema,
                { color: evento.cor },
              ]}
            >
              {evento.titulo}
            </Text>

            <Text
              style={[
                styles.textoSistema,
                { color: cores.texto },
              ]}
            >
              {item.mensagem}
            </Text>

            <Text
              style={[
                styles.horarioSistema,
                { color: cores.textoSecundario },
              ]}
            >
              {formatarHorario(item.criado_em)}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // ======================================
  // FOTO DO USUÁRIO
  // ======================================

  function renderizarAvatar(item: Mensagem) {
    return item.usuario_foto ? (
      <Image
        source={{ uri: item.usuario_foto }}
        style={styles.avatar}
      />
    ) : (
      <View
        style={[
          styles.avatar,
          styles.avatarVazio,
          { backgroundColor: cores.superficie },
        ]}
      >
        <FontAwesome
          name="user"
          size={15}
          color={cores.textoSecundario}
        />
      </View>
    );
  }

  // ======================================
  // MENSAGEM
  // ======================================

  function renderizarMensagem({ item }: { item: Mensagem }) {
    // Avisos automáticos são renderizados separadamente.
    if (item.tipo === 'sistema') {
      return renderizarAvisoSistema(item);
    }

    const minhaMensagem = item.usuario_id === usuarioId;
    const editando = mensagemEditando === item.id;

    return (
      <View
        style={[
          styles.linhaMensagem,
          minhaMensagem && styles.linhaMinhaMensagem,
        ]}
      >
        {!minhaMensagem && renderizarAvatar(item)}

        <View
          style={[
            styles.grupoMensagem,
            minhaMensagem && styles.grupoMinhaMensagem,
          ]}
        >
          <Text
            style={[
              styles.nomeAutor,
              {
                color: minhaMensagem
                  ? cores.primario
                  : cores.textoSecundario,
                textAlign: minhaMensagem ? 'right' : 'left',
              },
            ]}
          >
            {minhaMensagem ? 'Você' : item.usuario_nome}
          </Text>

          <TouchableOpacity
            activeOpacity={0.9}
            disabled={!minhaMensagem || editando}
            onLongPress={() => {
              if (!minhaMensagem || item.tipo === 'sistema') return;

              Alert.alert(
                'Sua mensagem',
                'O que deseja fazer?',
                [
                  {
                    text: 'Editar',
                    onPress: () => iniciarEdicao(item),
                  },
                  {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: () => confirmarExclusao(item),
                  },
                  {
                    text: 'Cancelar',
                    style: 'cancel',
                  },
                ]
              );
            }}
            style={[
              styles.balao,
              {
                backgroundColor: minhaMensagem
                  ? cores.primario
                  : cores.cartao,
                borderColor: minhaMensagem
                  ? cores.primario
                  : cores.borda,
              },
            ]}
          >
            <Text
              style={[
                styles.textoMensagem,
                {
                  color: minhaMensagem
                    ? '#FFFFFF'
                    : cores.texto,
                },
              ]}
            >
              {item.mensagem}
            </Text>

            <Text
              style={[
                styles.horario,
                {
                  color: minhaMensagem
                    ? '#FFFFFFB8'
                    : cores.textoSecundario,
                },
              ]}
            >
              {formatarHorario(item.criado_em)}
            </Text>
          </TouchableOpacity>
        </View>

        {minhaMensagem && renderizarAvatar(item)}
      </View>
    );
  }

  // ======================================
  // INTERFACE
  // ======================================

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
    >
      <StatusBar barStyle="light-content" />

      {/* CABEÇALHO */}

      <View
        style={[
          styles.cabecalho,
          {
            backgroundColor: cores.cartao,
            borderBottomColor: cores.borda,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.botaoVoltar}
          onPress={() => router.back()}
        >
          <FontAwesome
            name="arrow-left"
            size={19}
            color={cores.texto}
          />
        </TouchableOpacity>

        <View style={styles.cabecalhoTexto}>
          <Text
            style={[
              styles.titulo,
              { color: cores.texto },
            ]}
            numberOfLines={1}
          >
            {nomeComunidade}
          </Text>

          <Text
            style={[
              styles.subtitulo,
              { color: cores.textoSecundario },
            ]}
          >
            <FontAwesome name="users" size={11} /> Chat da comunidade
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => carregarMensagens()}
          style={styles.botaoAtualizar}
        >
          <FontAwesome
            name="refresh"
            size={17}
            color={cores.primario}
          />
        </TouchableOpacity>
      </View>

      {/* MENSAGENS */}

      {carregando ? (
        <View style={styles.estado}>
          <ActivityIndicator
            size="large"
            color={cores.primario}
          />

          <Text
            style={[
              styles.estadoTexto,
              { color: cores.textoSecundario },
            ]}
          >
            Carregando conversa...
          </Text>
        </View>
      ) : (
        <FlatList
          ref={listaRef}
          data={mensagens}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderizarMensagem}
          contentContainerStyle={styles.lista}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onRefresh={() => {
            setAtualizando(true);
            carregarMensagens(true);
          }}
          refreshing={atualizando}
          ListEmptyComponent={
            <View style={styles.vazio}>
              <View
                style={[
                  styles.iconeVazio,
                  { backgroundColor: cores.cartao },
                ]}
              >
                <FontAwesome
                  name="comments"
                  size={32}
                  color={cores.primario}
                />
              </View>

              <Text
                style={[
                  styles.vazioTitulo,
                  { color: cores.texto },
                ]}
              >
                Comece a conversa!
              </Text>

              <Text
                style={[
                  styles.vazioDescricao,
                  { color: cores.textoSecundario },
                ]}
              >
                Seja a primeira pessoa a enviar uma mensagem nesta comunidade.
              </Text>
            </View>
          }
        />
      )}

      {/* ÁREA DE EDIÇÃO */}

      {mensagemEditando !== null && (
        <View
          style={[
            styles.avisoEdicao,
            {
              backgroundColor: cores.cartao,
              borderTopColor: cores.borda,
            },
          ]}
        >
          <Text
            style={[
              styles.textoAvisoEdicao,
              { color: cores.primario },
            ]}
          >
            Editando mensagem
          </Text>

          <TouchableOpacity
            onPress={() => {
              setMensagemEditando(null);
              setTextoEdicao('');
            }}
          >
            <FontAwesome
              name="times"
              size={17}
              color={cores.textoSecundario}
            />
          </TouchableOpacity>
        </View>
      )}

      {/* CAMPO DE ENVIO */}

      <View
        style={[
          styles.areaEnvio,
          {
            backgroundColor: cores.cartao,
            borderTopColor: cores.borda,
          },
        ]}
      >
        <TextInput
          style={[
            styles.inputMensagem,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
              color: cores.texto,
            },
          ]}
          placeholder={
            mensagemEditando !== null
              ? 'Edite sua mensagem...'
              : 'Escreva uma mensagem...'
          }
          placeholderTextColor={cores.textoSecundario}
          value={
            mensagemEditando !== null
              ? textoEdicao
              : texto
          }
          onChangeText={
            mensagemEditando !== null
              ? setTextoEdicao
              : setTexto
          }
          multiline
          maxLength={5000}
        />

        <TouchableOpacity
          style={[
            styles.botaoEnviar,
            {
              backgroundColor: cores.primario,
              opacity: enviando ? 0.6 : 1,
            },
          ]}
          onPress={
            mensagemEditando !== null
              ? salvarEdicao
              : enviarMensagem
          }
          disabled={
            enviando ||
            !(mensagemEditando !== null
              ? textoEdicao.trim()
              : texto.trim())
          }
        >
          {enviando ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <FontAwesome
              name={mensagemEditando !== null ? 'check' : 'send'}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 17,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },

  botaoVoltar: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cabecalhoTexto: {
    flex: 1,
    marginLeft: 10,
  },

  titulo: {
    fontSize: 17,
    fontWeight: '800',
  },

  subtitulo: {
    fontSize: 12,
    marginTop: 3,
  },

  botaoAtualizar: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },

  lista: {
    paddingHorizontal: 15,
    paddingVertical: 18,
    flexGrow: 1,
  },

  linhaMensagem: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 17,
  },

  linhaMinhaMensagem: {
    justifyContent: 'flex-end',
  },

  avatar: {
    width: 33,
    height: 33,
    borderRadius: 17,
    marginHorizontal: 9,
    backgroundColor: '#302B3D',
  },

  avatarVazio: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  grupoMensagem: {
    maxWidth: '75%',
  },

  grupoMinhaMensagem: {
    alignItems: 'flex-end',
  },

  nomeAutor: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 5,
    marginHorizontal: 4,
  },

  balao: {
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 7,
    borderRadius: 17,
    borderWidth: 1,
    minWidth: 75,
  },

  textoMensagem: {
    fontSize: 14,
    lineHeight: 21,
  },

  horario: {
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 5,
  },

  // AVISOS AUTOMÁTICOS

  linhaSistema: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 18,
    paddingHorizontal: 12,
  },

  avisoSistema: {
    width: '100%',
    maxWidth: 330,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
  },

  iconeSistema: {
    width: 37,
    height: 37,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  conteudoSistema: {
    flex: 1,
  },

  tituloSistema: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },

  textoSistema: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },

  horarioSistema: {
    fontSize: 10,
    marginTop: 5,
  },

  estado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  estadoTexto: {
    fontSize: 13,
    marginTop: 12,
  },

  vazio: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    minHeight: 350,
  },

  iconeVazio: {
    width: 75,
    height: 75,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },

  vazioTitulo: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },

  vazioDescricao: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },

  avisoEdicao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 17,
    paddingVertical: 9,
    borderTopWidth: 1,
  },

  textoAvisoEdicao: {
    fontSize: 12,
    fontWeight: '700',
  },

  areaEnvio: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 9,
  },

  inputMensagem: {
    flex: 1,
    minHeight: 45,
    maxHeight: 120,
    borderRadius: 23,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
  },

  botaoEnviar: {
    width: 45,
    height: 45,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
