
import React, { useEffect, useMemo, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Pressable,
  Animated,
  Easing,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { FontAwesome } from '@expo/vector-icons';
import { router } from 'expo-router';

import { useTema } from '../../src/contexts/temaContext';
import { useIdioma } from '../../src/contexts/idiomaContext';
import { useFavoritos } from '../../src/contexts/favoritosContext';

import useAtualizacao from '../../src/hooks/useAtualizacao';
import useListasUsuario from '../../src/hooks/useListasUsuario';

import type { StatusFavorito } from '../../src/services/api/favoritosService';

import {
  listarMinhasListas,
  adicionarItemLista,
  type Lista,
  type TipoConteudoLista,
} from '../../src/services/api/listasService';

// ======================================
// TRADUÇÕES
// ======================================

const TEXTOS = {
  pt: {
    subtitulo: 'PIXELCRITIC',
    titulo: 'Minha coleção',
    descricao: 'Todos os seus favoritos em um só lugar.',
    suaColecao: 'Sua coleção',
    conteudosSalvos: 'conteúdos salvos',
    minhasListas: 'Minhas listas',
    descricaoListas: 'Organize seus filmes, séries, animes e jogos.',
    categorias: 'Categorias',
    todos: 'Todos',
    filmes: 'Filmes',
    series: 'Séries',
    animes: 'Animes',
    jogos: 'Jogos',
    progresso: 'Progresso',
    queroAssistir: 'Quero assistir',
    assistindo: 'Assistindo',
    concluido: 'Concluído',
    abandonado: 'Abandonado',
    queroJogar: 'Quero jogar',
    jogando: 'Jogando',
    zerado: 'Zerado',
    pesquisar: 'Pesquisar na coleção...',
    seusFavoritos: 'Seus favoritos',
    encontrados: 'encontrados',
    carregandoColecao: 'Carregando sua coleção...',
    nenhumResultado: 'Nenhum resultado encontrado',
    colecaoVazia: 'Sua coleção está vazia',
    nenhumConteudo: 'Nenhum conteúdo encontrado',
    tenteOutroNome: 'Tente pesquisar por outro nome.',
    exploreVazio: 'Explore filmes, séries e jogos e adicione seus favoritos para encontrá-los aqui.',
    tenteOutroFiltro: 'Tente escolher outra categoria ou status.',
    verDetalhes: 'Ver detalhes',
    adicionarLista: 'Adicionar à lista',
    alterarStatus: 'Alterar status',
    remover: 'Remover',
    erro: 'Erro',
    erroAtualizar: 'Não foi possível atualizar sua coleção.',
    removerFavorito: 'Remover favorito',
    confirmarRemocao: 'Deseja remover "{titulo}" da sua coleção?',
    cancelar: 'Cancelar',
    statusAtualizado: 'Status atualizado!',
    progressoSalvo: 'O progresso do conteúdo foi salvo na sua coleção.',
    erroStatus: 'Não foi possível atualizar o status.',
    atualizarProgresso: 'Atualizar progresso',
    instrucaoStatus: 'Escolha o status atual deste conteúdo:',
    salvando: 'Salvando alteração...',
    sessaoExpirada: 'Sessão expirada',
    fazerLoginListas: 'Faça login novamente para adicionar conteúdos às suas listas.',
    erroListas: 'Não foi possível carregar suas listas.',
    adicionarListaTitulo: 'Adicionar à lista',
    escolherLista: 'Escolha em qual lista deseja adicionar este conteúdo:',
    carregandoListas: 'Carregando suas listas...',
    conteudos: 'conteúdos',
    publica: 'Pública',
    privada: 'Privada',
    semListas: 'Você ainda não tem listas',
    criarListaDescricao: 'Crie uma lista para organizar seus filmes, séries, animes e jogos.',
    criarPrimeiraLista: 'Criar minha primeira lista',
    adicionadoSucesso: 'Adicionado com sucesso!',
    conteudoAdicionado: '"{titulo}" foi adicionado à lista "{lista}".',
    naoFoiPossivelAdicionar: 'Não foi possível adicionar',
    erroAdicionarConteudo: 'Ocorreu um erro ao adicionar o conteúdo.',
    loginContinuar: 'Faça login novamente para continuar.',
    adicionandoConteudo: 'Adicionando conteúdo...',
    statusQueroVer: 'Quero assistir',
    statusAssistindo: 'Assistindo',
    statusConcluido: 'Concluído',
    statusAbandonado: 'Abandonado',
    statusQueroJogar: 'Quero jogar',
    statusJogando: 'Jogando',
    statusZerado: 'Zerado',
  },

  en: {
    subtitulo: 'PIXELCRITIC',
    titulo: 'My Collection',
    descricao: 'All your favorites in one place.',
    suaColecao: 'Your collection',
    conteudosSalvos: 'saved items',
    minhasListas: 'My Lists',
    descricaoListas: 'Organize your movies, TV shows, anime and games.',
    categorias: 'Categories',
    todos: 'All',
    filmes: 'Movies',
    series: 'TV Shows',
    animes: 'Anime',
    jogos: 'Games',
    progresso: 'Progress',
    queroAssistir: 'Want to watch',
    assistindo: 'Watching',
    concluido: 'Completed',
    abandonado: 'Dropped',
    queroJogar: 'Want to play',
    jogando: 'Playing',
    zerado: 'Completed',
    pesquisar: 'Search collection...',
    seusFavoritos: 'Your favorites',
    encontrados: 'found',
    carregandoColecao: 'Loading your collection...',
    nenhumResultado: 'No results found',
    colecaoVazia: 'Your collection is empty',
    nenhumConteudo: 'No content found',
    tenteOutroNome: 'Try searching for another name.',
    exploreVazio: 'Explore movies, TV shows and games and add your favorites to find them here.',
    tenteOutroFiltro: 'Try choosing another category or status.',
    verDetalhes: 'View details',
    adicionarLista: 'Add to list',
    alterarStatus: 'Change status',
    remover: 'Remove',
    erro: 'Error',
    erroAtualizar: 'Could not update your collection.',
    removerFavorito: 'Remove favorite',
    confirmarRemocao: 'Do you want to remove "{titulo}" from your collection?',
    cancelar: 'Cancel',
    statusAtualizado: 'Status updated!',
    progressoSalvo: 'Your content progress has been saved to your collection.',
    erroStatus: 'Could not update the status.',
    atualizarProgresso: 'Update progress',
    instrucaoStatus: 'Choose the current status of this item:',
    salvando: 'Saving changes...',
    sessaoExpirada: 'Session expired',
    fazerLoginListas: 'Please log in again to add content to your lists.',
    erroListas: 'Could not load your lists.',
    adicionarListaTitulo: 'Add to list',
    escolherLista: 'Choose which list you want to add this item to:',
    carregandoListas: 'Loading your lists...',
    conteudos: 'items',
    publica: 'Public',
    privada: 'Private',
    semListas: 'You do not have any lists yet',
    criarListaDescricao: 'Create a list to organize your movies, TV shows, anime and games.',
    criarPrimeiraLista: 'Create my first list',
    adicionadoSucesso: 'Added successfully!',
    conteudoAdicionado: '"{titulo}" was added to the list "{lista}".',
    naoFoiPossivelAdicionar: 'Could not add item',
    erroAdicionarConteudo: 'An error occurred while adding the content.',
    loginContinuar: 'Please log in again to continue.',
    adicionandoConteudo: 'Adding content...',
    statusQueroVer: 'Want to watch',
    statusAssistindo: 'Watching',
    statusConcluido: 'Completed',
    statusAbandonado: 'Dropped',
    statusQueroJogar: 'Want to play',
    statusJogando: 'Playing',
    statusZerado: 'Completed',
  },

  es: {
    subtitulo: 'PIXELCRITIC',
    titulo: 'Mi colección',
    descricao: 'Todos tus favoritos en un solo lugar.',
    suaColecao: 'Tu colección',
    conteudosSalvos: 'contenidos guardados',
    minhasListas: 'Mis listas',
    descricaoListas: 'Organiza tus películas, series, animes y juegos.',
    categorias: 'Categorías',
    todos: 'Todos',
    filmes: 'Películas',
    series: 'Series',
    animes: 'Animes',
    jogos: 'Juegos',
    progresso: 'Progreso',
    queroAssistir: 'Quiero ver',
    assistindo: 'Viendo',
    concluido: 'Completado',
    abandonado: 'Abandonado',
    queroJogar: 'Quiero jugar',
    jogando: 'Jugando',
    zerado: 'Completado',
    pesquisar: 'Buscar en la colección...',
    seusFavoritos: 'Tus favoritos',
    encontrados: 'encontrados',
    carregandoColecao: 'Cargando tu colección...',
    nenhumResultado: 'No se encontraron resultados',
    colecaoVazia: 'Tu colección está vacía',
    nenhumConteudo: 'No se encontró contenido',
    tenteOutroNome: 'Intenta buscar otro nombre.',
    exploreVazio: 'Explora películas, series y juegos y añade tus favoritos para encontrarlos aquí.',
    tenteOutroFiltro: 'Intenta elegir otra categoría o estado.',
    verDetalhes: 'Ver detalles',
    adicionarLista: 'Añadir a la lista',
    alterarStatus: 'Cambiar estado',
    remover: 'Eliminar',
    erro: 'Error',
    erroAtualizar: 'No se pudo actualizar tu colección.',
    removerFavorito: 'Eliminar favorito',
    confirmarRemocao: '¿Quieres eliminar "{titulo}" de tu colección?',
    cancelar: 'Cancelar',
    statusAtualizado: '¡Estado actualizado!',
    progressoSalvo: 'El progreso del contenido se guardó en tu colección.',
    erroStatus: 'No se pudo actualizar el estado.',
    atualizarProgresso: 'Actualizar progreso',
    instrucaoStatus: 'Elige el estado actual de este contenido:',
    salvando: 'Guardando cambios...',
    sessaoExpirada: 'Sesión expirada',
    fazerLoginListas: 'Inicia sesión de nuevo para añadir contenidos a tus listas.',
    erroListas: 'No se pudieron cargar tus listas.',
    adicionarListaTitulo: 'Añadir a la lista',
    escolherLista: 'Elige a qué lista deseas añadir este contenido:',
    carregandoListas: 'Cargando tus listas...',
    conteudos: 'contenidos',
    publica: 'Pública',
    privada: 'Privada',
    semListas: 'Todavía no tienes listas',
    criarListaDescricao: 'Crea una lista para organizar tus películas, series, animes y juegos.',
    criarPrimeiraLista: 'Crear mi primera lista',
    adicionadoSucesso: '¡Añadido correctamente!',
    conteudoAdicionado: '"{titulo}" se añadió a la lista "{lista}".',
    naoFoiPossivelAdicionar: 'No se pudo añadir',
    erroAdicionarConteudo: 'Ocurrió un error al añadir el contenido.',
    loginContinuar: 'Inicia sesión de nuevo para continuar.',
    adicionandoConteudo: 'Añadiendo contenido...',
    statusQueroVer: 'Quiero ver',
    statusAssistindo: 'Viendo',
    statusConcluido: 'Completado',
    statusAbandonado: 'Abandonado',
    statusQueroJogar: 'Quiero jugar',
    statusJogando: 'Jugando',
    statusZerado: 'Completado',
  },
};

// ======================================
// TIPOS E CONFIGURAÇÕES
// ======================================

type Filtro =
  | 'todos'
  | 'filmes'
  | 'series'
  | 'animes'
  | 'jogos';

type FiltroStatus = 'todos' | StatusFavorito;

const STATUS_VIDEO: StatusFavorito[] = [
  'quero_ver',
  'assistindo',
  'concluido',
  'abandonado',
];

const STATUS_JOGO: StatusFavorito[] = [
  'quero_jogar',
  'jogando',
  'zerado',
];

const STATUS_INFO: Record<
  StatusFavorito,
  { cor: string; icone: string }
> = {
  quero_ver: { cor: '#3B82F6', icone: 'bookmark' },
  assistindo: { cor: '#F59E0B', icone: 'play-circle' },
  concluido: { cor: '#10B981', icone: 'check-circle' },
  abandonado: { cor: '#EF4444', icone: 'times-circle' },
  quero_jogar: { cor: '#3B82F6', icone: 'bookmark' },
  jogando: { cor: '#F59E0B', icone: 'gamepad' },
  zerado: { cor: '#10B981', icone: 'check-circle' },
};

// ======================================
// TELA MINHA COLEÇÃO
// ======================================

export default function Colecao() {
  const { cores } = useTema();
  const { idioma } = useIdioma();

  const t = TEXTOS[idioma] || TEXTOS.pt;

  // Animação do botão Minhas listas
  const animacaoListas = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulsacao = Animated.loop(
      Animated.sequence([
        Animated.timing(animacaoListas, {
          toValue: 1.035,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(animacaoListas, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(700),
      ])
    );

    pulsacao.start();

    return () => pulsacao.stop();
  }, [animacaoListas]);

  const {
    favoritos,
    carregandoFavoritos,
    removerFavorito,
    carregarFavoritos,
    alterarStatus,
  } = useFavoritos();

  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [filtroStatus, setFiltroStatus] =
    useState<FiltroStatus>('todos');

  const [pesquisa, setPesquisa] = useState('');

  const { atualizando, atualizar } = useAtualizacao();

  const {
    listas: listasDisponiveis,
    substituir: definirListasDisponiveis,
    limpar: limparListasDisponiveis,
  } = useListasUsuario<Lista>();

  const [favoritoSelecionado, setFavoritoSelecionado] =
    useState<(typeof favoritos)[number] | null>(null);

  const [modalStatus, setModalStatus] = useState(false);
  const [salvandoStatus, setSalvandoStatus] = useState(false);

  const [modalListas, setModalListas] = useState(false);

  const [conteudoSelecionado, setConteudoSelecionado] =
    useState<(typeof favoritos)[number] | null>(null);

  const [carregandoListas, setCarregandoListas] =
    useState(false);

  const [adicionandoLista, setAdicionandoLista] =
    useState(false);

  // ======================================
  // FUNÇÕES AUXILIARES
  // ======================================

  function normalizar(texto: string) {
    return texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function obterTituloStatus(status: StatusFavorito) {
    const titulos: Record<StatusFavorito, string> = {
      quero_ver: t.statusQueroVer,
      assistindo: t.statusAssistindo,
      concluido: t.statusConcluido,
      abandonado: t.statusAbandonado,
      quero_jogar: t.statusQueroJogar,
      jogando: t.statusJogando,
      zerado: t.statusZerado,
    };

    return titulos[status];
  }

  function pertenceAoFiltro(categoria: string, tipo: Filtro) {
    const valor = normalizar(categoria);

    if (tipo === 'todos') return true;

    if (tipo === 'filmes') {
      return valor.includes('filme') || valor.includes('movie');
    }

    if (tipo === 'series') {
      return valor.includes('serie') || valor.includes('tv');
    }

    if (tipo === 'animes') {
      return valor.includes('anime');
    }

    if (tipo === 'jogos') {
      return valor.includes('jogo') || valor.includes('game');
    }

    return true;
  }

  function ehJogo(categoria: string) {
    const valor = normalizar(categoria);

    return valor.includes('jogo') || valor.includes('game');
  }

  function obterStatus(item: (typeof favoritos)[number]) {
    return (
      item.status ||
      (ehJogo(item.categoria) ? 'quero_jogar' : 'quero_ver')
    ) as StatusFavorito;
  }

  // ======================================
  // FILTRAR FAVORITOS
  // ======================================

  const favoritosFiltrados = useMemo(() => {
    return favoritos.filter((item) => {
      const correspondeCategoria = pertenceAoFiltro(
        item.categoria,
        filtro
      );

      const correspondePesquisa = normalizar(
        item.titulo
      ).includes(normalizar(pesquisa));

      const correspondeStatus =
        filtroStatus === 'todos' ||
        obterStatus(item) === filtroStatus;

      return (
        correspondeCategoria &&
        correspondePesquisa &&
        correspondeStatus
      );
    });
  }, [favoritos, filtro, filtroStatus, pesquisa]);

  const quantidadeFilmes = favoritos.filter((item) =>
    pertenceAoFiltro(item.categoria, 'filmes')
  ).length;

  const quantidadeSeries = favoritos.filter((item) =>
    pertenceAoFiltro(item.categoria, 'series')
  ).length;

  const quantidadeAnimes = favoritos.filter((item) =>
    pertenceAoFiltro(item.categoria, 'animes')
  ).length;

  const quantidadeJogos = favoritos.filter((item) =>
    pertenceAoFiltro(item.categoria, 'jogos')
  ).length;

  // ======================================
  // ATUALIZAR COLEÇÃO
  // ======================================

  async function atualizarColecao() {
    const sucesso = await atualizar(async () => {
      await carregarFavoritos();
    });

    if (!sucesso) {
      Alert.alert(t.erro, t.erroAtualizar);
    }
  }

  // ======================================
  // ABRIR DETALHES
  // ======================================

  function abrirDetalhes(item: (typeof favoritos)[number]) {
    const prefixo = `${item.categoria.toLowerCase()}-`;

    const idOriginal = item.id.startsWith(prefixo)
      ? item.id.slice(prefixo.length)
      : item.id;

    const categoriaNormalizada = normalizar(item.categoria);

    let tipoConteudo = 'movie';

    if (
      categoriaNormalizada.includes('serie') ||
      categoriaNormalizada.includes('tv')
    ) {
      tipoConteudo = 'tv';
    } else if (
      categoriaNormalizada.includes('jogo') ||
      categoriaNormalizada.includes('game')
    ) {
      tipoConteudo = 'jogo';
    } else if (categoriaNormalizada.includes('anime')) {
      tipoConteudo = 'anime';
    }

    router.push({
      pathname: '/detalhes/[id]',
      params: {
        id: idOriginal,
        idFavorito: item.id,
        titulo: item.titulo,
        categoria: item.categoria,
        imagem: item.imagem || '',
        nota: item.nota || '',
        descricao: item.descricao || '',
        emoji: item.emoji || '🎬',
        cor: item.cor || '#30204F',
        genero: item.genero || '',
        plataforma: item.plataforma || '',
        desenvolvedora: item.desenvolvedora || '',
        publicadora: item.publicadora || '',
        dataLancamento: item.dataLancamento || '',
        urlJogo: item.urlJogo || '',
        urlPerfil: item.urlPerfil || '',
        tipoConteudo,
      },
    });
  }

  // ======================================
  // REMOVER FAVORITO
  // ======================================

  function confirmarRemocao(id: string, titulo: string) {
    const mensagem = t.confirmarRemocao.replace(
      '{titulo}',
      titulo
    );

    Alert.alert(t.removerFavorito, mensagem, [
      {
        text: t.cancelar,
        style: 'cancel',
      },
      {
        text: t.remover,
        style: 'destructive',
        onPress: async () => {
          try {
            await removerFavorito(id);
          } catch (erro) {
            Alert.alert(
              t.erro,
              erro instanceof Error
                ? erro.message
                : t.erroAtualizar
            );
          }
        },
      },
    ]);
  }

  // ======================================
  // ALTERAR STATUS
  // ======================================

  function abrirModalStatus(item: (typeof favoritos)[number]) {
    setFavoritoSelecionado(item);
    setModalStatus(true);
  }

  async function selecionarStatus(status: StatusFavorito) {
    if (!favoritoSelecionado || salvandoStatus) {
      return;
    }

    try {
      setSalvandoStatus(true);

      await alterarStatus(favoritoSelecionado.id, status);

      setModalStatus(false);
      setFavoritoSelecionado(null);

      Alert.alert(t.statusAtualizado, t.progressoSalvo);
    } catch (erro) {
      Alert.alert(
        t.erro,
        erro instanceof Error
          ? erro.message
          : t.erroStatus
      );
    } finally {
      setSalvandoStatus(false);
    }
  }

  // ======================================
  // ADICIONAR ÀS LISTAS
  // ======================================

  function obterTipoLista(categoria: string): TipoConteudoLista {
    const valor = normalizar(categoria);

    if (valor.includes('jogo') || valor.includes('game')) {
      return 'jogo';
    }

    if (valor.includes('anime')) {
      return 'anime';
    }

    if (
      valor.includes('serie') ||
      valor.includes('tv')
    ) {
      return 'serie';
    }

    return 'filme';
  }

  async function abrirModalListas(
    item: (typeof favoritos)[number]
  ) {
    try {
      setConteudoSelecionado(item);
      limparListasDisponiveis();
      setModalListas(true);
      setCarregandoListas(true);

      const token = await AsyncStorage.getItem(
        '@myEntertainment:token'
      );

      if (!token) {
        setModalListas(false);
        setConteudoSelecionado(null);

        Alert.alert(
          t.sessaoExpirada,
          t.fazerLoginListas
        );

        return;
      }

      const resposta = await listarMinhasListas(token);

      definirListasDisponiveis(resposta.listas || []);
    } catch (erro) {
      setModalListas(false);
      setConteudoSelecionado(null);

      Alert.alert(
        t.erro,
        erro instanceof Error
          ? erro.message
          : t.erroListas
      );
    } finally {
      setCarregandoListas(false);
    }
  }

  async function adicionarConteudoLista(lista: Lista) {
    if (!conteudoSelecionado || adicionandoLista) {
      return;
    }

    try {
      setAdicionandoLista(true);

      const token = await AsyncStorage.getItem(
        '@myEntertainment:token'
      );

      if (!token) {
        throw new Error(t.loginContinuar);
      }

      const categoriaNormalizada = normalizar(
        conteudoSelecionado.categoria
      );

      const prefixo = `${categoriaNormalizada}-`;

      const idOriginal = conteudoSelecionado.id
        .toLowerCase()
        .startsWith(prefixo)
        ? conteudoSelecionado.id.slice(prefixo.length)
        : conteudoSelecionado.id;

      await adicionarItemLista(
        {
          lista_id: Number(lista.id),
          conteudo_id: idOriginal,
          tipo_conteudo: obterTipoLista(
            conteudoSelecionado.categoria
          ),
          titulo: conteudoSelecionado.titulo,
          imagem: conteudoSelecionado.imagem || null,
          nota: conteudoSelecionado.nota || null,
          descricao: conteudoSelecionado.descricao || null,
          data_lancamento:
            conteudoSelecionado.dataLancamento || null,
          genero: conteudoSelecionado.genero || null,
        },
        token
      );

      const tituloConteudo = conteudoSelecionado.titulo;

      setModalListas(false);
      setConteudoSelecionado(null);

      const mensagem = t.conteudoAdicionado
        .replace('{titulo}', tituloConteudo)
        .replace('{lista}', lista.nome);

      Alert.alert(t.adicionadoSucesso, mensagem);
    } catch (erro) {
      Alert.alert(
        t.naoFoiPossivelAdicionar,
        erro instanceof Error
          ? erro.message
          : t.erroAdicionarConteudo
      );
    } finally {
      setAdicionandoLista(false);
    }
  }

  // ======================================
  // FILTROS DE CATEGORIA
  // ======================================

  function renderFiltro(
    tipo: Filtro,
    titulo: string,
    quantidade: number
  ) {
    const selecionado = filtro === tipo;

    return (
      <TouchableOpacity
        key={tipo}
        style={[
          styles.botaoFiltro,
          {
            backgroundColor: selecionado
              ? '#7C3AED'
              : cores.superficie,
            borderColor: selecionado
              ? '#7C3AED'
              : cores.borda,
          },
        ]}
        onPress={() => setFiltro(tipo)}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.textoFiltro,
            {
              color: selecionado
                ? '#FFFFFF'
                : cores.texto,
            },
          ]}
        >
          {titulo}
        </Text>

        <Text
          style={[
            styles.quantidadeFiltro,
            {
              color: selecionado
                ? '#FFFFFF'
                : cores.textoSecundario,
            },
          ]}
        >
          {quantidade}
        </Text>
      </TouchableOpacity>
    );
  }

  // ======================================
  // FILTROS DE STATUS
  // ======================================

  function renderFiltroStatus(
    status: FiltroStatus,
    titulo: string
  ) {
    const selecionado = filtroStatus === status;

    const cor =
      status === 'todos'
        ? '#7C3AED'
        : STATUS_INFO[status].cor;

    return (
      <TouchableOpacity
        key={status}
        onPress={() => setFiltroStatus(status)}
        activeOpacity={0.8}
        style={[
          styles.botaoStatusFiltro,
          {
            borderColor: selecionado
              ? cor
              : cores.borda,
            backgroundColor: selecionado
              ? `${cor}20`
              : cores.superficie,
          },
        ]}
      >
        <Text
          style={[
            styles.textoStatusFiltro,
            {
              color: selecionado
                ? cor
                : cores.textoSecundario,
            },
          ]}
        >
          {titulo}
        </Text>
      </TouchableOpacity>
    );
  }

  // ======================================
  // CARD DE FAVORITO
  // ======================================

  function renderFavorito(item: (typeof favoritos)[number]) {
    const statusAtual = obterStatus(item);
    const infoStatus = STATUS_INFO[statusAtual];

    return (
      <View
        key={`${item.categoria}-${item.id}`}
        style={[
          styles.cardFavorito,
          {
            backgroundColor: cores.superficie,
            borderColor: cores.borda,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.areaClicavel}
          activeOpacity={0.8}
          onPress={() => abrirDetalhes(item)}
        >
          <View style={styles.areaImagem}>
            {item.imagem ? (
              <Image
                source={{ uri: item.imagem }}
                style={styles.imagem}
                resizeMode="cover"
              />
            ) : (
              <View
                style={[
                  styles.imagemVazia,
                  { backgroundColor: cores.fundo },
                ]}
              >
                <FontAwesome
                  name="image"
                  size={30}
                  color={cores.textoSecundario}
                />
              </View>
            )}
          </View>

          <View style={styles.informacoes}>
            <Text
              style={[styles.categoria, { color: '#A78BFA' }]}
              numberOfLines={1}
            >
              {item.categoria}
            </Text>

            <Text
              style={[
                styles.tituloCard,
                { color: cores.texto },
              ]}
              numberOfLines={2}
            >
              {item.titulo}
            </Text>

            {!!item.nota && (
              <View style={styles.areaNota}>
                <FontAwesome
                  name="star"
                  size={12}
                  color="#FBBF24"
                />

                <Text
                  style={[
                    styles.textoNota,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {item.nota}
                </Text>
              </View>
            )}

            <View
              style={[
                styles.seloStatus,
                { backgroundColor: `${infoStatus.cor}20` },
              ]}
            >
              <FontAwesome
                name={infoStatus.icone as any}
                size={11}
                color={infoStatus.cor}
              />

              <Text
                style={[
                  styles.textoSeloStatus,
                  { color: infoStatus.cor },
                ]}
              >
                {obterTituloStatus(statusAtual)}
              </Text>
            </View>

            <View style={styles.verDetalhes}>
              <Text style={styles.textoVerDetalhes}>
                {t.verDetalhes}
              </Text>

              <FontAwesome
                name="chevron-right"
                size={12}
                color="#A78BFA"
              />
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.botaoAdicionarLista}
          onPress={() => abrirModalListas(item)}
          activeOpacity={0.8}
        >
          <FontAwesome
            name="plus-circle"
            size={15}
            color="#10B981"
          />

          <Text style={styles.textoAdicionarLista}>
            {t.adicionarLista}
          </Text>
        </TouchableOpacity>

        <View style={styles.acoesCard}>
          <TouchableOpacity
            style={styles.botaoAlterarStatus}
            onPress={() => abrirModalStatus(item)}
            activeOpacity={0.8}
          >
            <FontAwesome
              name="exchange"
              size={13}
              color="#A78BFA"
            />

            <Text style={styles.textoAlterarStatus}>
              {t.alterarStatus}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.botaoRemover}
            onPress={() =>
              confirmarRemocao(item.id, item.titulo)
            }
            activeOpacity={0.7}
          >
            <FontAwesome
              name="trash"
              size={14}
              color="#EF4444"
            />

            <Text style={styles.textoRemover}>
              {t.remover}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ======================================
  // STATUS DISPONÍVEIS
  // ======================================

  const statusDisponiveis: StatusFavorito[] =
    favoritoSelecionado
      ? ehJogo(favoritoSelecionado.categoria)
        ? STATUS_JOGO
        : STATUS_VIDEO
      : [];

  // ======================================
  // INTERFACE
  // ======================================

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
            onRefresh={atualizarColecao}
            tintColor="#7C3AED"
          />
        }
      >
        {/* CABEÇALHO */}

        <View style={styles.cabecalho}>
          <View>
            <Text style={styles.subtitulo}>
              {t.subtitulo}
            </Text>

            <Text
              style={[
                styles.titulo,
                { color: cores.texto },
              ]}
            >
              {t.titulo}
            </Text>

            <Text
              style={[
                styles.descricao,
                { color: cores.textoSecundario },
              ]}
            >
              {t.descricao}
            </Text>
          </View>

          <View style={styles.iconeCabecalho}>
            <FontAwesome
              name="bookmark"
              size={25}
              color="#FFFFFF"
            />
          </View>
        </View>

        {/* RESUMO */}

        <View style={styles.cartaoResumo}>
          <View>
            <Text style={styles.textoResumo}>
              {t.suaColecao}
            </Text>

            <Text style={styles.numeroResumo}>
              {favoritos.length}
            </Text>

            <Text style={styles.legendaResumo}>
              {t.conteudosSalvos}
            </Text>
          </View>

          <FontAwesome
            name="heart"
            size={48}
            color="rgba(255,255,255,0.25)"
          />
        </View>

        {/* ACESSO ÀS MINHAS LISTAS */}

        <Animated.View
          style={[
            styles.animacaoBotaoListas,
            {
              transform: [{ scale: animacaoListas }],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.botaoMinhasListas}
            activeOpacity={0.85}
            onPress={() => router.push('/listas')}
          >
            <View style={styles.iconeMinhasListas}>
              <FontAwesome
                name="list-alt"
                size={24}
                color="#FFFFFF"
              />
            </View>

            <View style={{ flex: 1 }}>
              <View style={styles.linhaTituloListas}>
                <Text style={styles.tituloMinhasListas}>
                  {t.minhasListas}
                </Text>

                <View style={styles.seloNovoListas}>
                  <Text style={styles.textoSeloNovoListas}>
                    {idioma === 'en'
                      ? 'NEW'
                      : idioma === 'es'
                        ? 'NUEVO'
                        : 'NOVO'}
                  </Text>
                </View>
              </View>

              <Text style={styles.descricaoMinhasListas}>
                {t.descricaoListas}
              </Text>

              <Text style={styles.chamadaMinhasListas}>
                {idioma === 'en'
                  ? 'ORGANIZE YOUR FAVORITES'
                  : idioma === 'es'
                    ? 'ORGANIZA TUS FAVORITOS'
                    : 'ORGANIZE SEUS FAVORITOS'}
              </Text>
            </View>

            <View style={styles.setaMinhasListas}>
              <FontAwesome
                name="arrow-right"
                size={16}
                color="#FFFFFF"
              />
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* CATEGORIAS */}

        <Text
          style={[
            styles.tituloSecao,
            { color: cores.texto },
          ]}
        >
          {t.categorias}
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtros}
        >
          {renderFiltro('todos', t.todos, favoritos.length)}
          {renderFiltro('filmes', t.filmes, quantidadeFilmes)}
          {renderFiltro('series', t.series, quantidadeSeries)}
          {renderFiltro('animes', t.animes, quantidadeAnimes)}
          {renderFiltro('jogos', t.jogos, quantidadeJogos)}
        </ScrollView>

        {/* PROGRESSO */}

        <Text
          style={[
            styles.tituloSecao,
            styles.tituloStatus,
            { color: cores.texto },
          ]}
        >
          {t.progresso}
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtros}
        >
          {renderFiltroStatus('todos', t.todos)}
          {renderFiltroStatus('quero_ver', t.queroAssistir)}
          {renderFiltroStatus('assistindo', t.assistindo)}
          {renderFiltroStatus('concluido', t.concluido)}
          {renderFiltroStatus('abandonado', t.abandonado)}
          {renderFiltroStatus('quero_jogar', t.queroJogar)}
          {renderFiltroStatus('jogando', t.jogando)}
          {renderFiltroStatus('zerado', t.zerado)}
        </ScrollView>

        {/* PESQUISA */}

        <View
          style={[
            styles.campoPesquisa,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
        >
          <FontAwesome
            name="search"
            size={17}
            color={cores.textoSecundario}
          />

          <TextInput
            style={[
              styles.inputPesquisa,
              { color: cores.texto },
            ]}
            placeholder={t.pesquisar}
            placeholderTextColor={cores.textoSecundario}
            value={pesquisa}
            onChangeText={setPesquisa}
          />

          {pesquisa.length > 0 && (
            <TouchableOpacity
              onPress={() => setPesquisa('')}
            >
              <FontAwesome
                name="times-circle"
                size={17}
                color={cores.textoSecundario}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* LISTA DE FAVORITOS */}

        <View style={styles.cabecalhoLista}>
          <Text
            style={[
              styles.tituloSecao,
              { color: cores.texto },
            ]}
          >
            {t.seusFavoritos}
          </Text>

          <Text
            style={[
              styles.contador,
              { color: cores.textoSecundario },
            ]}
          >
            {favoritosFiltrados.length} {t.encontrados}
          </Text>
        </View>

        {carregandoFavoritos && !atualizando ? (
          <View style={styles.estadoVazio}>
            <ActivityIndicator
              size="large"
              color="#7C3AED"
            />

            <Text
              style={[
                styles.textoEstado,
                { color: cores.textoSecundario },
              ]}
            >
              {t.carregandoColecao}
            </Text>
          </View>
        ) : favoritosFiltrados.length > 0 ? (
          <View style={styles.lista}>
            {favoritosFiltrados.map(renderFavorito)}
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
            <View style={styles.iconeVazio}>
              <FontAwesome
                name="bookmark-o"
                size={35}
                color="#A78BFA"
              />
            </View>

            <Text
              style={[
                styles.tituloVazio,
                { color: cores.texto },
              ]}
            >
              {pesquisa
                ? t.nenhumResultado
                : favoritos.length === 0
                  ? t.colecaoVazia
                  : t.nenhumConteudo}
            </Text>

            <Text
              style={[
                styles.textoEstado,
                { color: cores.textoSecundario },
              ]}
            >
              {pesquisa
                ? t.tenteOutroNome
                : favoritos.length === 0
                  ? t.exploreVazio
                  : t.tenteOutroFiltro}
            </Text>
          </View>
        )}

        {/* RODAPÉ */}

        <View style={styles.rodape}>
          <Text style={{ color: cores.textoSecundario }}>
            PIXELCRITIC © 2026
          </Text>
        </View>
      </ScrollView>

      {/* MODAL PARA ALTERAR STATUS */}

      <Modal
        visible={modalStatus}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!salvandoStatus) {
            setModalStatus(false);
            setFavoritoSelecionado(null);
          }
        }}
      >
        <Pressable
          style={styles.fundoModal}
          onPress={() => {
            if (!salvandoStatus) {
              setModalStatus(false);
              setFavoritoSelecionado(null);
            }
          }}
        >
          <Pressable
            style={[
              styles.conteudoModal,
              { backgroundColor: cores.superficie },
            ]}
            onPress={() => {}}
          >
            <View style={styles.cabecalhoModal}>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.tituloModal,
                    { color: cores.texto },
                  ]}
                >
                  {t.atualizarProgresso}
                </Text>

                <Text
                  style={[
                    styles.subtituloModal,
                    { color: cores.textoSecundario },
                  ]}
                  numberOfLines={2}
                >
                  {favoritoSelecionado?.titulo}
                </Text>
              </View>

              <TouchableOpacity
                disabled={salvandoStatus}
                onPress={() => {
                  setModalStatus(false);
                  setFavoritoSelecionado(null);
                }}
              >
                <FontAwesome
                  name="times"
                  size={20}
                  color={cores.textoSecundario}
                />
              </TouchableOpacity>
            </View>

            <Text
              style={[
                styles.instrucaoModal,
                { color: cores.textoSecundario },
              ]}
            >
              {t.instrucaoStatus}
            </Text>

            {statusDisponiveis.map((status) => {
              const info = STATUS_INFO[status];

              const selecionado =
                favoritoSelecionado &&
                obterStatus(favoritoSelecionado) === status;

              return (
                <TouchableOpacity
                  key={status}
                  disabled={salvandoStatus}
                  style={[
                    styles.opcaoStatus,
                    {
                      borderColor: selecionado
                        ? info.cor
                        : cores.borda,
                      backgroundColor: selecionado
                        ? `${info.cor}18`
                        : cores.fundo,
                    },
                  ]}
                  onPress={() => selecionarStatus(status)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.iconeOpcaoStatus,
                      { backgroundColor: `${info.cor}20` },
                    ]}
                  >
                    <FontAwesome
                      name={info.icone as any}
                      size={16}
                      color={info.cor}
                    />
                  </View>

                  <Text
                    style={[
                      styles.textoOpcaoStatus,
                      { color: cores.texto },
                    ]}
                  >
                    {obterTituloStatus(status)}
                  </Text>

                  {selecionado && (
                    <FontAwesome
                      name="check-circle"
                      size={18}
                      color={info.cor}
                    />
                  )}
                </TouchableOpacity>
              );
            })}

            {salvandoStatus && (
              <View style={styles.carregandoStatus}>
                <ActivityIndicator color="#7C3AED" />

                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.salvando}
                </Text>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* MODAL PARA ADICIONAR À LISTA */}

      <Modal
        visible={modalListas}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!adicionandoLista) {
            setModalListas(false);
            setConteudoSelecionado(null);
          }
        }}
      >
        <Pressable
          style={styles.fundoModal}
          onPress={() => {
            if (!adicionandoLista) {
              setModalListas(false);
              setConteudoSelecionado(null);
            }
          }}
        >
          <Pressable
            style={[
              styles.conteudoModal,
              { backgroundColor: cores.superficie },
            ]}
            onPress={() => {}}
          >
            <View style={styles.cabecalhoModal}>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.tituloModal,
                    { color: cores.texto },
                  ]}
                >
                  {t.adicionarListaTitulo}
                </Text>

                <Text
                  style={[
                    styles.subtituloModal,
                    { color: cores.textoSecundario },
                  ]}
                  numberOfLines={2}
                >
                  {conteudoSelecionado?.titulo}
                </Text>
              </View>

              <TouchableOpacity
                disabled={adicionandoLista}
                onPress={() => {
                  setModalListas(false);
                  setConteudoSelecionado(null);
                }}
              >
                <FontAwesome
                  name="times"
                  size={20}
                  color={cores.textoSecundario}
                />
              </TouchableOpacity>
            </View>

            <Text
              style={[
                styles.instrucaoModal,
                { color: cores.textoSecundario },
              ]}
            >
              {t.escolherLista}
            </Text>

            {carregandoListas ? (
              <View style={styles.carregandoStatus}>
                <ActivityIndicator color="#10B981" />

                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.carregandoListas}
                </Text>
              </View>
            ) : listasDisponiveis.length > 0 ? (
              <ScrollView
                style={{ maxHeight: 330 }}
                showsVerticalScrollIndicator={false}
              >
                {listasDisponiveis.map((lista) => (
                  <TouchableOpacity
                    key={lista.id}
                    disabled={adicionandoLista}
                    style={[
                      styles.opcaoLista,
                      {
                        borderColor: cores.borda,
                        backgroundColor: cores.fundo,
                      },
                    ]}
                    onPress={() => adicionarConteudoLista(lista)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.iconeOpcaoLista}>
                      <FontAwesome
                        name="list-alt"
                        size={17}
                        color="#10B981"
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.textoOpcaoLista,
                          { color: cores.texto },
                        ]}
                        numberOfLines={1}
                      >
                        {lista.nome}
                      </Text>

                      <Text
                        style={[
                          styles.subtextoOpcaoLista,
                          { color: cores.textoSecundario },
                        ]}
                      >
                        {Number(lista.total_itens || 0)} {t.conteudos}
                        {' • '}
                        {lista.privacidade === 'publica'
                          ? t.publica
                          : t.privada}
                      </Text>
                    </View>

                    <FontAwesome
                      name="plus-circle"
                      size={20}
                      color="#10B981"
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              <View style={styles.estadoSemListas}>
                <FontAwesome
                  name="folder-open-o"
                  size={35}
                  color="#10B981"
                />

                <Text
                  style={[
                    styles.tituloVazio,
                    {
                      color: cores.texto,
                      marginTop: 13,
                    },
                  ]}
                >
                  {t.semListas}
                </Text>

                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.criarListaDescricao}
                </Text>

                <TouchableOpacity
                  style={styles.botaoCriarLista}
                  onPress={() => {
                    setModalListas(false);
                    setConteudoSelecionado(null);
                    router.push('/listas');
                  }}
                >
                  <FontAwesome
                    name="plus"
                    size={13}
                    color="#FFFFFF"
                  />

                  <Text style={styles.textoBotaoCriarLista}>
                    {t.criarPrimeiraLista}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {adicionandoLista && (
              <View style={styles.carregandoStatus}>
                <ActivityIndicator color="#10B981" />

                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.adicionandoConteudo}
                </Text>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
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
    paddingTop: 25,
    paddingBottom: 35,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },

  subtitulo: {
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 7,
    color: '#A78BFA',
  },

  titulo: {
    fontSize: 29,
    fontWeight: '900',
  },

  descricao: {
    fontSize: 13,
    marginTop: 7,
  },

  iconeCabecalho: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
  },

  cartaoResumo: {
    borderRadius: 20,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    backgroundColor: '#7C3AED',
  },

  textoResumo: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  numeroResumo: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
    marginTop: 5,
  },

  legendaResumo: {
    color: '#E9D5FF',
    fontSize: 12,
    marginTop: 2,
  },

  // ======================================
  // ACESSO ÀS MINHAS LISTAS
  // ======================================

  animacaoBotaoListas: {
    marginBottom: 30,
    borderRadius: 19,
    shadowColor: '#A855F7',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.45,
    shadowRadius: 13,
    elevation: 10,
  },

  botaoMinhasListas: {
    minHeight: 105,
    borderWidth: 1.5,
    borderColor: '#C084FC',
    borderRadius: 19,
    paddingHorizontal: 15,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#291449',
  },

  iconeMinhasListas: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: '#7C3AED',
    borderWidth: 1,
    borderColor: '#C4B5FD',
    alignItems: 'center',
    justifyContent: 'center',
  },

  linhaTituloListas: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },

  tituloMinhasListas: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  seloNovoListas: {
    backgroundColor: '#A3E635',
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },

  textoSeloNovoListas: {
    color: '#17200A',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  descricaoMinhasListas: {
    color: '#E9D5FF',
    fontSize: 10,
    marginTop: 5,
    lineHeight: 15,
  },

  chamadaMinhasListas: {
    color: '#C4B5FD',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 7,
  },

  setaMinhasListas: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: '#9333EA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  tituloSecao: {
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  tituloStatus: {
    marginTop: 22,
  },

  filtros: {
    gap: 9,
    paddingBottom: 5,
  },

  botaoFiltro: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 11,
    gap: 8,
  },

  textoFiltro: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  quantidadeFiltro: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  botaoStatusFiltro: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },

  textoStatusFiltro: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  campoPesquisa: {
    height: 52,
    borderWidth: 1,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 12,
    marginTop: 22,
    marginBottom: 27,
  },

  inputPesquisa: {
    flex: 1,
    fontSize: 14,
  },

  cabecalhoLista: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  contador: {
    fontSize: 12,
    marginBottom: 15,
  },

  lista: {
    gap: 13,
  },

  cardFavorito: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
  },

  areaClicavel: {
    flexDirection: 'row',
    minHeight: 125,
  },

  areaImagem: {
    width: 105,
    height: 125,
    borderRadius: 11,
    overflow: 'hidden',
  },

  imagem: {
    width: '100%',
    height: '100%',
  },

  imagemVazia: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  informacoes: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },

  categoria: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 6,
  },

  tituloCard: {
    fontSize: 15,
    fontWeight: 'bold',
    lineHeight: 21,
  },

  areaNota: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 7,
  },

  textoNota: {
    fontSize: 12,
  },

  seloStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 9,
  },

  textoSeloStatus: {
    fontSize: 10,
    fontWeight: 'bold',
  },

  verDetalhes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
  },

  textoVerDetalhes: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: 'bold',
  },

  acoesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#80808040',
  },

  botaoAlterarStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 5,
  },

  textoAlterarStatus: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: 'bold',
  },

  botaoAdicionarLista: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: 'rgba(16,185,129,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
    borderRadius: 10,
    paddingVertical: 11,
    marginTop: 12,
  },

  textoAdicionarLista: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: 'bold',
  },

  botaoRemover: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
  },

  textoRemover: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: 'bold',
  },

  estadoVazio: {
    minHeight: 210,
    borderRadius: 18,
    borderWidth: 1,
    padding: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconeVazio: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: 'rgba(124,58,237,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 17,
  },

  tituloVazio: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 9,
  },

  textoEstado: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 10,
  },

  rodape: {
    alignItems: 'center',
    marginTop: 35,
  },

  fundoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },

  conteudoModal: {
    width: '100%',
    maxWidth: 430,
    borderRadius: 22,
    padding: 22,
    maxHeight: '85%',
  },

  cabecalhoModal: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 15,
  },

  tituloModal: {
    fontSize: 20,
    fontWeight: '900',
  },

  subtituloModal: {
    fontSize: 13,
    marginTop: 5,
  },

  instrucaoModal: {
    fontSize: 13,
    marginBottom: 15,
  },

  opcaoStatus: {
    minHeight: 55,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  iconeOpcaoStatus: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoOpcaoStatus: {
    flex: 1,
    fontSize: 14,
    fontWeight: 'bold',
  },

  carregandoStatus: {
    alignItems: 'center',
    marginTop: 15,
  },

  opcaoLista: {
    minHeight: 65,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  iconeOpcaoLista: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(16,185,129,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoOpcaoLista: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  subtextoOpcaoLista: {
    fontSize: 11,
    marginTop: 4,
  },

  estadoSemListas: {
    alignItems: 'center',
    paddingVertical: 20,
  },

  botaoCriarLista: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#10B981',
    borderRadius: 11,
    paddingHorizontal: 17,
    paddingVertical: 12,
    marginTop: 18,
  },

  textoBotaoCriarLista: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
