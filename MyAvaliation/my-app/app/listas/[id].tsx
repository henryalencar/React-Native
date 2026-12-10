
import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Share,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTema } from '../../src/contexts/temaContext';
import useListasUsuario from '../../src/hooks/useListasUsuario';

import {
  buscarDetalhesLista,
  removerItemLista,
  type Lista,
  type ItemLista,
} from '../../src/services/api/listasService';

const CHAVE_TOKEN = '@myEntertainment:token';
const LIMITE = 10;

const categorias = {
  filme: {
    nome: 'Filme',
    cor: '#E50914',
    icone: 'film',
    tipo: 'movie',
  },
  serie: {
    nome: 'Série',
    cor: '#2563EB',
    icone: 'television',
    tipo: 'tv',
  },
  anime: {
    nome: 'Anime',
    cor: '#DB2777',
    icone: 'star',
    tipo: 'anime',
  },
  jogo: {
    nome: 'Jogo',
    cor: '#16A34A',
    icone: 'gamepad',
    tipo: 'game',
  },
} as const;

export default function DetalhesLista() {
  const { cores } = useTema();

  const { id } = useLocalSearchParams<{ id: string }>();

  // ======================================
  // HOOK DE LISTAS
  // ======================================

  const {
    listas,
    substituir,
    atualizar: atualizarLista,
  } = useListasUsuario<Lista>([]);

  const lista = listas[0] ?? null;

  // ======================================
  // ESTADOS
  // ======================================

  const [itens, setItens] = useState<ItemLista[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [temMais, setTemMais] = useState(false);
  const [total, setTotal] = useState(0);

  // ======================================
  // CARREGAR LISTA
  // ======================================

  const carregarLista = useCallback(
    async (paginaAtual: number = 1, adicionar: boolean = false) => {
      if (!id || !Number.isFinite(Number(id))) {
        setCarregando(false);
        return;
      }

      try {
        if (adicionar) {
          setCarregandoMais(true);
        } else {
          setCarregando(true);
        }

        const token = await AsyncStorage.getItem(CHAVE_TOKEN);

        const resposta = await buscarDetalhesLista(
          Number(id),
          paginaAtual,
          LIMITE,
          token || undefined
        );

        // Atualiza a lista usando o hook
        substituir(resposta.lista ? [resposta.lista] : []);

        // Mantém os itens e a paginação separados
        setItens((anteriores) =>
          adicionar
            ? [...anteriores, ...resposta.itens]
            : resposta.itens
        );

        setTotal(resposta.total);
        setPagina(resposta.pagina);
        setTemMais(resposta.temMais);

      } catch (erro) {
        console.error('Erro ao carregar lista:', erro);

        Alert.alert(
          'Erro',
          erro instanceof Error
            ? erro.message
            : 'Não foi possível carregar os conteúdos desta lista.'
        );

      } finally {
        setCarregando(false);
        setCarregandoMais(false);
      }
    },
    [id, substituir]
  );

  useFocusEffect(
    useCallback(() => {
      carregarLista(1, false);
    }, [carregarLista])
  );

  // ======================================
  // ATUALIZAR
  // ======================================

  async function atualizar() {
    try {
      setAtualizando(true);
      await carregarLista(1, false);
    } finally {
      setAtualizando(false);
    }
  }

  // ======================================
  // CARREGAR MAIS
  // ======================================

  async function carregarMais() {
    if (carregandoMais || !temMais) {
      return;
    }

    await carregarLista(pagina + 1, true);
  }

  // ======================================
  // COMPARTILHAR LISTA
  // ======================================

  async function compartilharLista() {
    if (!lista) return;

    if (lista.privacidade !== 'publica') {
      Alert.alert(
        'Lista privada',
        'Somente listas públicas podem ser compartilhadas.'
      );
      return;
    }

    const link = `pixelcritic://listas/${lista.id}`;

    try {
      await Share.share({
        title: `Lista ${lista.nome} - PixelCritic`,
        message:
          `Confira minha lista "${lista.nome}" no PixelCritic!\n\n${link}`,
      });

    } catch (erro) {
      console.error('Erro ao compartilhar lista:', erro);

      Alert.alert(
        'Erro',
        'Não foi possível compartilhar esta lista.'
      );
    }
  }

  // ======================================
  // ABRIR PERFIL DO CRIADOR
  // ======================================

  function abrirPerfilCriador() {
    if (!lista?.usuario_id) {
      return;
    }

    router.push(`/usuario/${lista.usuario_id}`);
  }

  // ======================================
  // ABRIR CONTEÚDO
  // ======================================

  function abrirConteudo(item: ItemLista) {
    const categoria = categorias[item.tipo_conteudo];

    if (!categoria) {
      Alert.alert('Erro', 'Tipo de conteúdo não reconhecido.');
      return;
    }

    router.push({
      pathname: '/detalhes/[id]',
      params: {
        id: String(item.conteudo_id),
        titulo: item.titulo,
        categoria:
          item.tipo_conteudo === 'jogo'
            ? 'jogos'
            : item.tipo_conteudo === 'filme'
              ? 'filmes'
              : item.tipo_conteudo === 'serie'
                ? 'series'
                : 'anime',
        tipoConteudo: categoria.tipo,
        imagem: item.imagem || '',
        descricao: item.descricao || '',
        nota: item.nota != null ? String(item.nota) : '',
        genero: item.genero || '',
      },
    });
  }

  // ======================================
  // REMOVER CONTEÚDO
  // ======================================

  function confirmarRemocao(item: ItemLista) {
    Alert.alert(
      'Remover conteúdo',
      `Deseja remover "${item.titulo}" desta lista?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: () => executarRemocao(item),
        },
      ]
    );
  }

  async function executarRemocao(item: ItemLista) {
    try {
      const token = await AsyncStorage.getItem(CHAVE_TOKEN);

      if (!token) {
        Alert.alert(
          'Sessão necessária',
          'Entre na sua conta para remover conteúdos.'
        );
        return;
      }

      await removerItemLista(item.id, token);

      setItens((anteriores) =>
        anteriores.filter((conteudo) => conteudo.id !== item.id)
      );

      setTotal((anterior) => Math.max(0, anterior - 1));

      // Atualiza a quantidade de itens usando o hook
      if (lista) {
        atualizarLista(lista.id, {
          total_itens: Math.max(
            0,
            (lista.total_itens ?? total) - 1
          ),
        });
      }

      Alert.alert('Pronto!', 'Conteúdo removido da lista.');

    } catch (erro) {
      Alert.alert(
        'Não foi possível remover',
        erro instanceof Error
          ? erro.message
          : 'Ocorreu um erro ao remover o conteúdo.'
      );
    }
  }

  // ======================================
  // DATA
  // ======================================

  function formatarData(data?: string) {
    if (!data) return '';

    const partes = data.split('-');

    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    return data;
  }

  // ======================================
  // CARD DE CONTEÚDO
  // ======================================

  function renderItem(item: ItemLista) {
    const categoria = categorias[item.tipo_conteudo];

    if (!categoria) return null;

    return (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.cardItem,
          {
            backgroundColor: cores.superficie,
            borderColor: cores.borda,
          },
        ]}
        activeOpacity={0.85}
        onPress={() => abrirConteudo(item)}
      >
        <View style={styles.areaImagem}>
          {item.imagem ? (
            <Image
              source={{ uri: item.imagem }}
              style={styles.imagemItem}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.imagemVazia,
                { backgroundColor: categoria.cor },
              ]}
            >
              <FontAwesome
                name={categoria.icone as any}
                size={30}
                color="#FFFFFF"
              />
            </View>
          )}
        </View>

        <View style={styles.informacoesItem}>
          <View
            style={[
              styles.seloCategoria,
              { backgroundColor: `${categoria.cor}20` },
            ]}
          >
            <FontAwesome
              name={categoria.icone as any}
              size={10}
              color={categoria.cor}
            />

            <Text
              style={[
                styles.textoCategoria,
                { color: categoria.cor },
              ]}
            >
              {categoria.nome}
            </Text>
          </View>

          <Text
            style={[
              styles.tituloItem,
              { color: cores.texto },
            ]}
            numberOfLines={2}
          >
            {item.titulo}
          </Text>

          {!!item.genero && (
            <Text
              style={[
                styles.generoItem,
                { color: cores.textoSecundario },
              ]}
              numberOfLines={1}
            >
              {item.genero}
            </Text>
          )}

          {!!item.data_lancamento && (
            <View style={styles.linhaInformacao}>
              <FontAwesome
                name="calendar"
                size={11}
                color={cores.textoSecundario}
              />

              <Text
                style={[
                  styles.textoInformacao,
                  { color: cores.textoSecundario },
                ]}
              >
                {formatarData(item.data_lancamento)}
              </Text>
            </View>
          )}

          {item.nota != null && (
            <View style={styles.linhaInformacao}>
              <FontAwesome
                name="star"
                size={12}
                color="#F59E0B"
              />

              <Text
                style={[
                  styles.textoInformacao,
                  { color: cores.textoSecundario },
                ]}
              >
                {Number(item.nota).toFixed(1)}
              </Text>
            </View>
          )}

          <View style={styles.rodapeItem}>
            <Text style={styles.textoAbrir}>
              Ver detalhes
            </Text>

            <FontAwesome
              name="chevron-right"
              size={12}
              color="#A78BFA"
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.botaoRemover}
          onPress={() => confirmarRemocao(item)}
          activeOpacity={0.7}
          hitSlop={8}
        >
          <FontAwesome
            name="trash"
            size={15}
            color="#EF4444"
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  // ======================================
  // CARREGAMENTO
  // ======================================

  if (carregando && !lista) {
    return (
      <View
        style={[
          styles.centralizado,
          { backgroundColor: cores.fundo },
        ]}
      >
        <ActivityIndicator size="large" color="#7C3AED" />

        <Text
          style={[
            styles.textoCarregando,
            { color: cores.textoSecundario },
          ]}
        >
          Carregando sua lista...
        </Text>
      </View>
    );
  }

  // ======================================
  // LISTA NÃO ENCONTRADA
  // ======================================

  if (!lista) {
    return (
      <View
        style={[
          styles.centralizado,
          { backgroundColor: cores.fundo },
        ]}
      >
        <FontAwesome
          name="folder-open-o"
          size={48}
          color="#A78BFA"
        />

        <Text
          style={[
            styles.tituloErro,
            { color: cores.texto },
          ]}
        >
          Lista não encontrada
        </Text>

        <TouchableOpacity
          style={styles.botaoVoltar}
          onPress={() => router.back()}
        >
          <Text style={styles.textoBotaoVoltar}>
            Voltar
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ======================================
  // TELA PRINCIPAL
  // ======================================

  const privada = lista.privacidade === 'privada';

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.conteudo}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={atualizar}
            tintColor="#7C3AED"
          />
        }
      >
        {/* VOLTAR */}

        <TouchableOpacity
          style={styles.botaoVoltarTopo}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <FontAwesome
            name="arrow-left"
            size={16}
            color={cores.texto}
          />

          <Text
            style={[
              styles.textoVoltarTopo,
              { color: cores.texto },
            ]}
          >
            Minhas listas
          </Text>
        </TouchableOpacity>

        {/* CAPA DA LISTA */}

        <View style={styles.capaLista}>
          {lista.capa ? (
            <Image
              source={{ uri: lista.capa }}
              style={styles.imagemLista}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.capaPadrao}>
              <FontAwesome
                name="list-alt"
                size={55}
                color="#FFFFFF"
              />
            </View>
          )}

          <View style={styles.sombraCapa} />

          <View style={styles.conteudoCapa}>
            <View
              style={[
                styles.seloPrivacidade,
                {
                  backgroundColor: privada
                    ? 'rgba(245,158,11,0.95)'
                    : 'rgba(16,185,129,0.95)',
                },
              ]}
            >
              <FontAwesome
                name={privada ? 'lock' : 'globe'}
                size={11}
                color="#FFFFFF"
              />

              <Text style={styles.textoPrivacidade}>
                {privada ? 'Privada' : 'Pública'}
              </Text>
            </View>

            <Text style={styles.nomeLista} numberOfLines={2}>
              {lista.nome}
            </Text>

            {!!lista.descricao && (
              <Text
                style={styles.descricaoLista}
                numberOfLines={3}
              >
                {lista.descricao}
              </Text>
            )}
          </View>
        </View>

        {/* RESUMO */}

        <View
          style={[
            styles.resumo,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
        >
          <View style={styles.resumoItem}>
            <FontAwesome
              name="film"
              size={18}
              color="#A78BFA"
            />

            <Text
              style={[
                styles.numeroResumo,
                { color: cores.texto },
              ]}
            >
              {total}
            </Text>

            <Text
              style={[
                styles.legendaResumo,
                { color: cores.textoSecundario },
              ]}
            >
              Conteúdos
            </Text>
          </View>

          <View
            style={[
              styles.divisorResumo,
              { backgroundColor: cores.borda },
            ]}
          />

          {/* CRIADOR DA LISTA */}

          <TouchableOpacity
            style={styles.resumoItem}
            activeOpacity={0.7}
            onPress={abrirPerfilCriador}
          >
            {lista.usuario_foto ? (
              <Image
                source={{ uri: lista.usuario_foto }}
                style={styles.fotoCriador}
                resizeMode="cover"
              />
            ) : (
              <FontAwesome
                name="user"
                size={18}
                color="#A78BFA"
              />
            )}

            <Text
              style={[
                styles.nomeCriador,
                { color: cores.texto },
              ]}
              numberOfLines={1}
            >
              {lista.usuario_nome || 'Minha coleção'}
            </Text>

            <Text
              style={[
                styles.legendaResumo,
                { color: cores.textoSecundario },
              ]}
            >
              Criador
            </Text>
          </TouchableOpacity>
        </View>

        {/* BOTÕES DE AÇÃO */}

        <View style={styles.acoesLista}>
          <TouchableOpacity
            style={styles.botaoEditarLista}
            onPress={() =>
              router.push({
                pathname: '/listas/editar/[id]' as any,
                params: {
                  id: String(lista.id),
                },
              })
            }
            activeOpacity={0.85}
          >
            <FontAwesome
              name="pencil"
              size={15}
              color="#FFFFFF"
            />

            <Text style={styles.textoBotaoAcao}>
              Editar lista
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.botaoCompartilharLista,
              privada && styles.botaoCompartilharDesabilitado,
            ]}
            onPress={compartilharLista}
            activeOpacity={0.85}
          >
            <FontAwesome
              name="share-alt"
              size={15}
              color="#FFFFFF"
            />

            <Text style={styles.textoBotaoAcao}>
              Compartilhar
            </Text>
          </TouchableOpacity>
        </View>

        {/* CABEÇALHO DOS ITENS */}

        <View style={styles.cabecalhoItens}>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.tituloSecao,
                { color: cores.texto },
              ]}
            >
              Conteúdos da lista
            </Text>

            <Text
              style={[
                styles.subtituloSecao,
                { color: cores.textoSecundario },
              ]}
            >
              Toque em um conteúdo para ver os detalhes.
            </Text>
          </View>

          <View style={styles.contador}>
            <Text style={styles.textoContador}>
              {itens.length}/{total}
            </Text>
          </View>
        </View>

        {/* ITENS */}

        {itens.length > 0 ? (
          <View style={styles.listaItens}>
            {itens.map(renderItem)}
          </View>
        ) : (
          <View
            style={[
              styles.estadoVazio,
              {
                backgroundColor: cores.superficie,
                borderColor: cores.borda,
              },
            ]}
          >
            <FontAwesome
              name="film"
              size={42}
              color="#A78BFA"
            />

            <Text
              style={[
                styles.tituloVazio,
                { color: cores.texto },
              ]}
            >
              Lista vazia
            </Text>

            <Text
              style={[
                styles.descricaoVazio,
                { color: cores.textoSecundario },
              ]}
            >
              Você ainda não adicionou nenhum conteúdo a esta lista.
            </Text>
          </View>
        )}

        {/* CARREGAR MAIS */}

        {temMais && (
          <TouchableOpacity
            style={styles.botaoCarregarMais}
            onPress={carregarMais}
            disabled={carregandoMais}
            activeOpacity={0.8}
          >
            {carregandoMais ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <FontAwesome
                  name="plus-circle"
                  size={16}
                  color="#FFFFFF"
                />

                <Text style={styles.textoCarregarMais}>
                  Carregar mais conteúdos
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {/* RODAPÉ */}

        <Text
          style={[
            styles.rodape,
            { color: cores.textoSecundario },
          ]}
        >
          MY ENTERTAINMENT © 2026
        </Text>
      </ScrollView>
    </View>
  );
}

// ======================================
// ESTILOS
// ======================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  conteudo: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },

  centralizado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },

  textoCarregando: {
    fontSize: 13,
    marginTop: 13,
  },

  tituloErro: {
    fontSize: 19,
    fontWeight: 'bold',
    marginTop: 18,
  },

  botaoVoltar: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 11,
    marginTop: 20,
  },

  textoBotaoVoltar: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  botaoVoltarTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
    paddingVertical: 5,
  },

  textoVoltarTopo: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  capaLista: {
    height: 245,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#7C3AED',
    justifyContent: 'flex-end',
  },

  imagemLista: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },

  capaPadrao: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7C3AED',
  },

  sombraCapa: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.48)',
  },

  conteudoCapa: {
    padding: 20,
  },

  seloPrivacidade: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 12,
  },

  textoPrivacidade: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },

  nomeLista: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
  },

  descricaoLista: {
    color: '#F1F5F9',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
  },

  resumo: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    marginTop: 17,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },

  resumoItem: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },

  numeroResumo: {
    fontSize: 22,
    fontWeight: '900',
  },

  nomeCriador: {
    fontSize: 13,
    fontWeight: 'bold',
    maxWidth: '100%',
  },

  fotoCriador: {
    width: 25,
    height: 25,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#7C3AED',
  },

  legendaResumo: {
    fontSize: 11,
  },

  divisorResumo: {
    width: 1,
    height: 55,
    marginHorizontal: 10,
  },

  acoesLista: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 28,
  },

  botaoEditarLista: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  botaoCompartilharLista: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  botaoCompartilharDesabilitado: {
    backgroundColor: '#64748B',
    opacity: 0.7,
  },

  textoBotaoAcao: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },

  cabecalhoItens: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 17,
  },

  tituloSecao: {
    fontSize: 20,
    fontWeight: '900',
  },

  subtituloSecao: {
    fontSize: 11,
    marginTop: 5,
  },

  contador: {
    backgroundColor: 'rgba(124,58,237,0.15)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },

  textoContador: {
    color: '#A78BFA',
    fontSize: 11,
    fontWeight: 'bold',
  },

  listaItens: {
    gap: 13,
  },

  cardItem: {
    minHeight: 155,
    borderWidth: 1,
    borderRadius: 15,
    padding: 11,
    flexDirection: 'row',
    position: 'relative',
  },

  areaImagem: {
    width: 95,
    height: 132,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#374151',
  },

  imagemItem: {
    width: '100%',
    height: '100%',
  },

  imagemVazia: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  informacoesItem: {
    flex: 1,
    marginLeft: 12,
    paddingRight: 20,
    justifyContent: 'center',
  },

  seloCategoria: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    marginBottom: 8,
  },

  textoCategoria: {
    fontSize: 10,
    fontWeight: 'bold',
  },

  tituloItem: {
    fontSize: 14,
    fontWeight: 'bold',
    lineHeight: 19,
  },

  generoItem: {
    fontSize: 11,
    marginTop: 6,
  },

  linhaInformacao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },

  textoInformacao: {
    fontSize: 10,
  },

  rodapeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
  },

  textoAbrir: {
    color: '#A78BFA',
    fontSize: 11,
    fontWeight: 'bold',
  },

  botaoRemover: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(239,68,68,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  estadoVazio: {
    minHeight: 220,
    borderWidth: 1,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },

  tituloVazio: {
    fontSize: 17,
    fontWeight: 'bold',
    marginTop: 16,
  },

  descricaoVazio: {
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },

  botaoCarregarMais: {
    height: 50,
    borderRadius: 12,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 22,
  },

  textoCarregarMais: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  rodape: {
    textAlign: 'center',
    fontSize: 10,
    marginTop: 35,
  },
});
