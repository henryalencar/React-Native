
import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  StatusBar,
  Image,
  Modal,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTema } from '../../src/contexts/temaContext';
import { useIdioma } from '../../src/contexts/idiomaContext';
import { useFavoritos } from '../../src/contexts/favoritosContext';
import { Usuario } from '../../src/services/api/usuarioService';
import useEstadoCarregamento from '../../src/hooks/useEstadoCarregamento';
import useUsuarioLogado from '../../src/hooks/useUsuarioLogado';

import {
  listarMinhasResenhas,
  Resenha,
} from '../../src/services/api/resenhasService';

import { listarJogos } from '../../src/services/api/jogosService';

import {
  tmdbApi,
  IMAGE_W200,
} from '../../src/services/api/tmdbApi';

// ==========================================
// TRADUÇÕES
// ==========================================

const TEXTOS = {
  pt: {
    titulo: 'Meu perfil',
    subtitulo: 'Sua identidade no PixelCritic',
    carregando: 'Carregando perfil...',
    erro: 'Erro',
    erroPerfil: 'Não foi possível carregar seu perfil.',
    perfil: 'Perfil',
    contaCadastrada: 'Conta cadastrada',
    editarPerfil: 'Editar perfil',
    mensagens: 'Mensagens privadas',
    mensagensDescricao: 'Converse diretamente com outros usuários do PixelCritic',
    visaoGeral: 'Visão geral',
    favoritos: 'Favoritos',
    resenhas: 'Resenhas',
    mediaNotas: 'Média das notas',
    minhaColecao: 'Minha coleção',
    filmes: 'Filmes',
    series: 'Séries',
    animes: 'Animes',
    jogos: 'Jogos',
    resenhasRecentes: 'Resenhas recentes',
    carregandoAvaliacoes: 'Carregando suas avaliações...',
    verDetalhes: 'Ver detalhes',
    semResenhas: 'Você ainda não publicou nenhuma resenha.',
    conquistas: 'Minhas conquistas',
    primeiroFavorito: 'Primeiro favorito',
    primeiroFavoritoDesc: 'Salvou seu primeiro conteúdo',
    colecionador: 'Colecionador',
    colecionadorDesc: 'Salvou 10 conteúdos',
    grandeColecao: 'Grande coleção',
    grandeColecaoDesc: 'Salvou 25 conteúdos',
    primeiraCritica: 'Primeira crítica',
    primeiraCriticaDesc: 'Publicou sua primeira resenha',
    criticoDedicado: 'Crítico dedicado',
    criticoDedicadoDesc: 'Publicou 5 resenhas',
    criticoExperiente: 'Crítico experiente',
    criticoExperienteDesc: 'Publicou 10 resenhas',
    desbloqueada: 'Desbloqueada',
    bloqueada: 'Bloqueada',
    dadosConta: 'Dados da conta',
    nomeCompleto: 'Nome completo',
    email: 'E-mail',
    biografia: 'Biografia',
    sairConta: 'Sair da conta',
    confirmarSair: 'Tem certeza de que deseja sair do PixelCritic?',
    cancelar: 'Cancelar',
    sair: 'Sair',
    erroSair: 'Não foi possível sair da conta.',
    bemVindo: 'Bem-vindo ao PixelCritic!',
    descricaoLogin:
      'Entre na sua conta para personalizar seu perfil, salvar favoritos e compartilhar suas avaliações.',
    entrarConta: 'Entrar na minha conta',
    criarConta: 'Criar uma conta',
    jogoNaoEncontrado: 'Jogo não encontrado',
    conteudoSemTitulo: 'Conteúdo sem título',
    conteudoNaoEncontrado: 'Conteúdo não encontrado',
    filme: 'Filme',
    serie: 'Série',
    anime: 'Anime',
    jogo: 'Jogo',
    rodape: 'PixelCritic • Assista. Avalie. Descubra.',
    sairTitulo: 'Sair do PixelCritic?',
  },

  en: {
    titulo: 'My Profile',
    subtitulo: 'Your identity on PixelCritic',
    carregando: 'Loading profile...',
    erro: 'Error',
    erroPerfil: 'Unable to load your profile.',
    perfil: 'Profile',
    contaCadastrada: 'Registered account',
    editarPerfil: 'Edit profile',
    mensagens: 'Private Messages',
    mensagensDescricao: 'Chat directly with other PixelCritic users',
    visaoGeral: 'Overview',
    favoritos: 'Favorites',
    resenhas: 'Reviews',
    mediaNotas: 'Average rating',
    minhaColecao: 'My Collection',
    filmes: 'Movies',
    series: 'TV Shows',
    animes: 'Anime',
    jogos: 'Games',
    resenhasRecentes: 'Recent Reviews',
    carregandoAvaliacoes: 'Loading your reviews...',
    verDetalhes: 'View details',
    semResenhas: 'You have not published any reviews yet.',
    conquistas: 'My Achievements',
    primeiroFavorito: 'First Favorite',
    primeiroFavoritoDesc: 'Saved your first title',
    colecionador: 'Collector',
    colecionadorDesc: 'Saved 10 titles',
    grandeColecao: 'Big Collection',
    grandeColecaoDesc: 'Saved 25 titles',
    primeiraCritica: 'First Review',
    primeiraCriticaDesc: 'Published your first review',
    criticoDedicado: 'Dedicated Critic',
    criticoDedicadoDesc: 'Published 5 reviews',
    criticoExperiente: 'Experienced Critic',
    criticoExperienteDesc: 'Published 10 reviews',
    desbloqueada: 'Unlocked',
    bloqueada: 'Locked',
    dadosConta: 'Account Details',
    nomeCompleto: 'Full name',
    email: 'Email',
    biografia: 'Biography',
    sairConta: 'Log out',
    confirmarSair: 'Are you sure you want to log out of PixelCritic?',
    cancelar: 'Cancel',
    sair: 'Log out',
    erroSair: 'Unable to log out.',
    bemVindo: 'Welcome to PixelCritic!',
    descricaoLogin:
      'Sign in to personalize your profile, save favorites, and share your reviews.',
    entrarConta: 'Sign in to my account',
    criarConta: 'Create an account',
    jogoNaoEncontrado: 'Game not found',
    conteudoSemTitulo: 'Untitled content',
    conteudoNaoEncontrado: 'Content not found',
    filme: 'Movie',
    serie: 'TV Show',
    anime: 'Anime',
    jogo: 'Game',
    rodape: 'PixelCritic • Watch. Rate. Discover.',
    sairTitulo: 'Log out of PixelCritic?',
  },

  es: {
    titulo: 'Mi perfil',
    subtitulo: 'Tu identidad en PixelCritic',
    carregando: 'Cargando perfil...',
    erro: 'Error',
    erroPerfil: 'No fue posible cargar tu perfil.',
    perfil: 'Perfil',
    contaCadastrada: 'Cuenta registrada',
    editarPerfil: 'Editar perfil',
    mensagens: 'Mensajes privados',
    mensagensDescricao: 'Chatea directamente con otros usuarios de PixelCritic',
    visaoGeral: 'Resumen',
    favoritos: 'Favoritos',
    resenhas: 'Reseñas',
    mediaNotas: 'Calificación media',
    minhaColecao: 'Mi colección',
    filmes: 'Películas',
    series: 'Series',
    animes: 'Anime',
    jogos: 'Juegos',
    resenhasRecentes: 'Reseñas recientes',
    carregandoAvaliacoes: 'Cargando tus reseñas...',
    verDetalhes: 'Ver detalles',
    semResenhas: 'Todavía no has publicado ninguna reseña.',
    conquistas: 'Mis logros',
    primeiroFavorito: 'Primer favorito',
    primeiroFavoritoDesc: 'Guardaste tu primer contenido',
    colecionador: 'Coleccionista',
    colecionadorDesc: 'Guardaste 10 contenidos',
    grandeColecao: 'Gran colección',
    grandeColecaoDesc: 'Guardaste 25 contenidos',
    primeiraCritica: 'Primera crítica',
    primeiraCriticaDesc: 'Publicaste tu primera reseña',
    criticoDedicado: 'Crítico dedicado',
    criticoDedicadoDesc: 'Publicaste 5 reseñas',
    criticoExperiente: 'Crítico experimentado',
    criticoExperienteDesc: 'Publicaste 10 reseñas',
    desbloqueada: 'Desbloqueado',
    bloqueada: 'Bloqueado',
    dadosConta: 'Datos de la cuenta',
    nomeCompleto: 'Nombre completo',
    email: 'Correo electrónico',
    biografia: 'Biografía',
    sairConta: 'Cerrar sesión',
    confirmarSair: '¿Estás seguro de que deseas salir de PixelCritic?',
    cancelar: 'Cancelar',
    sair: 'Salir',
    erroSair: 'No fue posible cerrar la sesión.',
    bemVindo: '¡Bienvenido a PixelCritic!',
    descricaoLogin:
      'Inicia sesión para personalizar tu perfil, guardar favoritos y compartir tus reseñas.',
    entrarConta: 'Iniciar sesión',
    criarConta: 'Crear una cuenta',
    jogoNaoEncontrado: 'Juego no encontrado',
    conteudoSemTitulo: 'Contenido sin título',
    conteudoNaoEncontrado: 'Contenido no encontrado',
    filme: 'Película',
    serie: 'Serie',
    anime: 'Anime',
    jogo: 'Juego',
    rodape: 'PixelCritic • Mira. Valora. Descubre.',
    sairTitulo: '¿Salir de PixelCritic?',
  },
};

