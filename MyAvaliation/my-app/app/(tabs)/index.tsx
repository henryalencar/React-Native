
import React, { useEffect, useState, useCallback } from 'react';

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ImageBackground,
  Image,
  ActivityIndicator,
  Modal,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';


import YoutubePlayer from 'react-native-youtube-iframe';

import CartaoCategoria from '../../src/components/cartoes/cartaoCategoria';

import { useTema } from '../../src/contexts/temaContext';
import { useIdioma } from '../../src/contexts/idiomaContext';

import {
  tmdbApi,
  IMAGE_W500,
} from '../../src/services/api/tmdbApi';

import {
  filmesSeriesService,
  type TrailerMedia,
} from '../../src/services/api/filmesSeriesService';

import type { MediaItem } from '../../src/types/filmesSeries';
import useAvatarUsuario from '../../src/hooks/useAvatarUsuario';

// ==========================================
// CORES
// ==========================================

const ROXO = '#8B5CF6';
const FUNDO_CARD = '#171525';

// ==========================================
// TRADUÇÕES
// ==========================================

const TEXTOS = {
  pt: {
    boasVindas: 'Seu próximo universo começa aqui.',
    subtitulo: 'Filmes, séries, animes e jogos em um só lugar.',
    configuracoes: 'Abrir configurações',
    destaqueSemana: 'DESTAQUE DA SEMANA',
    preparando: 'Preparando seu destaque...',
    emDestaque: 'EM DESTAQUE',
    verDetalhes: 'Ver detalhes',
    descobrirConteudo: 'Descubra mais sobre este conteúdo.',
    erroDestaque: 'Não foi possível carregar o destaque.',
    explorarConteudos: 'Explorar conteúdos',
    categorias: 'Explore por categoria',
    verTodos: 'Ver todos',
    filmes: 'Filmes',
    series: 'Séries',
    animes: 'Animes',
    jogos: 'Jogos',
    emAlta: 'Em alta agora',
    emAltaSubtitulo: 'O que está chamando atenção esta semana',
    carregando: 'Carregando conteúdos...',
    erroConteudos: 'Não foi possível carregar os conteúdos.',
    aindaNaoSabe: 'Ainda não sabe o que assistir?',
    explorarDescricao: 'Explore novos títulos e encontre seu próximo favorito.',
    rodape: 'Seu universo de entretenimento. 💜',
    filme: 'Filme',
    serie: 'Série',
    anime: 'Anime',
    conteudo: 'Conteúdo',
    trailerTitulo: 'Assista aos trailers',
    trailerSubtitulo: 'Confira os vídeos dos filmes e séries em alta',
    assistirTrailer: 'Assistir trailer',
    fecharTrailer: 'Fechar',
    carregandoTrailers: 'Buscando trailers...',
    semTrailers: 'Nenhum trailer disponível no momento.',
  },

  en: {
    boasVindas: 'Your next universe starts here.',
    subtitulo: 'Movies, TV shows, anime, and games all in one place.',
    configuracoes: 'Open settings',
    destaqueSemana: 'WEEKLY FEATURE',
    preparando: 'Preparing your featured title...',
    emDestaque: 'FEATURED',
    verDetalhes: 'View details',
    descobrirConteudo: 'Discover more about this title.',
    erroDestaque: 'Unable to load the featured title.',
    explorarConteudos: 'Explore titles',
    categorias: 'Explore by category',
    verTodos: 'See all',
    filmes: 'Movies',
    series: 'TV Shows',
    animes: 'Anime',
    jogos: 'Games',
    emAlta: 'Trending now',
    emAltaSubtitulo: 'What is getting attention this week',
    carregando: 'Loading titles...',
    erroConteudos: 'Unable to load titles.',
    aindaNaoSabe: 'Not sure what to watch yet?',
    explorarDescricao: 'Explore new titles and find your next favorite.',
    rodape: 'Your entertainment universe. 💜',
    filme: 'Movie',
    serie: 'TV Show',
    anime: 'Anime',
    conteudo: 'Content',
    trailerTitulo: 'Watch trailers',
    trailerSubtitulo: 'Check out videos from trending movies and shows',
    assistirTrailer: 'Watch trailer',
    fecharTrailer: 'Close',
    carregandoTrailers: 'Loading trailers...',
    semTrailers: 'No trailers available right now.',
  },

  es: {
    boasVindas: 'Tu próximo universo comienza aquí.',
    subtitulo: 'Películas, series, anime y juegos en un solo lugar.',
    configuracoes: 'Abrir configuración',
    destaqueSemana: 'DESTACADO DE LA SEMANA',
    preparando: 'Preparando el contenido destacado...',
    emDestaque: 'DESTACADO',
    verDetalhes: 'Ver detalles',
    descobrirConteudo: 'Descubre más sobre este contenido.',
    erroDestaque: 'No fue posible cargar el contenido destacado.',
    explorarConteudos: 'Explorar contenidos',
    categorias: 'Explora por categoría',
    verTodos: 'Ver todos',
    filmes: 'Películas',
    series: 'Series',
    animes: 'Anime',
    jogos: 'Juegos',
    emAlta: 'Tendencias ahora',
    emAltaSubtitulo: 'Lo que está llamando la atención esta semana',
    carregando: 'Cargando contenidos...',
    erroConteudos: 'No fue posible cargar los contenidos.',
    aindaNaoSabe: '¿Todavía no sabes qué ver?',
    explorarDescricao: 'Explora nuevos títulos y encuentra tu próximo favorito.',
    rodape: 'Tu universo de entretenimiento. 💜',
    filme: 'Película',
    serie: 'Serie',
    anime: 'Anime',
    conteudo: 'Contenido',
    trailerTitulo: 'Mira los tráileres',
    trailerSubtitulo: 'Descubre vídeos de películas y series populares',
    assistirTrailer: 'Ver tráiler',
    fecharTrailer: 'Cerrar',
    carregandoTrailers: 'Buscando tráileres...',
    semTrailers: 'No hay tráileres disponibles por ahora.',
  },
};

