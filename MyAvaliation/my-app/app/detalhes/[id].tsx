
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Image,
  Linking,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import YoutubePlayer from 'react-native-youtube-iframe';

import { useTema } from '../../src/contexts/temaContext';
import { useIdioma } from '../../src/contexts/idiomaContext';
import { useFavoritos } from '../../src/contexts/favoritosContext';
import useResenhas from '../../src/hooks/useResenhas';
import { API_URL } from '../../src/services/api/config';

import type { StatusFavorito } from '../../src/services/api/favoritosService';

import {
  filmesSeriesService,
  CastMember,
} from '../../src/services/api/filmesSeriesService';

import {
  listarResenhas,
  cadastrarResenha,
  editarResenha,
  excluirResenha,
  Resenha,
} from '../../src/services/api/resenhasService';

// ==========================================
// TRADUÇÕES
// ==========================================

const TEXTOS = {
  pt: {
    conteudo: 'Conteúdo',
    entretenimento: 'Entretenimento',
    descricaoPadrao: 'As informações deste conteúdo serão atualizadas em breve.',
    atencao: 'Atenção',
    erro: 'Erro',
    sobreJogo: 'Sobre o jogo',
    sobreConteudo: 'Sobre o conteúdo',
    traduzindo: 'Traduzindo...',
    trailer: 'Trailer',
    carregandoTrailer: 'Carregando trailer...',
    semTrailer: 'Nenhum trailer disponível para este conteúdo.',
    elenco: 'Elenco principal',
    atoresParticiparam: 'Atores que participaram desta produção',
    carregandoAtores: 'Carregando atores...',
    erroElenco: 'Não foi possível carregar o elenco.',
    nenhumAtor: 'Nenhum ator encontrado para este conteúdo.',
    verPerfil: 'VER PERFIL',
    informacoesJogo: 'Informações do jogo',
    genero: 'Gênero',
    plataforma: 'Plataforma',
    desenvolvedora: 'Desenvolvedora',
    publicadora: 'Publicadora',
    lancamento: 'Lançamento',
    informacoes: 'Informações',
    categoria: 'Categoria',
    avaliacao: 'Avaliação',
    verJogo: 'Ver jogo no FreeToGame',
    credito: 'Informações e imagens fornecidas por FreeToGame.com',
    meuProgresso: 'Meu progresso',
    acompanharJornada: 'Acompanhe sua jornada',
    etapaJogo: 'Em que etapa está este jogo?',
    situacaoConteudo: 'Qual é sua situação com este conteúdo?',
    adicionarFavoritos: 'Adicione aos favoritos para selecionar um status.',
    queroJogar: 'Quero jogar',
    jogando: 'Jogando',
    zerado: 'Zerado',
    queroAssistir: 'Quero assistir',
    assistindo: 'Assistindo',
    concluido: 'Concluído',
    abandonado: 'Abandonado',
    salvandoProgresso: 'Salvando seu progresso...',
    adicionadoColecao: 'Adicionado à coleção',
    adicionarColecao: 'Adicionar à coleção',
    suaAvaliacao: 'Sua avaliação',
    oQueAchou: 'O que você achou?',
    escolhaNota: 'Escolha uma nota para este conteúdo.',
    nenhumaNota: 'Nenhuma nota selecionada',
    estrelas: 'estrelas',
    escreverOpiniao: 'Escreva sua opinião sobre este conteúdo...',
    publicar: 'Publicar resenha',
    resenhaPublicada: 'Resenha publicada!',
    avaliacaoAdicionada: 'Sua avaliação foi adicionada com sucesso.',
    resenhasUsuarios: 'Resenhas dos usuários',
    resenha: 'resenha',
    resenhas: 'resenhas',
    mediaAvaliacoes: 'Média das avaliações',
    carregandoResenhas: 'Carregando resenhas...',
    minhaResenha: 'Minha resenha',
    alterarNota: 'Alterar sua nota',
    editarOpiniao: 'Edite sua opinião...',
    editar: 'Editar',
    excluirResenha: 'Excluir resenha',
    confirmarExclusao: 'Tem certeza de que deseja excluir esta resenha? Essa ação não poderá ser desfeita.',
    resenhaExcluida: 'Resenha excluída',
    resenhaRemovida: 'Sua resenha foi removida com sucesso.',
    resenhaAtualizada: 'Resenha atualizada!',
    resenhaEditada: 'Sua avaliação foi editada com sucesso.',
    aindaSemResenhas: 'Ainda não existem resenhas.',
    primeiroCompartilhar: 'Seja o primeiro a compartilhar sua opinião!',
    conteudoIndisponivel: 'Conteúdo indisponível',
    erroIdentificar: 'Não foi possível identificar este conteúdo para publicar uma resenha.',
    avaliacaoNecessaria: 'Avaliação necessária',
    selecionarNota: 'Selecione uma nota de 1 a 5 estrelas.',
    comentarioNecessario: 'Comentário necessário',
    escreverComentario: 'Escreva sua opinião antes de publicar.',
    loginNecessario: 'Faça login',
    entrarConta: 'Você precisa entrar na sua conta para publicar uma resenha.',
    fazerLogin: 'Fazer login',
    naoPublicar: 'Não foi possível publicar',
    naoEditar: 'Não foi possível editar sua resenha.',
    naoExcluir: 'Não foi possível excluir sua resenha.',
    naoAtualizarFavoritos: 'Não foi possível atualizar seus favoritos.',
    adicionarColecaoAviso: 'Adicione à coleção',
    primeiroAdicionar: 'Primeiro adicione este conteúdo aos seus favoritos para acompanhar seu progresso.',
    statusAtualizado: 'Status atualizado!',
    progressoSalvo: 'Seu progresso foi salvo na coleção.',
    naoAtualizarStatus: 'Não foi possível atualizar o status.',
    linkIndisponivel: 'Link indisponível',
    semEnderecoJogo: 'Não encontramos o endereço deste jogo.',
    naoAbrirLink: 'Não foi possível abrir o link do jogo.',
    nota: 'Nota',
    cancelar: 'Cancelar',
    excluir: 'Excluir',
    salvar: 'Salvar',
    compartilhar: 'Compartilhar',
  },

  en: {
    conteudo: 'Content',
    entretenimento: 'Entertainment',
    descricaoPadrao: 'Information about this content will be updated soon.',
    atencao: 'Attention',
    erro: 'Error',
    sobreJogo: 'About the game',
    sobreConteudo: 'About this content',
    traduzindo: 'Translating...',
    trailer: 'Trailer',
    carregandoTrailer: 'Loading trailer...',
    semTrailer: 'No trailer available for this content.',
    elenco: 'Main cast',
    atoresParticiparam: 'Actors who participated in this production',
    carregandoAtores: 'Loading actors...',
    erroElenco: 'Could not load the cast.',
    nenhumAtor: 'No actors found for this content.',
    verPerfil: 'VIEW PROFILE',
    informacoesJogo: 'Game information',
    genero: 'Genre',
    plataforma: 'Platform',
    desenvolvedora: 'Developer',
    publicadora: 'Publisher',
    lancamento: 'Release date',
    informacoes: 'Information',
    categoria: 'Category',
    avaliacao: 'Rating',
    verJogo: 'View game on FreeToGame',
    credito: 'Information and images provided by FreeToGame.com',
    meuProgresso: 'My progress',
    acompanharJornada: 'Track your journey',
    etapaJogo: 'What stage are you at in this game?',
    situacaoConteudo: 'What is your status with this content?',
    adicionarFavoritos: 'Add to favorites to select a status.',
    queroJogar: 'Want to play',
    jogando: 'Playing',
    zerado: 'Completed',
    queroAssistir: 'Want to watch',
    assistindo: 'Watching',
    concluido: 'Completed',
    abandonado: 'Dropped',
    salvandoProgresso: 'Saving your progress...',
    adicionadoColecao: 'Added to collection',
    adicionarColecao: 'Add to collection',
    suaAvaliacao: 'Your rating',
    oQueAchou: 'What did you think?',
    escolhaNota: 'Choose a rating for this content.',
    nenhumaNota: 'No rating selected',
    estrelas: 'stars',
    escreverOpiniao: 'Write your opinion about this content...',
    publicar: 'Publish review',
    resenhaPublicada: 'Review published!',
    avaliacaoAdicionada: 'Your rating was added successfully.',
    resenhasUsuarios: 'User reviews',
    resenha: 'review',
    resenhas: 'reviews',
    mediaAvaliacoes: 'Average rating',
    carregandoResenhas: 'Loading reviews...',
    minhaResenha: 'My review',
    alterarNota: 'Change your rating',
    editarOpiniao: 'Edit your opinion...',
    editar: 'Edit',
    excluirResenha: 'Delete review',
    confirmarExclusao: 'Are you sure you want to delete this review? This action cannot be undone.',
    resenhaExcluida: 'Review deleted',
    resenhaRemovida: 'Your review was successfully removed.',
    resenhaAtualizada: 'Review updated!',
    resenhaEditada: 'Your review was successfully edited.',
    aindaSemResenhas: 'There are no reviews yet.',
    primeiroCompartilhar: 'Be the first to share your opinion!',
    conteudoIndisponivel: 'Content unavailable',
    erroIdentificar: 'Could not identify this content to publish a review.',
    avaliacaoNecessaria: 'Rating required',
    selecionarNota: 'Select a rating from 1 to 5 stars.',
    comentarioNecessario: 'Comment required',
    escreverComentario: 'Write your opinion before publishing.',
    loginNecessario: 'Log in',
    entrarConta: 'You need to log in to publish a review.',
    fazerLogin: 'Log in',
    naoPublicar: 'Could not publish',
    naoEditar: 'Could not edit your review.',
    naoExcluir: 'Could not delete your review.',
    naoAtualizarFavoritos: 'Could not update your favorites.',
    adicionarColecaoAviso: 'Add to collection',
    primeiroAdicionar: 'First add this content to your favorites to track your progress.',
    statusAtualizado: 'Status updated!',
    progressoSalvo: 'Your progress was saved to your collection.',
    naoAtualizarStatus: 'Could not update the status.',
    linkIndisponivel: 'Link unavailable',
    semEnderecoJogo: 'We could not find this game link.',
    naoAbrirLink: 'Could not open the game link.',
    nota: 'Rating',
    cancelar: 'Cancel',
    excluir: 'Delete',
    salvar: 'Save',
    compartilhar: 'Share',
  },

  es: {
    conteudo: 'Contenido',
    entretenimento: 'Entretenimiento',
    descricaoPadrao: 'La información de este contenido se actualizará pronto.',
    atencao: 'Atención',
    erro: 'Error',
    sobreJogo: 'Sobre el juego',
    sobreConteudo: 'Sobre el contenido',
    traduzindo: 'Traduciendo...',
    trailer: 'Tráiler',
    carregandoTrailer: 'Cargando tráiler...',
    semTrailer: 'No hay tráiler disponible para este contenido.',
    elenco: 'Reparto principal',
    atoresParticiparam: 'Actores que participaron en esta producción',
    carregandoAtores: 'Cargando actores...',
    erroElenco: 'No se pudo cargar el reparto.',
    nenhumAtor: 'No se encontraron actores para este contenido.',
    verPerfil: 'VER PERFIL',
    informacoesJogo: 'Información del juego',
    genero: 'Género',
    plataforma: 'Plataforma',
    desenvolvedora: 'Desarrolladora',
    publicadora: 'Distribuidora',
    lancamento: 'Lanzamiento',
    informacoes: 'Información',
    categoria: 'Categoría',
    avaliacao: 'Calificación',
    verJogo: 'Ver juego en FreeToGame',
    credito: 'Información e imágenes proporcionadas por FreeToGame.com',
    meuProgresso: 'Mi progreso',
    acompanharJornada: 'Sigue tu recorrido',
    etapaJogo: '¿En qué etapa estás de este juego?',
    situacaoConteudo: '¿Cuál es tu situación con este contenido?',
    adicionarFavoritos: 'Añádelo a favoritos para seleccionar un estado.',
    queroJogar: 'Quiero jugar',
    jogando: 'Jugando',
    zerado: 'Completado',
    queroAssistir: 'Quiero ver',
    assistindo: 'Viendo',
    concluido: 'Completado',
    abandonado: 'Abandonado',
    salvandoProgresso: 'Guardando tu progreso...',
    adicionadoColecao: 'Añadido a la colección',
    adicionarColecao: 'Añadir a la colección',
    suaAvaliacao: 'Tu valoración',
    oQueAchou: '¿Qué te pareció?',
    escolhaNota: 'Elige una calificación para este contenido.',
    nenhumaNota: 'Ninguna calificación seleccionada',
    estrelas: 'estrellas',
    escreverOpiniao: 'Escribe tu opinión sobre este contenido...',
    publicar: 'Publicar reseña',
    resenhaPublicada: '¡Reseña publicada!',
    avaliacaoAdicionada: 'Tu valoración se añadió correctamente.',
    resenhasUsuarios: 'Reseñas de usuarios',
    resenha: 'reseña',
    resenhas: 'reseñas',
    mediaAvaliacoes: 'Promedio de valoraciones',
    carregandoResenhas: 'Cargando reseñas...',
    minhaResenha: 'Mi reseña',
    alterarNota: 'Cambiar tu calificación',
    editarOpiniao: 'Edita tu opinión...',
    editar: 'Editar',
    excluirResenha: 'Eliminar reseña',
    confirmarExclusao: '¿Seguro que deseas eliminar esta reseña? Esta acción no se puede deshacer.',
    resenhaExcluida: 'Reseña eliminada',
    resenhaRemovida: 'Tu reseña se eliminó correctamente.',
    resenhaAtualizada: '¡Reseña actualizada!',
    resenhaEditada: 'Tu reseña se editó correctamente.',
    aindaSemResenhas: 'Todavía no hay reseñas.',
    primeiroCompartilhar: '¡Sé el primero en compartir tu opinión!',
    conteudoIndisponivel: 'Contenido no disponible',
    erroIdentificar: 'No se pudo identificar este contenido para publicar una reseña.',
    avaliacaoNecessaria: 'Calificación necesaria',
    selecionarNota: 'Selecciona una calificación de 1 a 5 estrellas.',
    comentarioNecessario: 'Comentario necesario',
    escreverComentario: 'Escribe tu opinión antes de publicar.',
    loginNecessario: 'Inicia sesión',
    entrarConta: 'Debes iniciar sesión para publicar una reseña.',
    fazerLogin: 'Iniciar sesión',
    naoPublicar: 'No se pudo publicar',
    naoEditar: 'No se pudo editar tu reseña.',
    naoExcluir: 'No se pudo eliminar tu reseña.',
    naoAtualizarFavoritos: 'No se pudieron actualizar tus favoritos.',
    adicionarColecaoAviso: 'Añadir a la colección',
    primeiroAdicionar: 'Primero añade este contenido a tus favoritos para seguir tu progreso.',
    statusAtualizado: '¡Estado actualizado!',
    progressoSalvo: 'Tu progreso se guardó en la colección.',
    naoAtualizarStatus: 'No se pudo actualizar el estado.',
    linkIndisponivel: 'Enlace no disponible',
    semEnderecoJogo: 'No encontramos el enlace de este juego.',
    naoAbrirLink: 'No se pudo abrir el enlace del juego.',
    nota: 'Calificación',
    cancelar: 'Cancelar',
    excluir: 'Eliminar',
    salvar: 'Guardar',
    compartilhar: 'Compartir',
  },
};