// ==========================================
// CONFIGURAÇÕES
// ==========================================

const CHAVE_USUARIO = '@myEntertainment:usuario';
const CHAVE_TOKEN = '@myEntertainment:token';
const CHAVE_EXPIRACAO = '@myEntertainment:expiracao';
const CHAVE_AVATAR = '@pixelCritic:avatar:';

const AVATARES = [
  { id: 'gamer', emoji: '🎮', cor: '#6D28D9' },
  { id: 'raposa', emoji: '🦊', cor: '#EA580C' },
  { id: 'panda', emoji: '🐼', cor: '#475569' },
  { id: 'gato', emoji: '🐱', cor: '#DB2777' },
  { id: 'leao', emoji: '🦁', cor: '#CA8A04' },
  { id: 'alien', emoji: '👾', cor: '#7C3AED' },
  { id: 'robo', emoji: '🤖', cor: '#0284C7' },
  { id: 'coruja', emoji: '🦉', cor: '#92400E' },
  { id: 'sapo', emoji: '🐸', cor: '#16A34A' },
  { id: 'lobo', emoji: '🐺', cor: '#64748B' },
  { id: 'polvo', emoji: '🐙', cor: '#9333EA' },
  { id: 'unicornio', emoji: '🦄', cor: '#DB2777' },
  { id: 'astronauta-homem', emoji: '👨‍🚀', cor: '#1D4ED8' },
  { id: 'astronauta-mulher', emoji: '👩‍🚀', cor: '#9333EA' },
  { id: 'programador', emoji: '👨‍💻', cor: '#0369A1' },
  { id: 'programadora', emoji: '👩‍💻', cor: '#DB2777' },
  { id: 'artista-homem', emoji: '👨‍🎨', cor: '#C2410C' },
  { id: 'artista-mulher', emoji: '👩‍🎨', cor: '#BE185D' },
  { id: 'chef-homem', emoji: '👨‍🍳', cor: '#15803D' },
  { id: 'chef-mulher', emoji: '👩‍🍳', cor: '#CA8A04' },
  { id: 'mago', emoji: '🧙‍♂️', cor: '#166534' },
  { id: 'maga', emoji: '🧙‍♀️', cor: '#A21CAF' },
  { id: 'heroi', emoji: '🦸‍♂️', cor: '#B91C1C' },
  { id: 'heroina', emoji: '🦸‍♀️', cor: '#7C3AED' },
];