// ==========================================
// TIPOS
// ==========================================

type TrailerCard = {
  conteudo: MediaItem;
  trailer: TrailerMedia;
};

type ModoVisualizacao = 'filmes' | 'trailers';

// ==========================================
// AVATARES
// ==========================================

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
// TELA INICIAL
// ==========================================

export default function Inicio() {
  const { tema, cores } = useTema();
  const { idioma } = useIdioma();

  const t = TEXTOS[idioma] || TEXTOS.pt;

  const [conteudos, setConteudos] = useState<MediaItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  const [indiceDestaque, setIndiceDestaque] = useState(0);

  const { usuario, avatarPersonalizado, atualizar: atualizarAvatar } =
    useAvatarUsuario(false);

  const fotoPerfil = usuario?.foto || null;
  const avatarPerfil = AVATARES.find(
    (item) => item.id === avatarPersonalizado
  ) || null;

  // ========================================
  // ESTADOS DOS TRAILERS
  // ========================================

  const [trailersHome, setTrailersHome] = useState<TrailerCard[]>([]);

  const [carregandoTrailers, setCarregandoTrailers] = useState(false);

  const [trailerSelecionado, setTrailerSelecionado] =
    useState<TrailerCard | null>(null);

  const [modoVisualizacao, setModoVisualizacao] =
    useState<ModoVisualizacao>('filmes');

  // ========================================
  // ATUALIZAR FOTO E AVATAR AO ABRIR A HOME
  // ========================================

  useFocusEffect(
    useCallback(() => {
      atualizarAvatar();
    }, [atualizarAvatar])
  );

  // ========================================
  // CARREGAR CONTEÚDOS DO TMDB
  // ========================================


  useEffect(() => {
    let ativo = true;

    async function carregarConteudos() {
      try {
        setCarregando(true);
        setErro(false);

        // Busca os conteúdos no idioma selecionado
        const dados = await tmdbApi.getTrendingAll(idioma);

        if (ativo) {
          setConteudos(dados);
          setIndiceDestaque(0);
        }
      } catch (error) {
        console.error('Erro ao carregar Home:', error);

        if (ativo) {
          setErro(true);
          setConteudos([]);
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarConteudos();

    return () => {
      ativo = false;
    };
  }, [idioma]);


  // ========================================
  // CARREGAR TRAILERS PARA A HOME
  // ========================================

  useEffect(() => {
    let ativo = true;

    async function carregarTrailersHome() {
      if (conteudos.length === 0) {
        setTrailersHome([]);
        return;
      }

      try {
        setCarregandoTrailers(true);

        const candidatos = conteudos
          .filter(
            (item) =>
              item.mediaType === 'movie' ||
              item.mediaType === 'tv' ||
              item.mediaType === 'anime'
          )
          .slice(0, 10);

        const resultados = await Promise.all(
          candidatos.map(async (item) => {
            try {
              const tipo: 'movie' | 'tv' =
                item.mediaType === 'movie' ? 'movie' : 'tv';

              const videos = await filmesSeriesService.getTrailers(
                item.id,
                tipo,
                idioma
              );

              if (!videos || videos.length === 0) {
                return null;
              }

              const trailer =
                videos.find(
                  (video) =>
                    video.tipo.toLowerCase() === 'trailer' &&
                    video.oficial
                ) ||
                videos.find(
                  (video) =>
                    video.tipo.toLowerCase() === 'trailer'
                ) ||
                videos[0];

              if (!trailer || !trailer.chave) {
                return null;
              }

              return {
                conteudo: item,
                trailer,
              };
            } catch (error) {
              console.log(
                `Erro ao buscar trailer de ${item.title}:`,
                error
              );

              return null;
            }
          })
        );

        if (ativo) {
          setTrailersHome(
            resultados.filter(
              (item): item is TrailerCard => item !== null
            )
          );
        }
      } catch (error) {
        console.error('Erro ao carregar trailers da Home:', error);

        if (ativo) {
          setTrailersHome([]);
        }
      } finally {
        if (ativo) {
          setCarregandoTrailers(false);
        }
      }
    }

    carregarTrailersHome();

    return () => {
      ativo = false;
    };
  }, [conteudos, idioma]);

  // ========================================
  // LISTA DE DESTAQUES
  // ========================================

  const listaDestaques = conteudos
    .filter((item) => item.backdropPath || item.posterPath)
    .slice(0, 5);

  const destaque =
    listaDestaques[indiceDestaque] || conteudos[0];

  const demaisConteudos = destaque
    ? conteudos.filter((item) => item.id !== destaque.id)
    : conteudos;

  // ========================================
  // TROCAR DESTAQUE AUTOMATICAMENTE
  // ========================================

  useEffect(() => {
    if (listaDestaques.length <= 1) {
      return;
    }

    const intervalo = setInterval(() => {
      setIndiceDestaque((anterior) =>
        (anterior + 1) % listaDestaques.length
      );
    }, 5000);

    return () => clearInterval(intervalo);
  }, [listaDestaques.length]);

  // ========================================
  // CONVERTER CATEGORIA
  // ========================================

  function obterCategoria(tipo: string) {
    if (tipo === 'movie') return t.filme;
    if (tipo === 'tv') return t.serie;
    if (tipo === 'anime') return t.anime;

    return t.conteudo;
  }

  // ========================================
  // ABRIR DETALHES
  // ========================================

  function abrirDetalhes(item: MediaItem) {
    const imagem = item.posterPath
      ? `${IMAGE_W500}${item.posterPath}`
      : item.backdropPath
      ? `${IMAGE_W500}${item.backdropPath}`
      : '';

    router.push({
      pathname: '/detalhes/[id]',
      params: {
        id: String(item.id),
        titulo: item.title,
        categoria: obterCategoria(item.mediaType),
        tipoConteudo: item.mediaType,
        nota: item.voteAverage.toFixed(1),
        descricao: item.overview || '',
        imagem,
        posterPath: item.posterPath || '',
        backdropPath: item.backdropPath || '',
      },
    });
  }

  // ========================================
  // ABRIR EXPLORAR
  // ========================================

  function abrirExplorar(categoria: string = 'todos') {
    router.push({
      pathname: '/(tabs)/explorar',
      params: {
        categoria,
      },
    });
  }

  // ========================================
  // ABRIR PERFIL
  // ========================================

  function abrirPerfil() {
    router.push('/(tabs)/perfil');
  }

  // ========================================
  // ABRIR CONFIGURAÇÕES
  // ========================================

  function abrirConfiguracoes() {
    router.push('/configuracoes' as any);
  }

  // ========================================
  // TROCAR DESTAQUE MANUALMENTE
  // ========================================

  function selecionarDestaque(indice: number) {
    setIndiceDestaque(indice);
  }

  // ========================================
  // FECHAR PLAYER
  // ========================================

  function fecharTrailer() {
    setTrailerSelecionado(null);
  }

  // ========================================
  // RENDERIZAÇÃO
  // ========================================

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
    >
      {/* PLAYER DO TRAILER */}

      <Modal
        visible={trailerSelecionado !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={fecharTrailer}
      >
        <View style={styles.fundoModalTrailer}>
          <View
            style={[
              styles.conteudoModalTrailer,
              { backgroundColor: cores.cartao },
            ]}
          >
            <View style={styles.cabecalhoModalTrailer}>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.tituloModalTrailer,
                    { color: cores.texto },
                  ]}
                  numberOfLines={2}
                >
                  {trailerSelecionado?.conteudo.title}
                </Text>

                <Text
                  style={[
                    styles.subtituloModalTrailer,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.trailerTitulo}
                </Text>
              </View>

              <TouchableOpacity
                onPress={fecharTrailer}
                style={styles.fecharModalTrailer}
                accessibilityRole="button"
                accessibilityLabel={t.fecharTrailer}
              >
                <FontAwesome
                  name="times"
                  size={20}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </View>

            {trailerSelecionado && (
              <YoutubePlayer
                height={220}
                play={true}
                videoId={trailerSelecionado.trailer.chave}
              />
            )}

            <TouchableOpacity
              style={styles.botaoFecharTrailer}
              onPress={fecharTrailer}
              activeOpacity={0.8}
            >
              <Text style={styles.textoFecharTrailer}>
                {t.fecharTrailer}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <StatusBar
        barStyle={
          tema === 'escuro'
            ? 'light-content'
            : 'dark-content'
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.conteudo}
      >
        {/* CABEÇALHO */}

        <View style={styles.cabecalho}>
          <View style={styles.informacoesCabecalho}>
            <Text style={styles.marca}>
              MY ENTERTAINMENT
            </Text>

            <Text
              style={[
                styles.boasVindas,
                { color: cores.texto },
              ]}
            >
              {t.boasVindas}
            </Text>

            <Text
              style={[
                styles.subtitulo,
                { color: cores.textoSecundario },
              ]}
            >
              {t.subtitulo}
            </Text>
          </View>

          <View style={styles.acoesCabecalho}>
            <TouchableOpacity
              style={[
                styles.botaoPerfil,
                { backgroundColor: cores.superficie },
              ]}
              onPress={abrirPerfil}
              activeOpacity={0.8}
            >
              {avatarPerfil ? (
                <View
                  style={[
                    styles.avatarPerfilHome,
                    { backgroundColor: avatarPerfil.cor },
                  ]}
                >
                  <Text style={styles.emojiPerfilHome}>
                    {avatarPerfil.emoji}
                  </Text>
                </View>
              ) : fotoPerfil ? (
                <Image
                  source={{ uri: fotoPerfil }}
                  style={styles.fotoPerfilHome}
                />
              ) : (
                <FontAwesome
                  name="user-o"
                  size={19}
                  color={cores.texto}
                />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.botaoConfiguracoes,
                { backgroundColor: cores.superficie },
              ]}
              onPress={abrirConfiguracoes}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={t.configuracoes}
            >
              <FontAwesome
                name="cog"
                size={21}
                color={cores.primario}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* DESTAQUE PRINCIPAL */}

        <View style={styles.secaoDestaque}>
          <View style={styles.tituloSecao}>
            <View style={styles.linhaTitulo}>
              <View style={styles.indicadorTitulo} />

              <Text
                style={[
                  styles.titulo,
                  { color: cores.texto },
                ]}
              >
                {t.destaqueSemana}
              </Text>
            </View>
          </View>

          {carregando ? (
            <View style={styles.carregandoDestaque}>
              <ActivityIndicator
                size="large"
                color={ROXO}
              />

              <Text style={styles.textoCarregando}>
                {t.preparando}
              </Text>
            </View>
          ) : destaque ? (
            <>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => abrirDetalhes(destaque)}
              >
                <ImageBackground
                  source={
                    destaque.backdropPath
                      ? {
                          uri: `${IMAGE_W500}${destaque.backdropPath}`,
                        }
                      : destaque.posterPath
                      ? {
                          uri: `${IMAGE_W500}${destaque.posterPath}`,
                        }
                      : undefined
                  }
                  style={styles.banner}
                  imageStyle={styles.imagemBanner}
                >
                  <View style={styles.sombraBanner}>
                    <View style={styles.etiquetaDestaque}>
                      <FontAwesome
                        name="fire"
                        size={11}
                        color="#FFFFFF"
                      />

                      <Text style={styles.textoEtiqueta}>
                        {t.emDestaque}
                      </Text>
                    </View>

                    <View style={styles.informacoesBanner}>
                      <Text style={styles.categoriaBanner}>
                        {obterCategoria(
                          destaque.mediaType
                        ).toUpperCase()}
                      </Text>

                      <Text
                        style={styles.tituloBanner}
                        numberOfLines={2}
                      >
                        {destaque.title}
                      </Text>

                      <Text
                        style={styles.descricaoBanner}
                        numberOfLines={2}
                      >
                        {destaque.overview ||
                          t.descobrirConteudo}
                      </Text>

                      <View style={styles.rodapeBanner}>
                        <View style={styles.notaBanner}>
                          <FontAwesome
                            name="star"
                            size={13}
                            color="#FBBF24"
                          />

                          <Text style={styles.textoNotaBanner}>
                            {destaque.voteAverage.toFixed(1)}
                          </Text>
                        </View>

                        <View style={styles.botaoAssistir}>
                          <FontAwesome
                            name="play"
                            size={11}
                            color="#FFFFFF"
                          />

                          <Text style={styles.textoBotaoAssistir}>
                            {t.verDetalhes}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </ImageBackground>
              </TouchableOpacity>

              <View style={styles.indicadores}>
                {listaDestaques.map((item, index) => (
                  <TouchableOpacity
                    key={`${item.mediaType}-${item.id}`}
                    onPress={() =>
                      selecionarDestaque(index)
                    }
                    style={[
                      styles.indicador,
                      {
                        backgroundColor:
                          indiceDestaque === index
                            ? ROXO
                            : cores.borda,
                        width:
                          indiceDestaque === index
                            ? 25
                            : 7,
                      },
                    ]}
                  />
                ))}
              </View>
            </>
          ) : (
            <View style={styles.erroDestaque}>
              <FontAwesome
                name="image"
                size={30}
                color="#A1A1AA"
              />

              <Text style={styles.textoErro}>
                {t.erroDestaque}
              </Text>

              <TouchableOpacity onPress={() => abrirExplorar()}>
                <Text style={styles.tentarNovamente}>
                  {t.explorarConteudos}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* CATEGORIAS */}

        <View style={styles.secao}>
          <View style={styles.tituloSecao}>
            <Text
              style={[
                styles.titulo,
                { color: cores.texto },
              ]}
            >
              {t.categorias}
            </Text>

            <TouchableOpacity onPress={() => abrirExplorar()}>
              <Text style={styles.verTodos}>
                {t.verTodos}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.listaCategorias}
          >
            <CartaoCategoria
              nome={t.filmes}
              icone="film"
              onPress={() => abrirExplorar('filmes')}
            />

            <CartaoCategoria
              nome={t.series}
              icone="tv"
              onPress={() => abrirExplorar('series')}
            />

            <CartaoCategoria
              nome={t.animes}
              icone="film"
              onPress={() => abrirExplorar('animes')}
            />

            <CartaoCategoria
              nome={t.jogos}
              icone="gamepad"
              onPress={() => abrirExplorar('jogos')}
            />
          </ScrollView>
        </View>

        {/* EM ALTA: FILMES OU TRAILERS */}

        <View style={styles.secao}>
          <View style={styles.tituloSecao}>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.titulo,
                  { color: cores.texto },
                ]}
              >
                {t.emAlta}
              </Text>

              <Text
                style={[
                  styles.subtituloSecao,
                  { color: cores.textoSecundario },
                ]}
              >
                {modoVisualizacao === 'filmes'
                  ? t.emAltaSubtitulo
                  : t.trailerSubtitulo}
              </Text>
            </View>

            <TouchableOpacity onPress={() => abrirExplorar()}>
              <Text style={styles.verTodos}>
                {t.verTodos}
              </Text>
            </TouchableOpacity>
          </View>

          {/* BOTÕES PARA ALTERNAR A VISUALIZAÇÃO */}

          <View
            style={[
              styles.containerAlternancia,
              {
                backgroundColor: cores.superficie,
                borderColor: cores.borda,
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setModoVisualizacao('filmes')}
              style={[
                styles.botaoAlternancia,
                modoVisualizacao === 'filmes' &&
                  styles.botaoAlternanciaAtivo,
              ]}
            >
              <FontAwesome
                name="film"
                size={15}
                color={
                  modoVisualizacao === 'filmes'
                    ? '#FFFFFF'
                    : cores.textoSecundario
                }
              />

              <Text
                style={[
                  styles.textoAlternancia,
                  {
                    color:
                      modoVisualizacao === 'filmes'
                        ? '#FFFFFF'
                        : cores.textoSecundario,
                  },
                ]}
              >
                {t.filmes}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setModoVisualizacao('trailers')}
              style={[
                styles.botaoAlternancia,
                modoVisualizacao === 'trailers' &&
                  styles.botaoAlternanciaAtivo,
              ]}
            >
              <FontAwesome
                name="play-circle"
                size={16}
                color={
                  modoVisualizacao === 'trailers'
                    ? '#FFFFFF'
                    : cores.textoSecundario
                }
              />

              <Text
                style={[
                  styles.textoAlternancia,
                  {
                    color:
                      modoVisualizacao === 'trailers'
                        ? '#FFFFFF'
                        : cores.textoSecundario,
                  },
                ]}
              >
                Trailers
              </Text>
            </TouchableOpacity>
          </View>

          {/* MODO FILMES */}

          {modoVisualizacao === 'filmes' ? (
            carregando ? (
              <View style={styles.carregandoLista}>
                <ActivityIndicator
                  size="small"
                  color={ROXO}
                />

                <Text
                  style={[
                    styles.textoCarregando,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.carregando}
                </Text>
              </View>
            ) : erro ? (
              <View style={styles.mensagemErro}>
                <Text
                  style={[
                    styles.textoErroLista,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.erroConteudos}
                </Text>

                <TouchableOpacity onPress={() => abrirExplorar()}>
                  <Text style={styles.tentarNovamente}>
                    {t.explorarConteudos}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.listaConteudos}
              >
                {demaisConteudos.slice(0, 10).map(
                  (item, index) => (
                    <TouchableOpacity
                      key={`${item.mediaType}-${item.id}`}
                      style={styles.cartaoConteudo}
                      activeOpacity={0.85}
                      onPress={() => abrirDetalhes(item)}
                    >
                      <View style={styles.containerPoster}>
                        {item.posterPath ? (
                          <Image
                            source={{
                              uri: `${IMAGE_W500}${item.posterPath}`,
                            }}
                            style={styles.poster}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.posterVazio}>
                            <FontAwesome
                              name="film"
                              size={30}
                              color="#A1A1AA"
                            />
                          </View>
                        )}

                        <View style={styles.numeroRanking}>
                          <Text style={styles.textoRanking}>
                            {index + 1}
                          </Text>
                        </View>

                        <View style={styles.notaPoster}>
                          <FontAwesome
                            name="star"
                            size={10}
                            color="#FBBF24"
                          />

                          <Text style={styles.textoNotaPoster}>
                            {item.voteAverage.toFixed(1)}
                          </Text>
                        </View>
                      </View>

                      <Text
                        style={[
                          styles.nomeConteudo,
                          { color: cores.texto },
                        ]}
                        numberOfLines={2}
                      >
                        {item.title}
                      </Text>

                      <Text
                        style={[
                          styles.tipoConteudo,
                          { color: cores.textoSecundario },
                        ]}
                      >
                        {obterCategoria(item.mediaType)}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </ScrollView>
            )
          ) : (
            /* MODO TRAILERS */

            carregandoTrailers ? (
              <View style={styles.carregandoLista}>
                <ActivityIndicator
                  size="small"
                  color={ROXO}
                />

                <Text
                  style={[
                    styles.textoCarregando,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.carregandoTrailers}
                </Text>
              </View>
            ) : trailersHome.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.listaTrailers}
              >
                {trailersHome.map((item) => {
                  // Miniatura real do vídeo no YouTube.
                  const miniaturaYoutube =
                    `https://img.youtube.com/vi/${item.trailer.chave}/hqdefault.jpg`;

                  return (
                    <View
                      key={`${item.conteudo.mediaType}-${item.conteudo.id}`}
                      style={[
                        styles.cartaoTrailer,
                        {
                          backgroundColor: cores.cartao,
                          borderColor: cores.borda,
                        },
                      ]}
                    >
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => setTrailerSelecionado(item)}
                        style={styles.imagemTrailerContainer}
                      >
                        <ImageBackground
                          source={{ uri: miniaturaYoutube }}
                          style={styles.imagemTrailer}
                          imageStyle={styles.imagemTrailerBorda}
                          resizeMode="cover"
                        >
                          <View style={styles.sombraTrailer}>
                            <View style={styles.botaoPlayTrailer}>
                              <FontAwesome
                                name="play"
                                size={19}
                                color="#FFFFFF"
                              />
                            </View>

                            <View style={styles.etiquetaYoutube}>
                              <FontAwesome
                                name="youtube-play"
                                size={13}
                                color="#FFFFFF"
                              />

                              <Text style={styles.textoEtiquetaYoutube}>
                                YOUTUBE
                              </Text>
                            </View>
                          </View>
                        </ImageBackground>
                      </TouchableOpacity>

                      <View style={styles.informacoesTrailer}>
                        <Text
                          style={[
                            styles.nomeTrailer,
                            { color: cores.texto },
                          ]}
                          numberOfLines={2}
                        >
                          {item.conteudo.title}
                        </Text>

                        <Text
                          style={[
                            styles.tipoTrailer,
                            { color: cores.textoSecundario },
                          ]}
                        >
                          {obterCategoria(item.conteudo.mediaType)}
                        </Text>

                        <TouchableOpacity
                          style={styles.botaoAssistirTrailer}
                          activeOpacity={0.8}
                          onPress={() => setTrailerSelecionado(item)}
                        >
                          <FontAwesome
                            name="play"
                            size={10}
                            color="#FFFFFF"
                          />

                          <Text style={styles.textoAssistirTrailer}>
                            {t.assistirTrailer}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={styles.mensagemErro}>
                <FontAwesome
                  name="youtube-play"
                  size={27}
                  color="#A1A1AA"
                />

                <Text
                  style={[
                    styles.textoErroLista,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.semTrailers}
                </Text>
              </View>
            )
          )}
        </View>

        {/* CHAMADA PARA EXPLORAR */}

        <View style={styles.secao}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => abrirExplorar()}
            style={styles.bannerExplorar}
          >
            <View style={styles.iconeExplorar}>
              <FontAwesome
                name="compass"
                size={24}
                color="#FFFFFF"
              />
            </View>

            <View style={styles.textoExplorar}>
              <Text style={styles.tituloExplorar}>
                {t.aindaNaoSabe}
              </Text>

              <Text style={styles.descricaoExplorar}>
                {t.explorarDescricao}
              </Text>
            </View>

            <FontAwesome
              name="chevron-right"
              size={15}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </View>

        {/* RODAPÉ */}

        <View style={styles.rodape}>
          <Text style={styles.logoRodape}>
            MY ENTERTAINMENT
          </Text>

          <Text
            style={[
              styles.textoRodape,
              { color: cores.textoSecundario },
            ]}
          >
            {t.rodape}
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

  conteudo: {
    paddingTop: 55,
    paddingBottom: 35,
  },

  cabecalho: {
    paddingHorizontal: 22,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },

  informacoesCabecalho: {
    flex: 1,
    paddingRight: 10,
  },

  marca: {
    color: ROXO,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2.5,
    marginBottom: 9,
  },

  boasVindas: {
    fontSize: 23,
    fontWeight: '900',
    lineHeight: 30,
  },

  subtitulo: {
    fontSize: 12,
    marginTop: 7,
    lineHeight: 18,
  },

  acoesCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  botaoPerfil: {
    width: 45,
    height: 45,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },

  botaoConfiguracoes: {
    width: 45,
    height: 45,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarPerfilHome: {
    width: 45,
    height: 45,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },

  emojiPerfilHome: {
    fontSize: 23,
  },

  fotoPerfilHome: {
    width: 45,
    height: 45,
    borderRadius: 15,
  },

  secaoDestaque: {
    marginBottom: 30,
  },

  tituloSecao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 22,
    marginBottom: 15,
  },

  linhaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  indicadorTitulo: {
    width: 4,
    height: 19,
    backgroundColor: ROXO,
    borderRadius: 5,
  },

  titulo: {
    fontSize: 18,
    fontWeight: '900',
  },

  verTodos: {
    fontSize: 12,
    color: ROXO,
    fontWeight: '800',
  },

  banner: {
    height: 290,
    marginHorizontal: 18,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#29213C',
    justifyContent: 'flex-end',
  },

  imagemBanner: {
    borderRadius: 22,
  },

  sombraBanner: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 19,
    backgroundColor: 'rgba(0,0,0,0.42)',
  },

  etiquetaDestaque: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: ROXO,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 7,
  },

  textoEtiqueta: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },

  informacoesBanner: {
    marginTop: 'auto',
  },

  categoriaBanner: {
    color: '#D8B4FE',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 7,
  },

  tituloBanner: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    marginBottom: 7,
  },

  descricaoBanner: {
    color: '#E5E5E5',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 14,
  },

  rodapeBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  notaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  textoNotaBanner: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  botaoAssistir: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ROXO,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 11,
    gap: 8,
  },

  textoBotaoAssistir: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },

  indicadores: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 13,
  },

  indicador: {
    height: 7,
    borderRadius: 10,
  },

  carregandoDestaque: {
    height: 290,
    marginHorizontal: 18,
    borderRadius: 22,
    backgroundColor: FUNDO_CARD,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },

  textoCarregando: {
    fontSize: 12,
    color: '#A1A1AA',
  },

  erroDestaque: {
    height: 220,
    marginHorizontal: 18,
    borderRadius: 22,
    backgroundColor: FUNDO_CARD,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },

  textoErro: {
    color: '#D4D4D8',
    fontSize: 12,
  },

  tentarNovamente: {
    color: '#A78BFA',
    fontWeight: 'bold',
    fontSize: 12,
  },

  secao: {
    marginTop: 28,
  },

  listaCategorias: {
    paddingHorizontal: 22,
    gap: 13,
  },

  subtituloSecao: {
    fontSize: 11,
    marginTop: 5,
  },

  carregandoLista: {
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },

  mensagemErro: {
    paddingHorizontal: 22,
    paddingVertical: 25,
    alignItems: 'center',
    gap: 12,
  },

  textoErroLista: {
    fontSize: 12,
  },

  listaConteudos: {
    paddingHorizontal: 22,
    gap: 15,
  },

  cartaoConteudo: {
    width: 132,
  },

  containerPoster: {
    width: 132,
    height: 190,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: FUNDO_CARD,
    position: 'relative',
  },

  poster: {
    width: '100%',
    height: '100%',
  },

  posterVazio: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  numeroRanking: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 25,
    height: 25,
    borderRadius: 8,
    backgroundColor: ROXO,
    justifyContent: 'center',
    alignItems: 'center',
  },

  textoRanking: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },

  notaPoster: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 7,
    gap: 4,
  },

  textoNotaPoster: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },

  nomeConteudo: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 9,
    lineHeight: 17,
  },

  tipoConteudo: {
    fontSize: 10,
    marginTop: 4,
  },

  // ========================================
  // BOTÕES FILMES / TRAILERS
  // ========================================

  containerAlternancia: {
    flexDirection: 'row',
    marginHorizontal: 22,
    marginBottom: 18,
    padding: 4,
    borderRadius: 13,
    borderWidth: 1,
    gap: 5,
  },

  botaoAlternancia: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },

  botaoAlternanciaAtivo: {
    backgroundColor: ROXO,
  },

  textoAlternancia: {
    fontSize: 12,
    fontWeight: '900',
  },

  // ========================================
  // CARDS DOS TRAILERS
  // ========================================

  listaTrailers: {
    paddingHorizontal: 22,
    gap: 14,
  },

  cartaoTrailer: {
    width: 235,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
  },

  imagemTrailerContainer: {
    width: '100%',
    height: 132,
    overflow: 'hidden',
    backgroundColor: FUNDO_CARD,
  },

  imagemTrailer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },

  imagemTrailerBorda: {
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
  },

  sombraTrailer: {
    flex: 1,
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.30)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  botaoPlayTrailer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ROXO,
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 3,
  },

  etiquetaYoutube: {
    position: 'absolute',
    bottom: 9,
    right: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },

  textoEtiquetaYoutube: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.7,
  },

  informacoesTrailer: {
    padding: 12,
  },

  nomeTrailer: {
    fontSize: 13,
    fontWeight: '900',
    minHeight: 34,
    lineHeight: 17,
  },

  tipoTrailer: {
    fontSize: 10,
    marginTop: 5,
  },

  botaoAssistirTrailer: {
    backgroundColor: ROXO,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },

  textoAssistirTrailer: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },

  // ========================================
  // BANNER EXPLORAR
  // ========================================

  bannerExplorar: {
    marginHorizontal: 18,
    padding: 17,
    borderRadius: 19,
    backgroundColor: '#35215D',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  iconeExplorar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: ROXO,
    justifyContent: 'center',
    alignItems: 'center',
  },

  textoExplorar: {
    flex: 1,
  },

  tituloExplorar: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },

  descricaoExplorar: {
    color: '#D8D0E8',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 5,
  },

  // ========================================
  // RODAPÉ
  // ========================================

  rodape: {
    alignItems: 'center',
    marginTop: 35,
  },

  logoRodape: {
    color: ROXO,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
  },

  textoRodape: {
    fontSize: 11,
    marginTop: 7,
  },

  // ========================================
  // MODAL DO TRAILER
  // ========================================

  fundoModalTrailer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },

  conteudoModalTrailer: {
    width: '100%',
    borderRadius: 19,
    padding: 14,
    overflow: 'hidden',
  },

  cabecalhoModalTrailer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 12,
  },

  tituloModalTrailer: {
    fontSize: 16,
    fontWeight: '900',
  },

  subtituloModalTrailer: {
    fontSize: 11,
    marginTop: 5,
  },

  fecharModalTrailer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: ROXO,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botaoFecharTrailer: {
    backgroundColor: ROXO,
    borderRadius: 11,
    padding: 13,
    alignItems: 'center',
    marginTop: 12,
  },

  textoFecharTrailer: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
});