// ==========================================
// TELA DE DETALHES
// ==========================================

export default function Detalhes() {
  const { cores, tema } = useTema();
  const { idioma } = useIdioma();
  const t = TEXTOS[idioma];

  const params = useLocalSearchParams();

  const {
    alternarFavorito,
    verificarFavorito,
    favoritos,
    alterarStatus,
  } = useFavoritos();

  const [erroImagem, setErroImagem] = useState(false);

  // DADOS PRINCIPAIS

  const titulo =
    typeof params.titulo === 'string' ? params.titulo : t.conteudo;

  const categoria =
    typeof params.categoria === 'string'
      ? params.categoria
      : t.entretenimento;

  const nota =
    typeof params.nota === 'string' ? params.nota : '';

  const emoji =
    typeof params.emoji === 'string' ? params.emoji : '🎬';

  const cor =
    typeof params.cor === 'string' ? params.cor : '#30204F';

  const descricaoOriginal =
    typeof params.descricao === 'string'
      ? params.descricao
      : t.descricaoPadrao;

  const imagem =
    typeof params.imagem === 'string' ? params.imagem : '';

  // DADOS DOS JOGOS

  const genero =
    typeof params.genero === 'string' ? params.genero : '';

  const plataforma =
    typeof params.plataforma === 'string' ? params.plataforma : '';

  const desenvolvedora =
    typeof params.desenvolvedora === 'string'
      ? params.desenvolvedora
      : '';

  const publicadora =
    typeof params.publicadora === 'string'
      ? params.publicadora
      : '';

  const dataLancamento =
    typeof params.dataLancamento === 'string'
      ? params.dataLancamento
      : '';

  const urlJogo =
    typeof params.urlJogo === 'string' ? params.urlJogo : '';

  const urlPerfil =
    typeof params.urlPerfil === 'string' ? params.urlPerfil : '';

  const ehJogo = ['jogo', 'jogos', 'game', 'games'].includes(
    categoria.trim().toLowerCase()
  );

  // IDENTIFICADOR DO CONTEÚDO

  const idConteudo =
    typeof params.id === 'string' ? params.id : '';

  const tipoConteudoParam =
    typeof params.tipoConteudo === 'string'
      ? params.tipoConteudo
      : typeof params.mediaType === 'string'
        ? params.mediaType
        : '';

  const tipoResenha: Resenha['tipo_conteudo'] = ehJogo
    ? 'jogo'
    : tipoConteudoParam.toLowerCase() === 'anime'
      ? 'anime'
      : tipoConteudoParam.toLowerCase() === 'tv'
        ? 'serie'
        : tipoConteudoParam.toLowerCase() === 'serie'
          ? 'serie'
          : 'filme';

  // IDENTIFICADOR DO FAVORITO

  const idFavorito =
    typeof params.idFavorito === 'string' && params.idFavorito
      ? params.idFavorito
      : `${categoria.toLowerCase()}-${
          idConteudo || titulo.toLowerCase().trim()
        }`;

  const favorito = verificarFavorito(idFavorito);

  const favoritoSalvo = favoritos.find(
    (item) => String(item.id) === String(idFavorito)
  );

  // STATUS DA COLEÇÃO

  const statusInicial: StatusFavorito = ehJogo
    ? 'quero_jogar'
    : 'quero_ver';

  const statusAtual: StatusFavorito =
    favoritoSalvo?.status || statusInicial;

  const [atualizandoStatus, setAtualizandoStatus] = useState(false);

  // ESTADOS DA DESCRIÇÃO

  const [descricao, setDescricao] = useState(descricaoOriginal);
  const [traduzindo, setTraduzindo] = useState(false);

  // ESTADOS DO ELENCO

  const [elenco, setElenco] = useState<CastMember[]>([]);
  const [carregandoElenco, setCarregandoElenco] = useState(false);
  const [erroElenco, setErroElenco] = useState(false);

  // ESTADOS DOS TRAILERS

  const [trailers, setTrailers] = useState<
    Awaited<ReturnType<typeof filmesSeriesService.getTrailers>>
  >([]);
  const [carregandoTrailer, setCarregandoTrailer] = useState(false);
  const [trailerTocando, setTrailerTocando] = useState(false);

  // ESTADOS DAS RESENHAS

  const {
    resenhas,
    quantidade: totalResenhas,
    media: mediaResenhas,
    substituir,
    atualizar,
    remover,
  } = useResenhas<Resenha>([]);

  const [notaUsuario, setNotaUsuario] = useState(0);
  const [comentarioUsuario, setComentarioUsuario] = useState('');

  const [carregandoResenhas, setCarregandoResenhas] = useState(true);
  const [publicandoResenha, setPublicandoResenha] = useState(false);

  // USUÁRIO LOGADO

  const [usuarioLogadoId, setUsuarioLogadoId] = useState<number | null>(null);

  // EDIÇÃO DE RESENHA

  const [resenhaEditandoId, setResenhaEditandoId] = useState<number | null>(null);
  const [notaEdicao, setNotaEdicao] = useState(0);
  const [comentarioEdicao, setComentarioEdicao] = useState('');
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  // CARREGAR USUÁRIO LOGADO

  useEffect(() => {
    async function carregarUsuarioLogado() {
      try {
        const usuarioSalvo = await AsyncStorage.getItem(
          '@myEntertainment:usuario'
        );

        if (usuarioSalvo) {
          const usuario = JSON.parse(usuarioSalvo);
          setUsuarioLogadoId(Number(usuario.id));
        } else {
          setUsuarioLogadoId(null);
        }
      } catch (erro) {
        console.error('Erro ao carregar usuário:', erro);
      }
    }

    carregarUsuarioLogado();
  }, []);

  // CARREGAR RESENHAS

  async function carregarResenhas() {
    if (!idConteudo) {
      setCarregandoResenhas(false);
      return;
    }

    try {
      setCarregandoResenhas(true);

      const resposta = await listarResenhas(
        idConteudo,
        tipoResenha
      );

      substituir(resposta.resenhas || []);
    } catch (erro) {
      console.error('Erro ao carregar resenhas:', erro);

      Alert.alert(
        t.atencao,
        idioma === 'en'
          ? 'Could not load reviews.'
          : idioma === 'es'
            ? 'No se pudieron cargar las reseñas.'
            : 'Não foi possível carregar as resenhas.'
      );
    } finally {
      setCarregandoResenhas(false);
    }
  }

  useEffect(() => {
    carregarResenhas();
  }, [idConteudo, tipoResenha]);

  // CARREGAR ELENCO

  useEffect(() => {
    let ativo = true;

    async function carregarElenco() {
      if (ehJogo || !idConteudo) {
        setElenco([]);
        setCarregandoElenco(false);
        return;
      }

      try {
        setCarregandoElenco(true);
        setErroElenco(false);

        const tipoNormalizado = tipoConteudoParam.toLowerCase();

        const tipoElenco: 'movie' | 'tv' =
          tipoNormalizado === 'tv' ||
          tipoNormalizado === 'anime' ||
          tipoNormalizado === 'serie'
            ? 'tv'
            : 'movie';

        const resposta = await filmesSeriesService.getElenco(
          idConteudo,
          tipoElenco,
          idioma
        );

        if (ativo) {
          setElenco(resposta.slice(0, 10));
        }
      } catch (erro) {
        console.error('Erro ao carregar elenco:', erro);

        if (ativo) {
          setErroElenco(true);
          setElenco([]);
        }
      } finally {
        if (ativo) {
          setCarregandoElenco(false);
        }
      }
    }

    carregarElenco();

    return () => {
      ativo = false;
    };
  }, [idConteudo, ehJogo, tipoConteudoParam, idioma]);

  // CARREGAR TRAILERS

  useEffect(() => {
    let ativo = true;

    async function carregarTrailers() {
      if (ehJogo || !idConteudo) {
        setTrailers([]);
        setCarregandoTrailer(false);
        setTrailerTocando(false);
        return;
      }

      try {
        setCarregandoTrailer(true);
        setTrailerTocando(false);

        const tipoNormalizado = tipoConteudoParam.toLowerCase();

        const tipoTrailer: 'movie' | 'tv' =
          tipoNormalizado === 'tv' ||
          tipoNormalizado === 'anime' ||
          tipoNormalizado === 'serie' ||
          tipoNormalizado === 'série'
            ? 'tv'
            : 'movie';

        const resultado = await filmesSeriesService.getTrailers(
          idConteudo,
          tipoTrailer,
          idioma
        );

        if (ativo) {
          setTrailers(resultado);
        }
      } catch (erro) {
        console.error('Erro ao carregar trailers:', erro);

        if (ativo) {
          setTrailers([]);
        }
      } finally {
        if (ativo) {
          setCarregandoTrailer(false);
        }
      }
    }

    carregarTrailers();

    return () => {
      ativo = false;
    };
  }, [idConteudo, ehJogo, tipoConteudoParam, idioma]);

  // PUBLICAR RESENHA

  async function publicarResenha() {
    if (!idConteudo) {
      Alert.alert(t.conteudoIndisponivel, t.erroIdentificar);
      return;
    }

    if (notaUsuario < 1 || notaUsuario > 5) {
      Alert.alert(t.avaliacaoNecessaria, t.selecionarNota);
      return;
    }

    if (!comentarioUsuario.trim()) {
      Alert.alert(t.comentarioNecessario, t.escreverComentario);
      return;
    }

    try {
      setPublicandoResenha(true);

      await cadastrarResenha(
        idConteudo,
        tipoResenha,
        notaUsuario,
        comentarioUsuario.trim()
      );

      Alert.alert(t.resenhaPublicada, t.avaliacaoAdicionada);

      setNotaUsuario(0);
      setComentarioUsuario('');

      await carregarResenhas();
    } catch (erro) {
      const mensagem =
        erro instanceof Error
          ? erro.message
          : t.naoPublicar;

      if (mensagem.toLowerCase().includes('entrar na sua conta')) {
        Alert.alert(
          t.loginNecessario,
          t.entrarConta,
          [
            { text: t.cancelar, style: 'cancel' },
            {
              text: t.fazerLogin,
              onPress: () => router.push('/login'),
            },
          ]
        );
      } else {
        Alert.alert(t.naoPublicar, mensagem);
      }
    } finally {
      setPublicandoResenha(false);
    }
  }

  // INICIAR EDIÇÃO

  function iniciarEdicao(resenha: Resenha) {
    setResenhaEditandoId(resenha.id);
    setNotaEdicao(Number(resenha.nota));
    setComentarioEdicao(resenha.comentario);
  }

  // CANCELAR EDIÇÃO

  function cancelarEdicao() {
    setResenhaEditandoId(null);
    setNotaEdicao(0);
    setComentarioEdicao('');
  }

  // SALVAR EDIÇÃO

  async function salvarEdicao() {
    if (resenhaEditandoId === null) return;

    if (notaEdicao < 1 || notaEdicao > 5) {
      Alert.alert(t.atencao, t.selecionarNota);
      return;
    }

    if (!comentarioEdicao.trim()) {
      Alert.alert(t.atencao, t.escreverComentario);
      return;
    }

    try {
      setSalvandoEdicao(true);

      await editarResenha(
        resenhaEditandoId,
        notaEdicao,
        comentarioEdicao.trim()
      );

      const resenhaAtual = resenhas.find(
        (item) => Number(item.id) === resenhaEditandoId
      );

      if (resenhaAtual) {
        atualizar({
          ...resenhaAtual,
          nota: notaEdicao,
          comentario: comentarioEdicao.trim(),
        });
      }

      cancelarEdicao();

      Alert.alert(t.resenhaAtualizada, t.resenhaEditada);
    } catch (erro) {
      Alert.alert(
        t.erro,
        erro instanceof Error ? erro.message : t.naoEditar
      );
    } finally {
      setSalvandoEdicao(false);
    }
  }

  // CONFIRMAR EXCLUSÃO

  function confirmarExclusao(resenha: Resenha) {
    Alert.alert(
      t.excluirResenha,
      t.confirmarExclusao,
      [
        {
          text: t.cancelar,
          style: 'cancel',
        },
        {
          text: t.excluir,
          style: 'destructive',
          onPress: () => executarExclusao(resenha.id),
        },
      ]
    );
  }

  // EXECUTAR EXCLUSÃO

  async function executarExclusao(id: number) {
    try {
      await excluirResenha(id);

      remover(id);

      if (resenhaEditandoId === id) {
        cancelarEdicao();
      }

      Alert.alert(t.resenhaExcluida, t.resenhaRemovida);
    } catch (erro) {
      Alert.alert(
        t.erro,
        erro instanceof Error ? erro.message : t.naoExcluir
      );
    }
  }

  // TRADUZIR DESCRIÇÃO DOS JOGOS

  
  // ==========================================
  // ATUALIZAR DESCRIÇÃO CONFORME O IDIOMA
  // ==========================================

  useEffect(() => {
    let ativo = true;

    async function atualizarDescricao() {
      // Sem ID, mantém a descrição recebida pela navegação
      if (!idConteudo) {
        setDescricao(descricaoOriginal);
        setTraduzindo(false);
        return;
      }

      setTraduzindo(true);

      try {
        // ======================================
        // JOGOS
        // ======================================

        if (ehJogo) {
          if (!descricaoOriginal) {
            if (ativo) {
              setDescricao('');
            }
            return;
          }

          const url =
            `${API_URL}/jogos/traduzir.php` +
            `?texto=${encodeURIComponent(descricaoOriginal)}` +
            `&idioma=${idioma}`;

          const resposta = await fetch(url);

          if (!resposta.ok) {
            throw new Error('Erro ao traduzir descrição do jogo.');
          }

          const dados = await resposta.json();

          if (ativo) {
            setDescricao(
              dados.descricao || descricaoOriginal
            );
          }

          return;
        }

        // ======================================
        // FILMES, SÉRIES E ANIMES
        // ======================================

        const tipoNormalizado = String(
          tipoConteudoParam || ''
        ).toLowerCase();

        const tipoTMDB: 'movie' | 'tv' =
          tipoNormalizado === 'tv' ||
          tipoNormalizado === 'serie' ||
          tipoNormalizado === 'série' ||
          tipoNormalizado === 'anime'
            ? 'tv'
            : 'movie';

        const detalhes =
          await filmesSeriesService.getDetalhes(
            idConteudo,
            tipoTMDB,
            idioma
          );

        if (ativo) {
          setDescricao(
            detalhes.descricao || descricaoOriginal
          );
        }
      } catch (erro) {
        console.error(
          'Erro ao atualizar descrição:',
          erro
        );

        if (ativo) {
          setDescricao(descricaoOriginal);
        }
      } finally {
        if (ativo) {
          setTraduzindo(false);
        }
      }
    }

    atualizarDescricao();

    return () => {
      ativo = false;
    };
  }, [
    idConteudo,
    ehJogo,
    descricaoOriginal,
    tipoConteudoParam,
    idioma,
  ]);


  // ADICIONAR OU REMOVER FAVORITO

  async function alterarFavorito() {
    try {
      await alternarFavorito({
        id: idFavorito,
        titulo,
        categoria,
        imagem,
        nota,
        descricao,
        emoji,
        cor,
        genero,
        plataforma,
        desenvolvedora,
        publicadora,
        dataLancamento,
        urlJogo,
        urlPerfil,
        status: statusInicial,
      });
    } catch (erro) {
      console.error('Erro ao atualizar favorito:', erro);
      Alert.alert(t.erro, t.naoAtualizarFavoritos);
    }
  }

  // OPÇÕES DE STATUS

  const opcoesStatus: {
    valor: StatusFavorito;
    titulo: string;
    icone: string;
  }[] = ehJogo
    ? [
        {
          valor: 'quero_jogar',
          titulo: t.queroJogar,
          icone: 'bookmark-o',
        },
        {
          valor: 'jogando',
          titulo: t.jogando,
          icone: 'gamepad',
        },
        {
          valor: 'zerado',
          titulo: t.zerado,
          icone: 'check-circle',
        },
      ]
    : [
        {
          valor: 'quero_ver',
          titulo: t.queroAssistir,
          icone: 'bookmark-o',
        },
        {
          valor: 'assistindo',
          titulo: t.assistindo,
          icone: 'play-circle',
        },
        {
          valor: 'concluido',
          titulo: t.concluido,
          icone: 'check-circle',
        },
        {
          valor: 'abandonado',
          titulo: t.abandonado,
          icone: 'times-circle',
        },
      ];

  // ALTERAR STATUS

  async function selecionarStatus(novoStatus: StatusFavorito) {
    if (!favorito) {
      Alert.alert(t.adicionarColecaoAviso, t.primeiroAdicionar);
      return;
    }

    if (novoStatus === statusAtual || atualizandoStatus) {
      return;
    }

    try {
      setAtualizandoStatus(true);

      await alterarStatus(idFavorito, novoStatus);

      Alert.alert(t.statusAtualizado, t.progressoSalvo);
    } catch (erro) {
      Alert.alert(
        t.erro,
        erro instanceof Error ? erro.message : t.naoAtualizarStatus
      );
    } finally {
      setAtualizandoStatus(false);
    }
  }

  // ABRIR JOGO

  async function abrirJogo() {
    const url = urlPerfil || urlJogo;

    if (!url) {
      Alert.alert(t.linkIndisponivel, t.semEnderecoJogo);
      return;
    }

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t.erro, t.naoAbrirLink);
    }
  }

  // FORMATAR DATA

  function formatarData(data: string) {
    if (!data) return '';

    const partes = data.split('-');

    if (partes.length !== 3) return data;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  // FORMATAR DATA DA RESENHA

  function formatarDataResenha(data: string) {
    if (!data) return '';

    const dataFormatada = new Date(data.replace(' ', 'T'));

    if (isNaN(dataFormatada.getTime())) {
      return data;
    }

    const locale =
      idioma === 'en'
        ? 'en-US'
        : idioma === 'es'
          ? 'es-ES'
          : 'pt-BR';

    return dataFormatada.toLocaleDateString(locale);
  }

  // ==========================================
  // INTERFACE
  // ==========================================

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
    >
      <StatusBar
        barStyle={tema === 'escuro' ? 'light-content' : 'dark-content'}
      />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* CAPA */}

        <View style={[styles.capa, { backgroundColor: cor }]}>
          {imagem !== '' && !erroImagem ? (
            <Image
              source={{ uri: imagem }}
              style={styles.imagemCapa}
              resizeMode="cover"
              onError={() => setErroImagem(true)}
            />
          ) : (
            <Text style={styles.emoji}>{emoji}</Text>
          )}

          <View style={styles.sobreposicaoCapa} />

          <View style={styles.cabecalho}>
            <TouchableOpacity
              style={styles.botaoIcone}
              onPress={() => router.back()}
            >
              <FontAwesome name="arrow-left" size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botaoIcone}
              onPress={alterarFavorito}
              activeOpacity={0.7}
            >
              <FontAwesome
                name={favorito ? 'heart' : 'heart-o'}
                size={18}
                color={favorito ? '#F87171' : '#FFFFFF'}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.informacoesCapa}>
            <View style={styles.etiqueta}>
              <Text style={styles.textoEtiqueta}>
                {categoria.toUpperCase()}
              </Text>
            </View>

            <Text style={styles.tituloCapa}>{titulo}</Text>

            {nota !== '' && (
              <View style={styles.notaCapa}>
                <FontAwesome name="star" size={15} color="#FACC15" />
                <Text style={styles.textoNotaCapa}>{nota}</Text>
                <Text style={styles.textoAvaliacao}>{t.nota}</Text>
              </View>
            )}
          </View>
        </View>

        {/* CONTEÚDO */}

        <View style={styles.conteudo}>
          {/* AÇÕES */}

          <View style={styles.acoes}>
            <TouchableOpacity
              style={[
                styles.botaoColecao,
                {
                  backgroundColor: favorito
                    ? '#16A34A'
                    : cores.primario,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => {
                if (!favorito) {
                  alterarFavorito();
                }
              }}
            >
              <FontAwesome
                name={favorito ? 'check' : 'plus'}
                size={15}
                color="#FFFFFF"
              />

              <Text style={styles.textoBotaoColecao}>
                {favorito ? t.adicionadoColecao : t.adicionarColecao}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.botaoCompartilhar,
                {
                  backgroundColor: cores.cartao,
                  borderColor: cores.borda,
                },
              ]}
              onPress={() => console.log(t.compartilhar, titulo)}
            >
              <FontAwesome
                name="share-alt"
                size={17}
                color={cores.texto}
              />
            </TouchableOpacity>
          </View>

          {/* TRAILER */}

          {!ehJogo && (
            <View style={styles.secao}>
              <Text
                style={[styles.tituloSecao, { color: cores.texto }]}
              >
                {t.trailer}
              </Text>

              <View
                style={[
                  styles.cartaoTrailer,
                  {
                    backgroundColor: cores.cartao,
                    borderColor: cores.borda,
                  },
                ]}
              >
                {carregandoTrailer ? (
                  <View style={styles.estadoTrailer}>
                    <ActivityIndicator
                      size="large"
                      color={cores.primario}
                    />
                    <Text
                      style={[
                        styles.textoEstadoTrailer,
                        { color: cores.textoSecundario },
                      ]}
                    >
                      {t.carregandoTrailer}
                    </Text>
                  </View>
                ) : trailers.length > 0 ? (
                  <>
                    <YoutubePlayer
  height={210}
  play={trailerTocando}
  videoId={trailers[0].chave}
  onChangeState={(estado: string) => {
    if (estado === 'playing') {
      setTrailerTocando(true);
    } else if (estado === 'paused' || estado === 'ended') {
      setTrailerTocando(false);
    }
  }}
/>

                    <View style={styles.informacoesTrailer}>
                      <Text
                        style={[
                          styles.nomeTrailer,
                          { color: cores.texto },
                        ]}
                        numberOfLines={2}
                      >
                        {trailers[0].nome}
                      </Text>
                      <Text
                        style={[
                          styles.subtituloTrailer,
                          { color: cores.textoSecundario },
                        ]}
                      >
                        YouTube
                      </Text>
                    </View>
                  </>
                ) : (
                  <View style={styles.estadoTrailer}>
                    <FontAwesome
                      name="youtube-play"
                      size={35}
                      color={cores.textoSecundario}
                    />
                    <Text
                      style={[
                        styles.textoEstadoTrailer,
                        { color: cores.textoSecundario },
                      ]}
                    >
                      {t.semTrailer}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* SOBRE */}

          <View style={styles.secao}>
            <View style={styles.tituloDescricao}>
              <Text style={[styles.tituloSecao, { color: cores.texto }]}>
                {ehJogo ? t.sobreJogo : t.sobreConteudo}
              </Text>

              {traduzindo && (
                <Text
                  style={[
                    styles.textoTraduzindo,
                    { color: cores.primario },
                  ]}
                >
                  {t.traduzindo}
                </Text>
              )}
            </View>

            <Text
              style={[
                styles.descricao,
                { color: cores.textoSecundario },
              ]}
            >
              {descricao}
            </Text>
          </View>

          {/* ELENCO PRINCIPAL */}

          {!ehJogo && (
            <View style={styles.secao}>
              <View style={styles.cabecalhoElenco}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.tituloSecao,
                      { color: cores.texto },
                    ]}
                  >
                    {t.elenco}
                  </Text>

                  <Text
                    style={[
                      styles.subtituloElenco,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {t.atoresParticiparam}
                  </Text>
                </View>

                {elenco.length > 0 && (
                  <View style={styles.contadorElenco}>
                    <Text style={styles.textoContadorElenco}>
                      {elenco.length}
                    </Text>
                  </View>
                )}
              </View>

              {carregandoElenco && (
                <View style={styles.estadoElenco}>
                  <ActivityIndicator size="large" color={cores.primario} />
                  <Text
                    style={[
                      styles.textoEstadoElenco,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {t.carregandoAtores}
                  </Text>
                </View>
              )}

              {!carregandoElenco && erroElenco && (
                <View
                  style={[
                    styles.mensagemElenco,
                    { backgroundColor: cores.cartao },
                  ]}
                >
                  <FontAwesome
                    name="exclamation-circle"
                    size={23}
                    color={cores.textoSecundario}
                  />
                  <Text
                    style={[
                      styles.textoEstadoElenco,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {t.erroElenco}
                  </Text>
                </View>
              )}

              {!carregandoElenco &&
                !erroElenco &&
                elenco.length === 0 && (
                  <View
                    style={[
                      styles.mensagemElenco,
                      { backgroundColor: cores.cartao },
                    ]}
                  >
                    <FontAwesome
                      name="users"
                      size={25}
                      color={cores.textoSecundario}
                    />
                    <Text
                      style={[
                        styles.textoEstadoElenco,
                        { color: cores.textoSecundario },
                      ]}
                    >
                      {t.nenhumAtor}
                    </Text>
                  </View>
                )}

              {!carregandoElenco && elenco.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.listaElenco}
                >
                  {elenco.map((ator) => (
                    <TouchableOpacity
                      key={ator.id}
                      activeOpacity={0.75}
                      onPress={() => {
                        router.push({
                          pathname: '/ator/[id]',
                          params: {
                            id: String(ator.id),
                          },
                        });
                      }}
                      style={[
                        styles.cartaoAtor,
                        {
                          backgroundColor: cores.cartao,
                          borderColor: cores.borda,
                        },
                      ]}
                    >
                      {ator.foto ? (
                        <Image
                          source={{ uri: ator.foto }}
                          style={styles.fotoAtor}
                          resizeMode="cover"
                        />
                      ) : (
                        <View
                          style={[
                            styles.fotoAtor,
                            styles.fotoAtorAlternativa,
                          ]}
                        >
                          <FontAwesome
                            name="user"
                            size={38}
                            color="#FFFFFF"
                          />
                        </View>
                      )}

                      <Text
                        style={[
                          styles.nomeAtor,
                          { color: cores.texto },
                        ]}
                        numberOfLines={2}
                      >
                        {ator.nome}
                      </Text>

                      <Text
                        style={[
                          styles.personagemAtor,
                          { color: cores.textoSecundario },
                        ]}
                        numberOfLines={2}
                      >
                        {ator.personagem}
                      </Text>

                      <Text
                        style={{
                          color: cores.primario,
                          fontSize: 10,
                          fontWeight: 'bold',
                          marginTop: 8,
                        }}
                      >
                        {t.verPerfil}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>
          )}

          {/* INFORMAÇÕES DO JOGO */}

          {ehJogo && (
            <View style={styles.secao}>
              <Text
                style={[
                  styles.tituloSecao,
                  { color: cores.texto },
                ]}
              >
                {t.informacoesJogo}
              </Text>

              <View
                style={[
                  styles.cartaoInformacoes,
                  { backgroundColor: cores.cartao },
                ]}
              >
                {[
                  { icone: 'gamepad', nome: t.genero, valor: genero },
                  { icone: 'desktop', nome: t.plataforma, valor: plataforma },
                  { icone: 'code', nome: t.desenvolvedora, valor: desenvolvedora },
                  { icone: 'building', nome: t.publicadora, valor: publicadora },
                  {
                    icone: 'calendar',
                    nome: t.lancamento,
                    valor: formatarData(dataLancamento),
                  },
                ]
                  .filter((item) => item.valor !== '')
                  .map((item, index, lista) => (
                    <React.Fragment key={item.nome}>
                      <View style={styles.linhaInformacao}>
                        <FontAwesome
                          name={item.icone as any}
                          size={16}
                          color={cores.primario}
                        />

                        <Text
                          style={[
                            styles.nomeInformacao,
                            { color: cores.textoSecundario },
                          ]}
                        >
                          {item.nome}
                        </Text>

                        <Text
                          style={[
                            styles.valorInformacao,
                            { color: cores.texto },
                          ]}
                        >
                          {item.valor}
                        </Text>
                      </View>

                      {index < lista.length - 1 && (
                        <View
                          style={[
                            styles.divisor,
                            { backgroundColor: cores.borda },
                          ]}
                        />
                      )}
                    </React.Fragment>
                  ))}
              </View>
            </View>
          )}

          {/* INFORMAÇÕES DE OUTROS CONTEÚDOS */}

          {!ehJogo && (
            <View style={styles.secao}>
              <Text
                style={[
                  styles.tituloSecao,
                  { color: cores.texto },
                ]}
              >
                {t.informacoes}
              </Text>

              <View
                style={[
                  styles.cartaoInformacoes,
                  { backgroundColor: cores.cartao },
                ]}
              >
                <View style={styles.linhaInformacao}>
                  <FontAwesome
                    name="film"
                    size={17}
                    color={cores.primario}
                  />

                  <Text
                    style={[
                      styles.nomeInformacao,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {t.categoria}
                  </Text>

                  <Text
                    style={[
                      styles.valorInformacao,
                      { color: cores.texto },
                    ]}
                  >
                    {categoria}
                  </Text>
                </View>

                {nota !== '' && (
                  <>
                    <View
                      style={[
                        styles.divisor,
                        { backgroundColor: cores.borda },
                      ]}
                    />

                    <View style={styles.linhaInformacao}>
                      <FontAwesome
                        name="star"
                        size={17}
                        color="#FACC15"
                      />

                      <Text
                        style={[
                          styles.nomeInformacao,
                          { color: cores.textoSecundario },
                        ]}
                      >
                        {t.avaliacao}
                      </Text>

                      <Text
                        style={[
                          styles.valorInformacao,
                          { color: cores.texto },
                        ]}
                      >
                        {nota}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            </View>
          )}

          {/* BOTÃO FREE TO GAME */}

          {ehJogo && (
            <View style={styles.secao}>
              <TouchableOpacity
                style={[
                  styles.botaoJogar,
                  { backgroundColor: cores.primario },
                ]}
                activeOpacity={0.8}
                onPress={abrirJogo}
              >
                <FontAwesome
                  name="external-link"
                  size={17}
                  color="#FFFFFF"
                />
                <Text style={styles.textoBotaoJogar}>
                  {t.verJogo}
                </Text>
              </TouchableOpacity>

              <Text
                style={[
                  styles.credito,
                  { color: cores.textoSecundario },
                ]}
              >
                {t.credito}
              </Text>
            </View>
          )}

          {/* MEU PROGRESSO */}

          <View style={styles.secao}>
            <Text
              style={[
                styles.tituloSecao,
                { color: cores.texto },
              ]}
            >
              {t.meuProgresso}
            </Text>

            <View
              style={[
                styles.cartaoProgresso,
                {
                  backgroundColor: cores.cartao,
                  borderColor: cores.borda,
                },
              ]}
            >
              <View style={styles.cabecalhoProgresso}>
                <View style={styles.iconeProgresso}>
                  <FontAwesome
                    name="bookmark"
                    size={17}
                    color={cores.primario}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.tituloProgresso,
                      { color: cores.texto },
                    ]}
                  >
                    {t.acompanharJornada}
                  </Text>

                  <Text
                    style={[
                      styles.subtituloProgresso,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {ehJogo ? t.etapaJogo : t.situacaoConteudo}
                  </Text>
                </View>
              </View>

              {!favorito && (
                <Text style={styles.avisoProgresso}>
                  {t.adicionarFavoritos}
                </Text>
              )}

              <View style={styles.listaStatus}>
                {opcoesStatus.map((opcao) => {
                  const selecionado = statusAtual === opcao.valor;

                  return (
                    <TouchableOpacity
                      key={opcao.valor}
                      style={[
                        styles.botaoStatus,
                        {
                          backgroundColor: selecionado
                            ? cores.primario
                            : cores.fundo,
                          borderColor: selecionado
                            ? cores.primario
                            : cores.borda,
                          opacity: atualizandoStatus ? 0.6 : 1,
                        },
                      ]}
                      onPress={() => selecionarStatus(opcao.valor)}
                      disabled={atualizandoStatus}
                      activeOpacity={0.8}
                    >
                      <FontAwesome
                        name={opcao.icone as any}
                        size={16}
                        color={
                          selecionado
                            ? '#FFFFFF'
                            : cores.textoSecundario
                        }
                      />

                      <Text
                        style={[
                          styles.textoStatus,
                          {
                            color: selecionado
                              ? '#FFFFFF'
                              : cores.texto,
                          },
                        ]}
                      >
                        {opcao.titulo}
                      </Text>

                      {selecionado && (
                        <FontAwesome
                          name="check"
                          size={13}
                          color="#FFFFFF"
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {atualizandoStatus && (
                <View style={styles.carregandoStatus}>
                  <ActivityIndicator color={cores.primario} />
                  <Text
                    style={[
                      styles.subtituloProgresso,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {t.salvandoProgresso}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* AVALIAÇÃO E RESENHAS */}

          <View style={styles.secao}>
            <Text
              style={[
                styles.tituloSecao,
                { color: cores.texto },
              ]}
            >
              {t.suaAvaliacao}
            </Text>

            <View
              style={[
                styles.cartaoAvaliacao,
                {
                  backgroundColor: cores.cartao,
                  borderColor: cores.borda,
                },
              ]}
            >
              <Text
                style={[
                  styles.tituloAvaliacao,
                  { color: cores.texto },
                ]}
              >
                {t.oQueAchou}
              </Text>

              <Text
                style={[
                  styles.subtituloAvaliacao,
                  { color: cores.textoSecundario },
                ]}
              >
                {t.escolhaNota}
              </Text>

              <View style={styles.estrelas}>
                {[1, 2, 3, 4, 5].map((estrela) => (
                  <TouchableOpacity
                    key={estrela}
                    onPress={() => setNotaUsuario(estrela)}
                    activeOpacity={0.7}
                  >
                    <FontAwesome
                      name={estrela <= notaUsuario ? 'star' : 'star-o'}
                      size={32}
                      color="#FACC15"
                    />
                  </TouchableOpacity>
                ))}
              </View>

              <Text
                style={[
                  styles.textoNotaSelecionada,
                  { color: cores.textoSecundario },
                ]}
              >
                {notaUsuario > 0
                  ? `${notaUsuario} ${t.estrelas}`
                  : t.nenhumaNota}
              </Text>

              <TextInput
                style={[
                  styles.campoResenha,
                  {
                    color: cores.texto,
                    borderColor: cores.borda,
                    backgroundColor: cores.fundo,
                  },
                ]}
                placeholder={t.escreverOpiniao}
                placeholderTextColor={cores.textoSecundario}
                multiline
                maxLength={5000}
                textAlignVertical="top"
                value={comentarioUsuario}
                onChangeText={setComentarioUsuario}
              />

              <Text
                style={[
                  styles.contadorCaracteres,
                  { color: cores.textoSecundario },
                ]}
              >
                {comentarioUsuario.length}/5000
              </Text>

              <TouchableOpacity
                style={[
                  styles.botaoPublicar,
                  { backgroundColor: cores.primario },
                  publicandoResenha && { opacity: 0.7 },
                ]}
                onPress={publicarResenha}
                disabled={publicandoResenha}
                activeOpacity={0.8}
              >
                {publicandoResenha ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <FontAwesome
                      name="paper-plane"
                      size={15}
                      color="#FFFFFF"
                    />
                    <Text style={styles.textoBotaoPublicar}>
                      {t.publicar}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* RESENHAS PUBLICADAS */}

          <View style={styles.secao}>
            <View style={styles.cabecalhoResenhas}>
              <Text
                style={[
                  styles.tituloSecao,
                  { color: cores.texto },
                ]}
              >
                {t.resenhasUsuarios}
              </Text>

              <Text
                style={[
                  styles.quantidadeResenhas,
                  { color: cores.textoSecundario },
                ]}
              >
                {totalResenhas}{' '}
                {totalResenhas === 1 ? t.resenha : t.resenhas}
              </Text>
            </View>

            {/* MÉDIA */}

            {totalResenhas > 0 && (
              <View
                style={[
                  styles.cartaoMedia,
                  { backgroundColor: cores.cartao },
                ]}
              >
                <Text
                  style={[
                    styles.numeroMedia,
                    { color: cores.texto },
                  ]}
                >
                  {mediaResenhas.toFixed(1)}
                </Text>

                <View>
                  <View style={styles.estrelasMedia}>
                    {[1, 2, 3, 4, 5].map((estrela) => (
                      <FontAwesome
                        key={estrela}
                        name={
                          estrela <= Math.round(mediaResenhas)
                            ? 'star'
                            : 'star-o'
                        }
                        size={15}
                        color="#FACC15"
                      />
                    ))}
                  </View>

                  <Text
                    style={[
                      styles.textoMedia,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {t.mediaAvaliacoes}
                  </Text>
                </View>
              </View>
            )}

            {/* CARREGANDO */}

            {carregandoResenhas && (
              <View style={styles.carregando}>
                <ActivityIndicator size="large" color={cores.primario} />
                <Text
                  style={[
                    styles.textoCarregando,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.carregandoResenhas}
                </Text>
              </View>
            )}

            {/* LISTA DE RESENHAS */}

            {!carregandoResenhas &&
              resenhas.map((resenha) => {
                const minhaResenha =
                  usuarioLogadoId !== null &&
                  Number(resenha.usuario_id) === usuarioLogadoId;

                const estaEditando =
                  resenhaEditandoId === Number(resenha.id);

                return (
                  <View
                    key={resenha.id}
                    style={[
                      styles.cartaoResenha,
                      {
                        backgroundColor: cores.cartao,
                        borderColor: cores.borda,
                      },
                    ]}
                  >
                    {/* CABEÇALHO */}

                    <View style={styles.cabecalhoResenha}>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                          router.push({
                            pathname: '/usuario/[id]',
                            params: {
                              id: String(resenha.usuario_id),
                            },
                          });
                        }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          flex: 1,
                        }}
                      >
                        {resenha.foto_usuario ? (
                          <Image
                            source={{ uri: resenha.foto_usuario }}
                            style={styles.avatarUsuario}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.avatarUsuario}>
                            <FontAwesome
                              name="user"
                              size={18}
                              color={cores.primario}
                            />
                          </View>
                        )}

                        <View style={styles.dadosUsuario}>
                          <Text
                            style={[
                              styles.nomeUsuario,
                              { color: cores.texto },
                            ]}
                          >
                            {resenha.nome_usuario}
                          </Text>

                          <Text
                            style={[
                              styles.dataResenha,
                              { color: cores.textoSecundario },
                            ]}
                          >
                            {formatarDataResenha(resenha.criado_em)}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      {minhaResenha && (
                        <View style={styles.etiquetaMinhaResenha}>
                          <Text style={styles.textoMinhaResenha}>
                            {t.minhaResenha}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* ESTRELAS */}

                    <View style={styles.estrelasResenha}>
                      {[1, 2, 3, 4, 5].map((estrela) => (
                        <FontAwesome
                          key={estrela}
                          name={
                            estrela <= (
                              estaEditando
                                ? notaEdicao
                                : Number(resenha.nota)
                            )
                              ? 'star'
                              : 'star-o'
                          }
                          size={14}
                          color="#FACC15"
                        />
                      ))}

                      <Text
                        style={[
                          styles.notaResenha,
                          { color: cores.texto },
                        ]}
                      >
                        {estaEditando ? notaEdicao : resenha.nota}/5
                      </Text>
                    </View>

                    {/* EDIÇÃO */}

                    {estaEditando ? (
                      <View style={styles.areaEdicao}>
                        <Text
                          style={[
                            styles.labelEdicao,
                            { color: cores.texto },
                          ]}
                        >
                          {t.alterarNota}
                        </Text>

                        <View style={styles.estrelasEdicao}>
                          {[1, 2, 3, 4, 5].map((estrela) => (
                            <TouchableOpacity
                              key={estrela}
                              onPress={() => setNotaEdicao(estrela)}
                              disabled={salvandoEdicao}
                            >
                              <FontAwesome
                                name={
                                  estrela <= notaEdicao ? 'star' : 'star-o'
                                }
                                size={29}
                                color="#FACC15"
                              />
                            </TouchableOpacity>
                          ))}
                        </View>

                        <TextInput
                          style={[
                            styles.campoEdicao,
                            {
                              color: cores.texto,
                              backgroundColor: cores.fundo,
                              borderColor: cores.borda,
                            },
                          ]}
                          value={comentarioEdicao}
                          onChangeText={setComentarioEdicao}
                          placeholder={t.editarOpiniao}
                          placeholderTextColor={cores.textoSecundario}
                          multiline
                          maxLength={5000}
                          textAlignVertical="top"
                          editable={!salvandoEdicao}
                        />

                        <Text
                          style={[
                            styles.contadorCaracteres,
                            { color: cores.textoSecundario },
                          ]}
                        >
                          {comentarioEdicao.length}/5000
                        </Text>

                        <View style={styles.botoesEdicao}>
                          <TouchableOpacity
                            style={[
                              styles.botaoCancelarEdicao,
                              { borderColor: cores.borda },
                            ]}
                            onPress={cancelarEdicao}
                            disabled={salvandoEdicao}
                          >
                            <Text
                              style={[
                                styles.textoCancelarEdicao,
                                { color: cores.texto },
                              ]}
                            >
                              {t.cancelar}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.botaoSalvarEdicao,
                              { backgroundColor: cores.primario },
                              salvandoEdicao && { opacity: 0.7 },
                            ]}
                            onPress={salvarEdicao}
                            disabled={salvandoEdicao}
                          >
                            {salvandoEdicao ? (
                              <ActivityIndicator color="#FFFFFF" />
                            ) : (
                              <>
                                <FontAwesome
                                  name="check"
                                  size={13}
                                  color="#FFFFFF"
                                />
                                <Text style={styles.textoSalvarEdicao}>
                                  {t.salvar}
                                </Text>
                              </>
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <>
                        {/* COMENTÁRIO */}

                        <Text
                          style={[
                            styles.comentarioResenha,
                            { color: cores.textoSecundario },
                          ]}
                        >
                          {resenha.comentario}
                        </Text>

                        {/* BOTÕES DO DONO */}

                        {minhaResenha && (
                          <View style={styles.acoesResenha}>
                            <TouchableOpacity
                              style={[
                                styles.botaoEditarResenha,
                                { borderColor: cores.primario },
                              ]}
                              onPress={() => iniciarEdicao(resenha)}
                            >
                              <FontAwesome
                                name="pencil"
                                size={13}
                                color={cores.primario}
                              />
                              <Text
                                style={[
                                  styles.textoEditarResenha,
                                  { color: cores.primario },
                                ]}
                              >
                                {t.editar}
                              </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.botaoExcluirResenha}
                              onPress={() => confirmarExclusao(resenha)}
                            >
                              <FontAwesome
                                name="trash"
                                size={13}
                                color="#EF4444"
                              />
                              <Text style={styles.textoExcluirResenha}>
                                {t.excluir}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </>
                    )}
                  </View>
                );
              })}

            {/* NENHUMA RESENHA */}

            {!carregandoResenhas && resenhas.length === 0 && (
              <View
                style={[
                  styles.semResenhas,
                  { backgroundColor: cores.cartao },
                ]}
              >
                <FontAwesome
                  name="comments-o"
                  size={30}
                  color={cores.textoSecundario}
                />

                <Text
                  style={[
                    styles.textoSemResenhas,
                    { color: cores.texto },
                  ]}
                >
                  {t.aindaSemResenhas}
                </Text>

                <Text
                  style={[
                    styles.subtextoSemResenhas,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.primeiroCompartilhar}
                </Text>
              </View>
            )}
          </View>

          {/* RODAPÉ */}

          <Text
            style={[
              styles.rodape,
              { color: cores.textoSecundario },
            ]}
          >
            MY ENTERTAINMENT
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

// ==========================================
// ESTILOS
// ==========================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  capa: {
    height: 430,
    position: 'relative',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },

  imagemCapa: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },

  emoji: {
    position: 'absolute',
    alignSelf: 'center',
    top: 130,
    fontSize: 120,
  },

  cabecalho: {
    position: 'absolute',
    top: 55,
    left: 22,
    right: 22,
    zIndex: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  botaoIcone: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#17131FCC',
    justifyContent: 'center',
    alignItems: 'center',
  },

  sobreposicaoCapa: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(16, 14, 23, 0.60)',
  },

  informacoesCapa: {
    paddingHorizontal: 22,
    paddingBottom: 28,
    zIndex: 2,
  },

  etiqueta: {
    alignSelf: 'flex-start',
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
  },

  textoEtiqueta: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },

  tituloCapa: {
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: 'bold',
    marginTop: 12,
  },

  notaCapa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
  },

  textoNotaCapa: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  textoAvaliacao: {
    color: '#E5E0ED',
    fontSize: 12,
  },

  conteudo: {
    paddingHorizontal: 22,
    paddingBottom: 35,
  },

  acoes: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
  },

  botaoColecao: {
    flex: 1,
    height: 52,
    borderRadius: 13,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },

  textoBotaoColecao: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  botaoCompartilhar: {
    width: 52,
    height: 52,
    borderRadius: 13,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  secao: {
    marginTop: 30,
  },

  cartaoTrailer: {
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },

  estadoTrailer: {
    minHeight: 160,
    padding: 22,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },

  textoEstadoTrailer: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },

  informacoesTrailer: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  nomeTrailer: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  subtituloTrailer: {
    fontSize: 11,
    marginTop: 5,
  },

  tituloDescricao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  textoTraduzindo: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 13,
  },

  tituloSecao: {
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 13,
  },

  descricao: {
    fontSize: 14,
    lineHeight: 23,
  },

  cartaoInformacoes: {
    padding: 16,
    borderRadius: 15,
  },

  linhaInformacao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },

  nomeInformacao: {
    flex: 1,
    fontSize: 13,
  },

  valorInformacao: {
    fontSize: 12,
    fontWeight: 'bold',
    flexShrink: 1,
    textAlign: 'right',
  },

  divisor: {
    height: 1,
    marginVertical: 8,
  },

  botaoJogar: {
    height: 53,
    borderRadius: 13,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },

  textoBotaoJogar: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  credito: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 12,
  },

  cartaoAvaliacao: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 16,
  },

  tituloAvaliacao: {
    fontSize: 15,
    fontWeight: 'bold',
  },

  subtituloAvaliacao: {
    fontSize: 12,
    marginTop: 6,
  },

  estrelas: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 15,
    marginTop: 22,
  },

  textoNotaSelecionada: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 10,
  },

  campoResenha: {
    minHeight: 115,
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
    fontSize: 13,
    marginTop: 20,
  },

  contadorCaracteres: {
    textAlign: 'right',
    fontSize: 10,
    marginTop: 6,
  },

  botaoPublicar: {
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 15,
  },

  textoBotaoPublicar: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  cabecalhoResenhas: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
  },

  quantidadeResenhas: {
    fontSize: 12,
    marginBottom: 13,
  },

  cartaoMedia: {
    padding: 18,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginBottom: 15,
  },

  numeroMedia: {
    fontSize: 35,
    fontWeight: 'bold',
  },

  estrelasMedia: {
    flexDirection: 'row',
    gap: 4,
  },

  textoMedia: {
    fontSize: 11,
    marginTop: 5,
  },

  carregando: {
    alignItems: 'center',
    padding: 25,
  },

  textoCarregando: {
    fontSize: 12,
    marginTop: 10,
  },

  cartaoResenha: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },

  cabecalhoResenha: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatarUsuario: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#8B5CF622',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },

  dadosUsuario: {
    marginLeft: 11,
    flex: 1,
  },

  nomeUsuario: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  dataResenha: {
    fontSize: 10,
    marginTop: 4,
  },

  estrelasResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 15,
  },

  notaResenha: {
    fontSize: 11,
    fontWeight: 'bold',
    marginLeft: 5,
  },

  comentarioResenha: {
    fontSize: 13,
    lineHeight: 21,
    marginTop: 12,
  },

  semResenhas: {
    borderRadius: 14,
    padding: 25,
    alignItems: 'center',
  },

  textoSemResenhas: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 12,
  },

  subtextoSemResenhas: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
  },

  rodape: {
    textAlign: 'center',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 40,
  },

  // MEU PROGRESSO

  cartaoProgresso: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },

  cabecalhoProgresso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 17,
  },

  iconeProgresso: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#8B5CF622',
    justifyContent: 'center',
    alignItems: 'center',
  },

  tituloProgresso: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  subtituloProgresso: {
    fontSize: 11,
    marginTop: 4,
  },

  avisoProgresso: {
    color: '#F59E0B',
    fontSize: 12,
    marginBottom: 12,
  },

  listaStatus: {
    gap: 9,
  },

  botaoStatus: {
    minHeight: 47,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  textoStatus: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },

  carregandoStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 15,
  },

  // ELENCO PRINCIPAL

  cabecalhoElenco: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  subtituloElenco: {
    fontSize: 11,
    marginTop: -7,
    marginBottom: 15,
  },

  contadorElenco: {
    minWidth: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#8B5CF622',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 13,
  },

  textoContadorElenco: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: 'bold',
  },

  listaElenco: {
    gap: 12,
    paddingBottom: 5,
  },

  cartaoAtor: {
    width: 125,
    borderRadius: 14,
    borderWidth: 1,
    padding: 9,
    alignItems: 'center',
  },

  fotoAtor: {
    width: 105,
    height: 125,
    borderRadius: 10,
    backgroundColor: '#374151',
  },

  fotoAtorAlternativa: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#6D5BA6',
  },

  nomeAtor: {
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 10,
    minHeight: 32,
  },

  personagemAtor: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 5,
    minHeight: 28,
  },

  estadoElenco: {
    padding: 25,
    alignItems: 'center',
  },

  textoEstadoElenco: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 10,
  },

  mensagemElenco: {
    padding: 22,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // MINHA RESENHA

  etiquetaMinhaResenha: {
    backgroundColor: '#8B5CF622',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },

  textoMinhaResenha: {
    color: '#A78BFA',
    fontSize: 9,
    fontWeight: 'bold',
  },

  // AÇÕES DA RESENHA

  acoesResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
  },

  botaoEditarResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },

  textoEditarResenha: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  botaoExcluirResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#EF444415',
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },

  textoExcluirResenha: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: 'bold',
  },

  // ÁREA DE EDIÇÃO

  areaEdicao: {
    marginTop: 15,
  },

  labelEdicao: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  estrelasEdicao: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 13,
    marginTop: 13,
    marginBottom: 15,
  },

  campoEdicao: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 11,
    padding: 12,
    fontSize: 13,
  },

  botoesEdicao: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },

  botaoCancelarEdicao: {
    flex: 1,
    height: 43,
    borderWidth: 1,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  textoCancelarEdicao: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  botaoSalvarEdicao: {
    flex: 1,
    height: 43,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },

  textoSalvarEdicao: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