// ==========================================
// TIPOS
// ==========================================

type Estatisticas = {
  total: number;
  media: number;
  resenhas: Resenha[];
};

type ResenhaDetalhada = Resenha & {
  titulo: string;
  imagem: string;
  descricao: string;
};

// ==========================================
// TELA PERFIL
// ==========================================

export default function Perfil() {
  const { cores } = useTema();
  const { idioma } = useIdioma();
  const { favoritos } = useFavoritos();

  const t = TEXTOS[idioma] || TEXTOS.pt;
  const { atualizar: atualizarSessao } = useUsuarioLogado();

  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [avatarSelecionado, setAvatarSelecionado] = useState<string | null>(null);

  const {
    carregando,
    iniciar,
    finalizar,
    definirErro,
    limparErro,
  } = useEstadoCarregamento(true);

  const [carregandoResenhas, setCarregandoResenhas] = useState(false);
  const [erroFoto, setErroFoto] = useState(false);

  const [mostrarConfirmacaoSaida, setMostrarConfirmacaoSaida] = useState(false);
  const [saindo, setSaindo] = useState(false);

  const [estatisticas, setEstatisticas] = useState<Estatisticas>({
    total: 0,
    media: 0,
    resenhas: [],
  });

  const [resenhasDetalhadas, setResenhasDetalhadas] = useState<
    ResenhaDetalhada[]
  >([]);

  // ========================================
  // BUSCAR INFORMAÇÕES DOS CONTEÚDOS
  // ========================================

  const carregarDetalhesResenhas = useCallback(
    async (resenhas: Resenha[]) => {
      const recentes = resenhas.slice(0, 5);

      let jogos: Awaited<ReturnType<typeof listarJogos>> = [];

      if (recentes.some((item) => item.tipo_conteudo === 'jogo')) {
        try {
          jogos = await listarJogos();
        } catch (erro) {
          console.log('Erro ao buscar jogos das resenhas:', erro);
        }
      }

      const resultados = await Promise.all(
        recentes.map(async (resenha): Promise<ResenhaDetalhada> => {
          try {
            if (resenha.tipo_conteudo === 'jogo') {
              const jogo = jogos.find(
                (item) => String(item.id) === String(resenha.conteudo_id)
              );

              return {
                ...resenha,
                titulo: jogo?.title || t.jogoNaoEncontrado,
                imagem: jogo?.thumbnail || '',
                descricao: jogo?.short_description || '',
              };
            }

            const tipo =
              resenha.tipo_conteudo === 'filme'
                ? 'movie'
                : resenha.tipo_conteudo === 'anime'
                ? 'anime'
                : 'tv';

            const detalhes = await tmdbApi.getBasicDetails(
              Number(resenha.conteudo_id),
              tipo
            );

            return {
              ...resenha,
              titulo: detalhes.title || t.conteudoSemTitulo,
              imagem: detalhes.posterPath
                ? `${IMAGE_W200}${detalhes.posterPath}`
                : '',
              descricao: detalhes.overview || '',
            };
          } catch (erro) {
            console.log(
              `Erro ao buscar conteúdo ${resenha.conteudo_id}:`,
              erro
            );

            return {
              ...resenha,
              titulo: t.conteudoNaoEncontrado,
              imagem: '',
              descricao: '',
            };
          }
        })
      );

      setResenhasDetalhadas(resultados);
    },
    [idioma]
  );

  // ========================================
  // CARREGAR RESENHAS
  // ========================================

  const carregarResenhas = useCallback(async () => {
    setCarregandoResenhas(true);
    setResenhasDetalhadas([]);

    try {
      const resultado = await listarMinhasResenhas();

      const listaResenhas = resultado.resenhas || [];

      setEstatisticas({
        total: resultado.total,
        media: resultado.media,
        resenhas: listaResenhas,
      });

      await carregarDetalhesResenhas(listaResenhas);
    } catch (erro) {
      console.log('Erro ao carregar estatísticas:', erro);

      setEstatisticas({
        total: 0,
        media: 0,
        resenhas: [],
      });

      setResenhasDetalhadas([]);
    } finally {
      setCarregandoResenhas(false);
    }
  }, [carregarDetalhesResenhas]);

  // ========================================
  // CARREGAR USUÁRIO
  // ========================================

  const carregarUsuario = useCallback(async () => {
    iniciar();
    limparErro();

    try {
      const sessao = await atualizarSessao();
      const usuarioCarregado = sessao?.usuario as Usuario | null;

      if (usuarioCarregado) {
        setUsuario(usuarioCarregado);
        setErroFoto(false);

        const avatarSalvo = await AsyncStorage.getItem(
          `${CHAVE_AVATAR}${usuarioCarregado.id}`
        );

        setAvatarSelecionado(avatarSalvo);

        await carregarResenhas();
      } else {
        setUsuario(null);
        setAvatarSelecionado(null);
        setEstatisticas({ total: 0, media: 0, resenhas: [] });
        setResenhasDetalhadas([]);
      }
    } catch (erro) {
      console.log('Erro ao carregar usuário:', erro);
      definirErro(t.erroPerfil);
      Alert.alert(t.erro, t.erroPerfil);
    } finally {
      finalizar();
    }
  }, [
    atualizarSessao,
    carregarResenhas,
    idioma,
    iniciar,
    limparErro,
    definirErro,
    finalizar,
  ]);

  useFocusEffect(
    useCallback(() => {
      carregarUsuario();
    }, [carregarUsuario])
  );

  // ========================================
  // FUNÇÕES AUXILIARES
  // ========================================

  function obterIniciais(nome: string) {
    return nome
      .trim()
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte[0].toUpperCase())
      .join('');
  }

  function formatarData(data: string) {
    if (!data) return '';

    const dataISO = data.replace(' ', 'T');
    const valor = new Date(dataISO);

    if (Number.isNaN(valor.getTime())) return data;

    const locale =
      idioma === 'en'
        ? 'en-US'
        : idioma === 'es'
        ? 'es-ES'
        : 'pt-BR';

    return valor.toLocaleDateString(locale);
  }

  function nomeTipo(tipo: string) {
    const nomes: Record<string, string> = {
      filme: t.filme,
      serie: t.serie,
      anime: t.anime,
      jogo: t.jogo,
    };

    return nomes[tipo] || tipo;
  }

  function obterEmoji(tipo: string) {
    const emojis: Record<string, string> = {
      filme: '🎬',
      serie: '📺',
      anime: '🎌',
      jogo: '🎮',
    };

    return emojis[tipo] || '⭐';
  }

  // ========================================
  // ABRIR DETALHES DA RESENHA
  // ========================================

  function abrirDetalhesResenha(resenha: ResenhaDetalhada) {
    const categoria = resenha.tipo_conteudo;

    router.push({
      pathname: '/detalhes/[id]',
      params: {
        id: String(resenha.conteudo_id),
        tipoConteudo: categoria,
        titulo: resenha.titulo,
        imagem: resenha.imagem,
        descricao: resenha.descricao,
        categoria,
        emoji: obterEmoji(categoria),
      },
    } as any);
  }

  // ========================================
  // SAIR DA CONTA
  // ========================================

  function sairDaConta() {
    setMostrarConfirmacaoSaida(true);
  }

  async function confirmarSaida() {
    if (saindo) return;

    try {
      setSaindo(true);

      await AsyncStorage.multiRemove([
        CHAVE_USUARIO,
        CHAVE_TOKEN,
        CHAVE_EXPIRACAO,
      ]);

      await atualizarSessao();
      setUsuario(null);
      setAvatarSelecionado(null);

      setEstatisticas({
        total: 0,
        media: 0,
        resenhas: [],
      });

      setResenhasDetalhadas([]);
      setMostrarConfirmacaoSaida(false);

      router.replace('/(tabs)');
    } catch (erro) {
      console.log('Erro ao sair da conta:', erro);

      setMostrarConfirmacaoSaida(false);
      Alert.alert(t.erro, t.erroSair);
    } finally {
      setSaindo(false);
    }
  }

  // ========================================
  // CONTAR FAVORITOS POR CATEGORIA
  // ========================================

  function contarCategoria(categoria: string) {
    const normalizada = categoria
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return favoritos.filter((item) => {
      const valor = String(item.categoria || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      if (categoria === 'filme') {
        return valor.includes('filme') || valor.includes('movie');
      }

      if (categoria === 'serie') {
        return valor.includes('serie') || valor.includes('series');
      }

      if (categoria === 'anime') {
        return valor.includes('anime');
      }

      if (categoria === 'jogo') {
        return valor.includes('jogo') || valor.includes('game');
      }

      return valor === normalizada;
    }).length;
  }

  // ========================================
  // AVATAR E CATEGORIAS
  // ========================================

  const avatarAtual = AVATARES.find(
    (avatar) => avatar.id === avatarSelecionado
  );

  const categorias = [
    { nome: t.filmes, quantidade: contarCategoria('filme'), icone: 'film', cor: '#E879F9' },
    { nome: t.series, quantidade: contarCategoria('serie'), icone: 'tv', cor: '#60A5FA' },
    { nome: t.animes, quantidade: contarCategoria('anime'), icone: 'star', cor: '#FBBF24' },
    { nome: t.jogos, quantidade: contarCategoria('jogo'), icone: 'gamepad', cor: '#4ADE80' },
  ];

  // ========================================
  // CONQUISTAS
  // ========================================

  const conquistas = [
    {
      nome: t.primeiroFavorito,
      descricao: t.primeiroFavoritoDesc,
      icone: 'heart',
      desbloqueada: favoritos.length >= 1,
    },
    {
      nome: t.colecionador,
      descricao: t.colecionadorDesc,
      icone: 'folder-open',
      desbloqueada: favoritos.length >= 10,
    },
    {
      nome: t.grandeColecao,
      descricao: t.grandeColecaoDesc,
      icone: 'trophy',
      desbloqueada: favoritos.length >= 25,
    },
    {
      nome: t.primeiraCritica,
      descricao: t.primeiraCriticaDesc,
      icone: 'pencil',
      desbloqueada: estatisticas.total >= 1,
    },
    {
      nome: t.criticoDedicado,
      descricao: t.criticoDedicadoDesc,
      icone: 'star',
      desbloqueada: estatisticas.total >= 5,
    },
    {
      nome: t.criticoExperiente,
      descricao: t.criticoExperienteDesc,
      icone: 'award',
      desbloqueada: estatisticas.total >= 10,
    },
  ];

  // ========================================
  // CARREGAMENTO
  // ========================================

  if (carregando) {
    return (
      <View style={[styles.carregando, { backgroundColor: cores.fundo }]}>
        <ActivityIndicator size="large" color={cores.primario} />

        <Text style={{ color: cores.texto, marginTop: 12 }}>
          {t.carregando}
        </Text>
      </View>
    );
  }

  // ========================================
  // RENDERIZAÇÃO
  // ========================================

  return (
    <View style={[styles.container, { backgroundColor: cores.fundo }]}>
      <StatusBar
        barStyle={
          cores.texto === '#FFFFFF' ? 'light-content' : 'dark-content'
        }
      />

      {/* MODAL DE CONFIRMAÇÃO DE SAÍDA */}

      <Modal
        visible={mostrarConfirmacaoSaida}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!saindo) {
            setMostrarConfirmacaoSaida(false);
          }
        }}
      >
        <View style={styles.fundoModalSaida}>
          <View
            style={[
              styles.cartaoModalSaida,
              {
                backgroundColor: cores.superficie,
                borderColor: cores.borda,
              },
            ]}
          >
            <View style={styles.iconeModalSaida}>
              <FontAwesome
                name="sign-out"
                size={30}
                color="#F87171"
              />
            </View>

            <Text
              style={[
                styles.tituloModalSaida,
                { color: cores.texto },
              ]}
            >
              {t.sairTitulo}
            </Text>

            <Text
              style={[
                styles.descricaoModalSaida,
                { color: cores.textoSecundario },
              ]}
            >
              {t.confirmarSair}
            </Text>

            <TouchableOpacity
              style={[
                styles.botaoConfirmarSaida,
                saindo && { opacity: 0.6 },
              ]}
              onPress={confirmarSaida}
              disabled={saindo}
              activeOpacity={0.8}
            >
              {saindo ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <FontAwesome
                    name="sign-out"
                    size={17}
                    color="#FFFFFF"
                  />

                  <Text style={styles.textoConfirmarSaida}>
                    {t.sair.toUpperCase()}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.botaoCancelarSaida,
                { borderColor: cores.borda },
              ]}
              onPress={() => setMostrarConfirmacaoSaida(false)}
              disabled={saindo}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.textoCancelarSaida,
                  { color: cores.texto },
                ]}
              >
                {t.cancelar}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.conteudo}
      >
        {/* CABEÇALHO */}

        <View style={styles.cabecalho}>
          <View>
            <Text style={[styles.titulo, { color: cores.texto }]}>
              {t.titulo}
            </Text>

            <Text style={[styles.subtitulo, { color: cores.textoSecundario }]}>
              {t.subtitulo}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.iconeCabecalho,
              { backgroundColor: cores.cartao },
            ]}
            onPress={() => router.push('/configuracoes' as any)}
            activeOpacity={0.7}
          >
            <FontAwesome
              name="cog"
              size={23}
              color={cores.primario}
            />
          </TouchableOpacity>
        </View>

        {usuario ? (
          <>
            {/* PERFIL */}

            <View
              style={[
                styles.cartaoPerfil,
                { backgroundColor: cores.cartao, borderColor: cores.borda },
              ]}
            >
              <View
                style={[
                  styles.avatarContainer,
                  { backgroundColor: avatarAtual?.cor || cores.primario },
                ]}
              >
                {avatarAtual ? (
                  <Text style={styles.emojiPerfil}>{avatarAtual.emoji}</Text>
                ) : usuario.foto && !erroFoto ? (
                  <Image
                    source={{ uri: usuario.foto }}
                    style={styles.avatarImagem}
                    resizeMode="cover"
                    onError={() => setErroFoto(true)}
                  />
                ) : (
                  <Text style={styles.iniciais}>
                    {obterIniciais(usuario.nome)}
                  </Text>
                )}
              </View>

              <Text style={[styles.nome, { color: cores.texto }]}>
                {usuario.nome}
              </Text>

              <Text style={[styles.email, { color: cores.textoSecundario }]}>
                {usuario.email}
              </Text>

              <View style={styles.etiqueta}>
                <FontAwesome name="check-circle" size={13} color={cores.sucesso} />

                <Text style={[styles.textoEtiqueta, { color: cores.sucesso }]}>
                  {t.contaCadastrada}
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.botaoEditar, { backgroundColor: cores.primario }]}
                onPress={() => router.push('/editarPerfil' as any)}
                activeOpacity={0.8}
              >
                <FontAwesome name="pencil" size={16} color="#FFFFFF" />

                <Text style={styles.textoBotaoEditar}>
                  {t.editarPerfil}
                </Text>
              </TouchableOpacity>
            </View>

           

            {/* VISÃO GERAL */}

            <Text style={[styles.tituloSecao, { color: cores.texto }]}>
              {t.visaoGeral}
            </Text>

            <View style={styles.gradeResumo}>
              <View style={[styles.cartaoResumo, { backgroundColor: cores.cartao, borderColor: cores.borda }]}>
                <FontAwesome name="heart" size={20} color="#F472B6" />

                <Text style={[styles.numeroResumo, { color: cores.texto }]}>
                  {favoritos.length}
                </Text>

                <Text style={[styles.labelResumo, { color: cores.textoSecundario }]}>
                  {t.favoritos}
                </Text>
              </View>

              <View style={[styles.cartaoResumo, { backgroundColor: cores.cartao, borderColor: cores.borda }]}>
                <FontAwesome name="pencil" size={20} color="#60A5FA" />

                <Text style={[styles.numeroResumo, { color: cores.texto }]}>
                  {carregandoResenhas ? '...' : estatisticas.total}
                </Text>

                <Text style={[styles.labelResumo, { color: cores.textoSecundario }]}>
                  {t.resenhas}
                </Text>
              </View>

              <View style={[styles.cartaoResumo, { backgroundColor: cores.cartao, borderColor: cores.borda }]}>
                <FontAwesome name="star" size={20} color="#FBBF24" />

                <Text style={[styles.numeroResumo, { color: cores.texto }]}>
                  {carregandoResenhas ? '...' : estatisticas.media.toFixed(1)}
                </Text>

                <Text style={[styles.labelResumo, { color: cores.textoSecundario }]}>
                  {t.mediaNotas}
                </Text>
              </View>
            </View>

            {/* MINHA COLEÇÃO */}

            <Text style={[styles.tituloSecao, { color: cores.texto }]}>
              {t.minhaColecao}
            </Text>

            <View style={[styles.cartaoColecao, { backgroundColor: cores.cartao, borderColor: cores.borda }]}>
              {categorias.map((categoria, index) => (
                <View
                  key={categoria.nome}
                  style={[
                    styles.linhaCategoria,
                    index !== categorias.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: cores.borda,
                    },
                  ]}
                >
                  <View style={styles.ladoCategoria}>
                    <View style={[styles.iconeCategoria, { backgroundColor: `${categoria.cor}20` }]}>
                      <FontAwesome
                        name={categoria.icone as any}
                        size={17}
                        color={categoria.cor}
                      />
                    </View>

                    <Text style={[styles.nomeCategoria, { color: cores.texto }]}>
                      {categoria.nome}
                    </Text>
                  </View>

                  <Text style={[styles.quantidadeCategoria, { color: cores.primario }]}>
                    {categoria.quantidade}
                  </Text>
                </View>
              ))}
            </View>

            {/* RESENHAS RECENTES */}

            <View style={styles.cabecalhoSecao}>
              <Text style={[styles.tituloSecao, { color: cores.texto }]}>
                {t.resenhasRecentes}
              </Text>

              <FontAwesome name="commenting" size={18} color={cores.primario} />
            </View>

            <View style={[styles.cartaoResenhas, { backgroundColor: cores.cartao, borderColor: cores.borda }]}>
              {carregandoResenhas ? (
                <View style={styles.carregandoResenhas}>
                  <ActivityIndicator color={cores.primario} />

                  <Text style={{ color: cores.textoSecundario, fontSize: 12 }}>
                    {t.carregandoAvaliacoes}
                  </Text>
                </View>
              ) : resenhasDetalhadas.length > 0 ? (
                resenhasDetalhadas.map((resenha, index) => (
                  <TouchableOpacity
                    key={resenha.id}
                    style={[
                      styles.itemResenha,
                      index !== resenhasDetalhadas.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: cores.borda,
                      },
                    ]}
                    onPress={() => abrirDetalhesResenha(resenha)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.linhaConteudoResenha}>
                      {resenha.imagem ? (
                        <Image
                          source={{ uri: resenha.imagem }}
                          style={styles.capaResenha}
                          resizeMode="cover"
                        />
                      ) : (
                        <View
                          style={[
                            styles.capaResenha,
                            styles.capaSemImagem,
                            { backgroundColor: cores.primarioClaro },
                          ]}
                        >
                          <Text style={styles.emojiCapa}>
                            {obterEmoji(resenha.tipo_conteudo)}
                          </Text>
                        </View>
                      )}

                      <View style={styles.informacoesResenha}>
                        <Text
                          style={[styles.tituloConteudoResenha, { color: cores.texto }]}
                          numberOfLines={2}
                        >
                          {resenha.titulo}
                        </Text>

                        <View style={styles.topoResenha}>
                          <View style={styles.tipoResenha}>
                            <Text style={[styles.tipoResenhaTexto, { color: cores.primario }]}>
                              {nomeTipo(resenha.tipo_conteudo)}
                            </Text>
                          </View>

                          <View style={styles.notaResenha}>
                            <FontAwesome name="star" size={13} color="#FBBF24" />

                            <Text style={[styles.notaResenhaTexto, { color: cores.texto }]}>
                              {Number(resenha.nota).toFixed(1)}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <FontAwesome
                        name="chevron-right"
                        size={13}
                        color={cores.textoSecundario}
                      />
                    </View>

                    <Text
                      style={[styles.comentarioResenha, { color: cores.texto }]}
                      numberOfLines={4}
                    >
                      {resenha.comentario}
                    </Text>

                    <View style={styles.rodapeResenha}>
                      <FontAwesome
                        name="calendar"
                        size={11}
                        color={cores.textoSecundario}
                      />

                      <Text style={[styles.dataResenha, { color: cores.textoSecundario }]}>
                        {formatarData(resenha.criado_em)}
                      </Text>

                      <Text style={[styles.indicacaoResenha, { color: cores.primario }]}>
                        {t.verDetalhes}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.vazioResenhas}>
                  <FontAwesome name="comment-o" size={28} color={cores.textoSecundario} />

                  <Text style={[styles.textoVazio, { color: cores.textoSecundario }]}>
                    {t.semResenhas}
                  </Text>
                </View>
              )}
            </View>

            {/* CONQUISTAS */}

            <Text style={[styles.tituloSecao, { color: cores.texto }]}>
              {t.conquistas}
            </Text>

            <View style={styles.gradeConquistas}>
              {conquistas.map((conquista) => (
                <View
                  key={conquista.nome}
                  style={[
                    styles.cartaoConquista,
                    {
                      backgroundColor: cores.cartao,
                      borderColor: conquista.desbloqueada
                        ? cores.primario
                        : cores.borda,
                      opacity: conquista.desbloqueada ? 1 : 0.55,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconeConquista,
                      {
                        backgroundColor: conquista.desbloqueada
                          ? cores.primarioClaro
                          : cores.fundo,
                      },
                    ]}
                  >
                    <FontAwesome
                      name={conquista.icone as any}
                      size={21}
                      color={
                        conquista.desbloqueada
                          ? cores.primario
                          : cores.textoSecundario
                      }
                    />
                  </View>

                  <Text style={[styles.nomeConquista, { color: cores.texto }]}>
                    {conquista.nome}
                  </Text>

                  <Text style={[styles.descricaoConquista, { color: cores.textoSecundario }]}>
                    {conquista.descricao}
                  </Text>

                  <Text
                    style={[
                      styles.statusConquista,
                      {
                        color: conquista.desbloqueada
                          ? cores.sucesso
                          : cores.textoSecundario,
                      },
                    ]}
                  >
                    {conquista.desbloqueada ? t.desbloqueada : t.bloqueada}
                  </Text>
                </View>
              ))}
            </View>

            {/* DADOS DA CONTA */}

            <Text style={[styles.tituloSecao, { color: cores.texto }]}>
              {t.dadosConta}
            </Text>

            <View style={[styles.cartaoInformacoes, { backgroundColor: cores.cartao, borderColor: cores.borda }]}>
              <View style={styles.linhaInformacao}>
                <View style={[styles.iconeInformacao, { backgroundColor: cores.primarioClaro }]}>
                  <FontAwesome name="user" size={16} color={cores.primario} />
                </View>

                <View style={styles.infoTexto}>
                  <Text style={[styles.label, { color: cores.textoSecundario }]}>
                    {t.nomeCompleto}
                  </Text>

                  <Text style={[styles.valor, { color: cores.texto }]}>
                    {usuario.nome}
                  </Text>
                </View>
              </View>

              <View style={[styles.separador, { backgroundColor: cores.borda }]} />

              <View style={styles.linhaInformacao}>
                <View style={[styles.iconeInformacao, { backgroundColor: cores.primarioClaro }]}>
                  <FontAwesome name="envelope" size={16} color={cores.primario} />
                </View>

                <View style={styles.infoTexto}>
                  <Text style={[styles.label, { color: cores.textoSecundario }]}>
                    {t.email}
                  </Text>

                  <Text style={[styles.valor, { color: cores.texto }]}>
                    {usuario.email}
                  </Text>
                </View>
              </View>

              {usuario.biografia ? (
                <>
                  <View style={[styles.separador, { backgroundColor: cores.borda }]} />

                  <View style={styles.linhaInformacao}>
                    <View style={[styles.iconeInformacao, { backgroundColor: cores.primarioClaro }]}>
                      <FontAwesome name="align-left" size={16} color={cores.primario} />
                    </View>

                    <View style={styles.infoTexto}>
                      <Text style={[styles.label, { color: cores.textoSecundario }]}>
                        {t.biografia}
                      </Text>

                      <Text style={[styles.valor, { color: cores.texto }]}>
                        {usuario.biografia}
                      </Text>
                    </View>
                  </View>
                </>
              ) : null}
            </View>

            {/* SAIR DA CONTA */}

            <TouchableOpacity
              style={[styles.botaoSair, { borderColor: cores.erro }]}
              onPress={sairDaConta}
              activeOpacity={0.8}
            >
              <FontAwesome name="sign-out" size={18} color={cores.erro} />

              <Text style={[styles.textoSair, { color: cores.erro }]}>
                {t.sairConta}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          // USUÁRIO NÃO LOGADO

          <View style={[styles.cartaoLogin, { backgroundColor: cores.cartao, borderColor: cores.borda }]}>
            <View style={[styles.avatarContainer, { backgroundColor: cores.primario }]}>
              <FontAwesome name="user" size={38} color="#FFFFFF" />
            </View>

            <Text style={[styles.nome, { color: cores.texto }]}>
              {t.bemVindo}
            </Text>

            <Text style={[styles.descricaoLogin, { color: cores.textoSecundario }]}>
              {t.descricaoLogin}
            </Text>

            <TouchableOpacity
              style={[styles.botaoEditar, { backgroundColor: cores.primario }]}
              onPress={() => router.push('/login')}
            >
              <FontAwesome name="sign-in" size={17} color="#FFFFFF" />

              <Text style={styles.textoBotaoEditar}>
                {t.entrarConta}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botaoCadastro}
              onPress={() => router.push('/cadastro')}
            >
              <Text style={{ color: cores.primario, fontWeight: 'bold' }}>
                {t.criarConta}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* RODAPÉ */}

        <Text style={[styles.rodape, { color: cores.textoSecundario }]}>
          {t.rodape}
        </Text>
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

  carregando: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  conteudo: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 40,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },

  titulo: {
    fontSize: 26,
    fontWeight: 'bold',
  },

  subtitulo: {
    fontSize: 13,
    marginTop: 5,
  },

  iconeCabecalho: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cartaoPerfil: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },

  avatarContainer: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 15,
    borderWidth: 3,
    borderColor: '#A78BFA',
  },

  emojiPerfil: {
    fontSize: 58,
  },

  avatarImagem: {
    width: '100%',
    height: '100%',
  },

  iniciais: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: 'bold',
  },

  nome: {
    fontSize: 21,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  email: {
    fontSize: 13,
    marginTop: 6,
  },

  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },

  textoEtiqueta: {
    fontSize: 12,
    fontWeight: '600',
  },

  botaoEditar: {
    width: '100%',
    height: 49,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 22,
  },

  textoBotaoEditar: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  tituloSecao: {
    fontSize: 17,
    fontWeight: 'bold',
    marginTop: 28,
    marginBottom: 13,
  },

  gradeResumo: {
    flexDirection: 'row',
    gap: 10,
  },

  cartaoResumo: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 17,
    paddingHorizontal: 8,
    alignItems: 'center',
  },

  numeroResumo: {
    fontSize: 23,
    fontWeight: 'bold',
    marginTop: 10,
  },

  labelResumo: {
    fontSize: 10,
    marginTop: 4,
    textAlign: 'center',
  },

  cartaoColecao: {
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 16,
  },

  linhaCategoria: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
  },

  ladoCategoria: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  iconeCategoria: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  nomeCategoria: {
    fontSize: 14,
    fontWeight: '600',
  },

  quantidadeCategoria: {
    fontSize: 19,
    fontWeight: 'bold',
  },

  cabecalhoSecao: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  cartaoResenhas: {
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 5,
  },

  carregandoResenhas: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 25,
    gap: 10,
  },

  itemResenha: {
    paddingVertical: 16,
  },

  linhaConteudoResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  capaResenha: {
    width: 65,
    height: 88,
    borderRadius: 10,
    backgroundColor: '#374151',
  },

  capaSemImagem: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  emojiCapa: {
    fontSize: 29,
  },

  informacoesResenha: {
    flex: 1,
    justifyContent: 'center',
    gap: 9,
  },

  tituloConteudoResenha: {
    fontSize: 14,
    fontWeight: 'bold',
    lineHeight: 19,
  },

  topoResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },

  tipoResenha: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#8B5CF620',
  },

  tipoResenhaTexto: {
    fontSize: 10,
    fontWeight: 'bold',
  },

  notaResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  notaResenhaTexto: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  comentarioResenha: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
  },

  rodapeResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 9,
  },

  dataResenha: {
    fontSize: 10,
  },

  indicacaoResenha: {
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 'auto',
  },

  vazioResenhas: {
    alignItems: 'center',
    paddingVertical: 25,
    gap: 10,
  },

  textoVazio: {
    fontSize: 12,
    textAlign: 'center',
  },

  gradeConquistas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  cartaoConquista: {
    width: '48%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    alignItems: 'center',
  },

  iconeConquista: {
    width: 45,
    height: 45,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },

  nomeConquista: {
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  descricaoConquista: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 5,
    minHeight: 27,
  },

  statusConquista: {
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 8,
  },

  cartaoInformacoes: {
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 17,
  },

  linhaInformacao: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 17,
  },

  iconeInformacao: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoTexto: {
    flex: 1,
    marginLeft: 13,
  },

  label: {
    fontSize: 11,
    marginBottom: 5,
  },

  valor: {
    fontSize: 14,
    fontWeight: '600',
  },

  separador: {
    height: 1,
    width: '100%',
  },

  botaoSair: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 25,
  },

  textoSair: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  cartaoLogin: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 25,
    alignItems: 'center',
    marginTop: 20,
  },

  descricaoLogin: {
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 12,
  },

  botaoCadastro: {
    padding: 15,
    marginTop: 5,
  },

  rodape: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 35,
  },

  // ========================================
  // MODAL DE CONFIRMAÇÃO DE SAÍDA
  // ========================================

  fundoModalSaida: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 25,
  },

  cartaoModalSaida: {
    width: '100%',
    borderRadius: 25,
    borderWidth: 1,
    padding: 25,
    alignItems: 'center',
  },

  iconeModalSaida: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#F8717118',
    borderWidth: 1,
    borderColor: '#F8717140',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
  },

  tituloModalSaida: {
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },

  descricaoModalSaida: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 25,
  },

  botaoConfirmarSaida: {
    width: '100%',
    height: 52,
    backgroundColor: '#DC4444',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  textoConfirmarSaida: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.7,
  },

  botaoCancelarSaida: {
    width: '100%',
    height: 50,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },

  textoCancelarSaida: {
    fontSize: 14,
    fontWeight: '700',
  },

  // ========================================
  // ACESSO ÀS MENSAGENS PRIVADAS
  // ========================================

  botaoMensagens: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 17,
    borderWidth: 1,
    padding: 16,
    marginTop: 15,
    gap: 13,
  },

  iconeMensagens: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  informacoesMensagens: {
    flex: 1,
  },

  tituloMensagens: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  descricaoMensagens: {
    fontSize: 11,
    marginTop: 5,
    lineHeight: 16,
  },
});
