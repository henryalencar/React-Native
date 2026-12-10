
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  ScrollView,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import { useTema } from '../../src/contexts/temaContext';
import { useIdioma } from '../../src/contexts/idiomaContext';
import useDebounce from '../../src/hooks/useDebounce';
import useFiltros from '../../src/hooks/useFiltros';

import {
  listarJogos,
  pesquisarJogos,
} from '../../src/services/api/jogosService';

import { filmesSeriesService } from '../../src/services/api/filmesSeriesService';
import { tmdbApi } from '../../src/services/api/tmdbApi';

import type { Idioma } from '../../src/traducoes/idiomas';
import type { Jogo } from '../../src/types/jogo';
import type { MediaItem } from '../../src/types/filmesSeries';

// ==========================================
// TIPOS
// ==========================================

type CategoriaExplorar =
  | 'todos'
  | 'filmes'
  | 'series'
  | 'animes'
  | 'jogos';

type ModoGenero = 'todos' | 'qualquer';

interface Conteudo {
  id: string;
  titulo: string;
  categoria: string;
  nota: string;
  emoji: string;
  cor: string;
  tipo: CategoriaExplorar;
  imagem: string;
  descricao: string;
  dataLancamento: string;
  mediaType?: 'movie' | 'tv' | 'anime';

  genero?: string;
  genreIds?: number[];

  plataforma?: string;
  desenvolvedora?: string;
  publicadora?: string;
  urlJogo?: string;
  urlPerfil?: string;
}

interface OpcaoGenero {
  id: string;
  nome: string;
  tipo: 'tmdb' | 'jogo';
}

// ==========================================
// TRADUÇÕES
// ==========================================

const TEXTOS = {
  pt: {
    explorar: 'Explorar',
    subtitulo: 'Descubra algo novo para assistir ou jogar.',
    pesquisar: 'Pesquisar filmes, séries, animes e jogos...',
    categorias: 'Categorias',
    todos: 'Todos',
    filmes: 'Filmes',
    series: 'Séries',
    animes: 'Animes',
    jogos: 'Jogos',
    filme: 'Filme',
    serie: 'Série',
    anime: 'Anime',
    jogo: 'Jogo',

    filtros: 'Filtros avançados',
    subtituloFiltros: 'Escolha os gêneros que deseja encontrar',
    combinar: 'Como combinar os gêneros?',
    qualquer: 'Qualquer um',
    todosGeneros: 'Todos',
    descricaoTodos: 'O conteúdo precisa ter todos os gêneros selecionados.',
    descricaoQualquer: 'O conteúdo pode ter qualquer um dos gêneros selecionados.',
    generos: 'Gêneros disponíveis',
    opcoes: 'opções',
    incluir: 'Incluir',
    excluir: 'Excluir',
    limpar: 'Limpar filtros',

    resultados: 'Resultados da pesquisa',
    todosConteudos: 'Todos os conteúdos',

    emAlta: 'Em alta 🔥',
    filmesAlta: 'Filmes em alta 🔥',
    seriesAlta: 'Séries em alta 🔥',
    animesAlta: 'Animes em alta 🔥',
    jogosAlta: 'Jogos em destaque 🔥',

    filmesPopulares: 'Filmes populares para você descobrir',
    seriesPopulares: 'Séries populares para você acompanhar',
    animesPopulares: 'Animes para entrar na sua lista',
    jogosPopulares: 'Jogos para conhecer e experimentar',
    populares: 'Os conteúdos populares desta semana',

    carregando: 'Carregando...',
    carregandoDestaques: 'Carregando destaques...',
    carregandoConteudos: 'Carregando conteúdos...',

    erroDestaques: 'Não foi possível carregar os destaques.',
    erroConteudos: 'Não foi possível carregar os conteúdos. Verifique sua conexão com as APIs.',
    tentar: 'Tentar novamente',

    nenhumDestaque: 'Nenhum destaque disponível no momento.',
    carregarDestaques: 'Carregar mais 10 destaques',
    carregarMais: 'Carregar mais 10',
    fimLista: 'Você chegou ao fim da lista.',

    disponivel: 'Disponível para jogar',
    nenhumConteudo: 'Nenhum conteúdo encontrado',
    tentarOutro: 'Tente outro nome ou altere os filtros selecionados.',
    nenhumGenero: 'Nenhum gênero disponível nesta categoria.',

    descoberta: 'PIXELCRITIC • Descubra seu próximo favorito',
    creditos: 'Jogos: FreeToGame • Filmes, séries e animes: TMDB',

    aventura: 'Aventura',
    fantasia: 'Fantasia',
    animacao: 'Animação',
    drama: 'Drama',
    terror: 'Terror',
    acao: 'Ação',
    comedia: 'Comédia',
    historia: 'História',
    faroeste: 'Faroeste',
    suspense: 'Suspense',
    crime: 'Crime',
    documentario: 'Documentário',
    ficcao: 'Ficção científica',
    misterio: 'Mistério',
    musica: 'Música',
    romance: 'Romance',
    familia: 'Família',
    guerra: 'Guerra',
    acaoAventura: 'Ação e aventura',
    infantil: 'Infantil',
    noticias: 'Notícias',
    reality: 'Reality',
    fantasiaFiccao: 'Fantasia e ficção científica',
    novela: 'Novela',
    talkShow: 'Talk show',
    guerraPolitica: 'Guerra e política',
    cinemaTv: 'Cinema para TV',
  },

  en: {
    explorar: 'Explore',
    subtitulo: 'Discover something new to watch or play.',
    pesquisar: 'Search movies, TV shows, anime and games...',
    categorias: 'Categories',
    todos: 'All',
    filmes: 'Movies',
    series: 'TV Shows',
    animes: 'Anime',
    jogos: 'Games',
    filme: 'Movie',
    serie: 'TV Show',
    anime: 'Anime',
    jogo: 'Game',

    filtros: 'Advanced filters',
    subtituloFiltros: 'Choose the genres you want to find',
    combinar: 'How should genres be combined?',
    qualquer: 'Any',
    todosGeneros: 'All',
    descricaoTodos: 'Content must have all selected genres.',
    descricaoQualquer: 'Content can have any of the selected genres.',
    generos: 'Available genres',
    opcoes: 'options',
    incluir: 'Include',
    excluir: 'Exclude',
    limpar: 'Clear filters',

    resultados: 'Search results',
    todosConteudos: 'All content',

    emAlta: 'Trending 🔥',
    filmesAlta: 'Trending movies 🔥',
    seriesAlta: 'Trending TV shows 🔥',
    animesAlta: 'Trending anime 🔥',
    jogosAlta: 'Featured games 🔥',

    filmesPopulares: 'Popular movies for you to discover',
    seriesPopulares: 'Popular shows for you to watch',
    animesPopulares: 'Anime to add to your list',
    jogosPopulares: 'Games to discover and try',
    populares: 'Popular content this week',

    carregando: 'Loading...',
    carregandoDestaques: 'Loading highlights...',
    carregandoConteudos: 'Loading content...',

    erroDestaques: 'Unable to load highlights.',
    erroConteudos: 'Unable to load content. Check your API connection.',
    tentar: 'Try again',

    nenhumDestaque: 'No highlights available right now.',
    carregarDestaques: 'Load 10 more highlights',
    carregarMais: 'Load 10 more',
    fimLista: 'You have reached the end of the list.',

    disponivel: 'Available to play',
    nenhumConteudo: 'No content found',
    tentarOutro: 'Try another name or change the selected filters.',
    nenhumGenero: 'No genres available in this category.',

    descoberta: 'PIXELCRITIC • Discover your next favorite',
    creditos: 'Games: FreeToGame • Movies, TV shows and anime: TMDB',

    aventura: 'Adventure',
    fantasia: 'Fantasy',
    animacao: 'Animation',
    drama: 'Drama',
    terror: 'Horror',
    acao: 'Action',
    comedia: 'Comedy',
    historia: 'History',
    faroeste: 'Western',
    suspense: 'Thriller',
    crime: 'Crime',
    documentario: 'Documentary',
    ficcao: 'Science Fiction',
    misterio: 'Mystery',
    musica: 'Music',
    romance: 'Romance',
    familia: 'Family',
    guerra: 'War',
    acaoAventura: 'Action & Adventure',
    infantil: 'Kids',
    noticias: 'News',
    reality: 'Reality',
    fantasiaFiccao: 'Sci-Fi & Fantasy',
    novela: 'Soap',
    talkShow: 'Talk Show',
    guerraPolitica: 'War & Politics',
    cinemaTv: 'TV Movie',
  },

  es: {
    explorar: 'Explorar',
    subtitulo: 'Descubre algo nuevo para ver o jugar.',
    pesquisar: 'Buscar películas, series, anime y juegos...',
    categorias: 'Categorías',
    todos: 'Todos',
    filmes: 'Películas',
    series: 'Series',
    animes: 'Anime',
    jogos: 'Juegos',
    filme: 'Película',
    serie: 'Serie',
    anime: 'Anime',
    jogo: 'Juego',

    filtros: 'Filtros avanzados',
    subtituloFiltros: 'Elige los géneros que deseas encontrar',
    combinar: '¿Cómo combinar los géneros?',
    qualquer: 'Cualquiera',
    todosGeneros: 'Todos',
    descricaoTodos: 'El contenido debe tener todos los géneros seleccionados.',
    descricaoQualquer: 'El contenido puede tener cualquiera de los géneros seleccionados.',
    generos: 'Géneros disponibles',
    opcoes: 'opciones',
    incluir: 'Incluir',
    excluir: 'Excluir',
    limpar: 'Limpiar filtros',

    resultados: 'Resultados de búsqueda',
    todosConteudos: 'Todo el contenido',

    emAlta: 'Tendencias 🔥',
    filmesAlta: 'Películas populares 🔥',
    seriesAlta: 'Series populares 🔥',
    animesAlta: 'Anime popular 🔥',
    jogosAlta: 'Juegos destacados 🔥',

    filmesPopulares: 'Películas populares para descubrir',
    seriesPopulares: 'Series populares para ver',
    animesPopulares: 'Anime para añadir a tu lista',
    jogosPopulares: 'Juegos para conocer y probar',
    populares: 'Contenido popular de esta semana',

    carregando: 'Cargando...',
    carregandoDestaques: 'Cargando destacados...',
    carregandoConteudos: 'Cargando contenido...',

    erroDestaques: 'No se pudieron cargar los destacados.',
    erroConteudos: 'No se pudo cargar el contenido. Comprueba tu conexión con las API.',
    tentar: 'Intentar de nuevo',

    nenhumDestaque: 'No hay destacados disponibles en este momento.',
    carregarDestaques: 'Cargar 10 destacados más',
    carregarMais: 'Cargar 10 más',
    fimLista: 'Has llegado al final de la lista.',

    disponivel: 'Disponible para jugar',
    nenhumConteudo: 'No se encontró contenido',
    tentarOutro: 'Prueba otro nombre o cambia los filtros seleccionados.',
    nenhumGenero: 'No hay géneros disponibles en esta categoría.',

    descoberta: 'PIXELCRITIC • Descubre tu próximo favorito',
    creditos: 'Juegos: FreeToGame • Películas, series y anime: TMDB',

    aventura: 'Aventura',
    fantasia: 'Fantasía',
    animacao: 'Animación',
    drama: 'Drama',
    terror: 'Terror',
    acao: 'Acción',
    comedia: 'Comedia',
    historia: 'Historia',
    faroeste: 'Western',
    suspense: 'Suspenso',
    crime: 'Crimen',
    documentario: 'Documental',
    ficcao: 'Ciencia ficción',
    misterio: 'Misterio',
    musica: 'Música',
    romance: 'Romance',
    familia: 'Familia',
    guerra: 'Guerra',
    acaoAventura: 'Acción y aventura',
    infantil: 'Infantil',
    noticias: 'Noticias',
    reality: 'Reality',
    fantasiaFiccao: 'Fantasía y ciencia ficción',
    novela: 'Telenovela',
    talkShow: 'Talk show',
    guerraPolitica: 'Guerra y política',
    cinemaTv: 'Película para televisión',
  },
};

// ==========================================
// CONFIGURAÇÃO DA PAGINAÇÃO
// ==========================================

const QUANTIDADE_INICIAL = 10;
const QUANTIDADE_POR_CLIQUE = 10;

// ==========================================
// CORES DAS CATEGORIAS
// ==========================================

const CORES_CATEGORIAS = {
  todos: '#8054B8',
  filmes: '#C6535D',
  series: '#2878C8',
  animes: '#8054B8',
  jogos: '#269B65',
};

// ==========================================
// GÊNEROS DO TMDB
// ==========================================

const GENEROS_TMDB: Record<number, keyof typeof TEXTOS.pt> = {
  12: 'aventura',
  14: 'fantasia',
  16: 'animacao',
  18: 'drama',
  27: 'terror',
  28: 'acao',
  35: 'comedia',
  36: 'historia',
  37: 'faroeste',
  53: 'suspense',
  80: 'crime',
  99: 'documentario',
  878: 'ficcao',
  9648: 'misterio',
  10402: 'musica',
  10749: 'romance',
  10751: 'familia',
  10752: 'guerra',
  10759: 'acaoAventura',
  10762: 'infantil',
  10763: 'noticias',
  10764: 'reality',
  10765: 'fantasiaFiccao',
  10766: 'novela',
  10767: 'talkShow',
  10768: 'guerraPolitica',
  10770: 'cinemaTv',
};

// ==========================================
// IMAGENS
// ==========================================

const IMAGE_W200 = 'https://image.tmdb.org/t/p/w200';

// ==========================================
// CONVERTER MÍDIAS
// ==========================================

function converterMidias(
  midias: MediaItem[],
  textos: typeof TEXTOS.pt
): Conteudo[] {
  return midias.map((item) => {
    let tipo: CategoriaExplorar = 'filmes';
    let categoria = textos.filme;
    let emoji = '🎬';

    if (item.mediaType === 'tv') {
      tipo = 'series';
      categoria = textos.serie;
      emoji = '📺';
    }

    if (item.mediaType === 'anime') {
      tipo = 'animes';
      categoria = textos.anime;
      emoji = '🎌';
    }

    return {
      id: String(item.id),
      titulo: item.title,
      categoria,
      nota: Number(item.voteAverage || 0).toFixed(1),
      emoji,
      cor: CORES_CATEGORIAS[tipo],
      tipo,
      imagem: item.posterPath
        ? `${IMAGE_W200}${item.posterPath}`
        : '',
      descricao: item.overview || '',
      dataLancamento: item.releaseDate || '',
      mediaType: item.mediaType,
      genreIds: item.genreIds || [],
    };
  });
}

// ==========================================
// CONVERTER JOGOS
// ==========================================

function converterJogos(
  jogos: Jogo[],
  textos: typeof TEXTOS.pt
): Conteudo[] {
  return jogos.map((jogo) => ({
    id: String(jogo.id),
    titulo: jogo.title,
    categoria: textos.jogo,
    nota: '',
    emoji: '🎮',
    cor: CORES_CATEGORIAS.jogos,
    tipo: 'jogos',
    imagem: jogo.thumbnail,
    descricao: jogo.short_description,
    dataLancamento: jogo.release_date,
    genero: jogo.genre,
    plataforma: jogo.platform,
    desenvolvedora: jogo.developer,
    publicadora: jogo.publisher,
    urlJogo: jogo.game_url,
    urlPerfil: jogo.freetogame_profile_url,
  }));
}

// ==========================================
// NORMALIZAR GÊNERO DE JOGO
// ==========================================

function normalizarGenero(valor: string): string {
  return valor.trim().toLowerCase();
}

// ==========================================
// TELA EXPLORAR
// ==========================================

export default function Explorar() {
  const { cores, tema } = useTema();
  const { idioma } = useIdioma();

  const t = TEXTOS[idioma];

  const { categoria } = useLocalSearchParams<{
    categoria?: string;
  }>();

  const [categoriaSelecionada, setCategoriaSelecionada] =
    useState<CategoriaExplorar>('todos');

  const [pesquisa, setPesquisa] = useState('');
  const pesquisaDebounced = useDebounce(
    pesquisa,
    pesquisa.trim().length > 0 ? 500 : 0
  );


  const [conteudos, setConteudos] = useState<Conteudo[]>([]);
  const filtrosConteudo = useFiltros<Conteudo>(
  conteudos,
  (item) => item.titulo
);

  const [destaques, setDestaques] = useState<Conteudo[]>([]);

  const [carregando, setCarregando] = useState(true);

  const [carregandoDestaques, setCarregandoDestaques] =
    useState(true);

  const [erro, setErro] = useState('');

  const [erroDestaques, setErroDestaques] = useState(false);

  const [tentativa, setTentativa] = useState(0);

  // ========================================
  // ESTADOS DA PAGINAÇÃO
  // ========================================

  const [limiteConteudos, setLimiteConteudos] =
    useState(QUANTIDADE_INICIAL);

  const [limiteDestaques, setLimiteDestaques] =
    useState(QUANTIDADE_INICIAL);

  // ========================================
  // ESTADOS DOS FILTROS
  // ========================================

  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  const [generosSelecionados, setGenerosSelecionados] =
    useState<string[]>([]);

  const [generosExcluidos, setGenerosExcluidos] =
    useState<string[]>([]);

  const [modoGenero, setModoGenero] =
    useState<ModoGenero>('qualquer');

  // ========================================
  // RECEBER CATEGORIA DA HOME
  // ========================================

  useEffect(() => {
    const categoriasValidas: CategoriaExplorar[] = [
      'todos',
      'filmes',
      'series',
      'animes',
      'jogos',
    ];

    if (
      categoria &&
      categoriasValidas.includes(categoria as CategoriaExplorar)
    ) {
      setCategoriaSelecionada(categoria as CategoriaExplorar);
      setPesquisa('');
      setGenerosSelecionados([]);
      setGenerosExcluidos([]);
      setModoGenero('qualquer');
      setMostrarFiltros(false);
    }
  }, [categoria]);

  // ========================================
  // COR ATUAL
  // ========================================

  const corCategoria = CORES_CATEGORIAS[categoriaSelecionada];

  // ========================================
  // REINICIAR PAGINAÇÃO
  // ========================================

  useEffect(() => {
    setLimiteConteudos(QUANTIDADE_INICIAL);
    setLimiteDestaques(QUANTIDADE_INICIAL);
  }, [categoriaSelecionada, pesquisa, idioma]);

  useEffect(() => {
    setLimiteConteudos(QUANTIDADE_INICIAL);
  }, [generosSelecionados, generosExcluidos, modoGenero]);

  // ========================================
  // CARREGAR MAIS
  // ========================================

  function carregarMaisConteudos() {
    setLimiteConteudos((atual) =>
      atual + QUANTIDADE_POR_CLIQUE
    );
  }

  function carregarMaisDestaques() {
    setLimiteDestaques((atual) =>
      atual + QUANTIDADE_POR_CLIQUE
    );
  }

  // ========================================
  // CARREGAR DESTAQUES
  // ========================================

  useEffect(() => {
    let ativo = true;

    async function carregarDestaques() {
      try {
        setCarregandoDestaques(true);
        setErroDestaques(false);

        let resultados: Conteudo[] = [];

        if (categoriaSelecionada === 'todos') {
          const [dadosMidia, dadosJogos] = await Promise.all([
            tmdbApi.getTrendingAll(idioma),
            listarJogos(),
          ]);

          resultados = [
            ...converterMidias(dadosMidia, t),
            ...converterJogos(dadosJogos, t),
          ];
        } else if (categoriaSelecionada === 'filmes') {
          const dados = await filmesSeriesService.getFilmes(1, idioma);

          resultados = converterMidias(dados.resultados, t)
            .filter((item) => item.tipo === 'filmes');
        } else if (categoriaSelecionada === 'series') {
          const dados = await filmesSeriesService.getSeries(1, idioma);

          resultados = converterMidias(dados.resultados, t)
            .filter((item) => item.tipo === 'series');
        } else if (categoriaSelecionada === 'animes') {
          const dados = await filmesSeriesService.getAnimes(1, idioma);

          resultados = converterMidias(dados.resultados, t)
            .filter((item) => item.tipo === 'animes');
        } else if (categoriaSelecionada === 'jogos') {
          const dados = await listarJogos();

          resultados = converterJogos(dados, t);
        }

        if (ativo) {
          setDestaques(resultados);
        }
      } catch (error) {
        console.error('Erro ao carregar destaques:', error);

        if (ativo) {
          setDestaques([]);
          setErroDestaques(true);
        }
      } finally {
        if (ativo) {
          setCarregandoDestaques(false);
        }
      }
    }

    carregarDestaques();

    return () => {
      ativo = false;
    };
  }, [tentativa, categoriaSelecionada, idioma]);

  // ========================================
  // CARREGAR CONTEÚDOS
  // ========================================

  useEffect(() => {
    let ativo = true;

    async function carregarConteudos() {
      try {
        setCarregando(true);
        setErro('');

        const nomePesquisa = pesquisaDebounced.trim();

        let resultadosMidia: Conteudo[] = [];
        let resultadosJogos: Conteudo[] = [];

        if (nomePesquisa.length > 0) {
          if (categoriaSelecionada !== 'jogos') {
            const dados = await filmesSeriesService.buscar(
              nomePesquisa,
              1,
              idioma
            );

            resultadosMidia = converterMidias(
              dados.resultados,
              t
            );

            if (categoriaSelecionada !== 'todos') {
              resultadosMidia = resultadosMidia.filter(
                (item) => item.tipo === categoriaSelecionada
              );
            }
          }

          if (
            categoriaSelecionada === 'todos' ||
            categoriaSelecionada === 'jogos'
          ) {
            const dadosJogos = await pesquisarJogos(nomePesquisa);

            resultadosJogos = converterJogos(dadosJogos, t);
          }
        } else {
          if (categoriaSelecionada === 'todos') {
            const [dadosMidia, dadosJogos] = await Promise.all([
              filmesSeriesService.getConteudos('all', 1, idioma),
              listarJogos(),
            ]);

            resultadosMidia = converterMidias(
              dadosMidia.resultados,
              t
            );

            resultadosJogos = converterJogos(dadosJogos, t);
          }

          if (categoriaSelecionada === 'filmes') {
            const dados = await filmesSeriesService.getFilmes(1, idioma);

            resultadosMidia = converterMidias(dados.resultados, t);
          }

          if (categoriaSelecionada === 'series') {
            const dados = await filmesSeriesService.getSeries(1, idioma);

            resultadosMidia = converterMidias(dados.resultados, t);
          }

          if (categoriaSelecionada === 'animes') {
            const dados = await filmesSeriesService.getAnimes(1, idioma);

            resultadosMidia = converterMidias(dados.resultados, t);
          }

          if (categoriaSelecionada === 'jogos') {
            const dados = await listarJogos();

            resultadosJogos = converterJogos(dados, t);
          }
        }

        if (ativo) {
          setConteudos([
            ...resultadosMidia,
            ...resultadosJogos,
          ]);
        }
      } catch (error) {
        console.error('Erro ao carregar conteúdos:', error);

        if (ativo) {
          setErro(t.erroConteudos);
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
  }, [categoriaSelecionada, pesquisaDebounced, tentativa, idioma]);

  // ========================================
  // GÊNEROS DISPONÍVEIS
  // ========================================

  const opcoesGeneros: OpcaoGenero[] = [];

  const generosAdicionados = new Set<string>();

  conteudos.forEach((item) => {
    if (item.tipo !== 'jogos') {
      (item.genreIds || []).forEach((id) => {
        const chaveTraducao = GENEROS_TMDB[id];

        if (chaveTraducao) {
          const chave = `tmdb-${id}`;

          if (!generosAdicionados.has(chave)) {
            generosAdicionados.add(chave);

            opcoesGeneros.push({
              id: chave,
              nome: t[chaveTraducao],
              tipo: 'tmdb',
            });
          }
        }
      });
    }

    if (item.tipo === 'jogos' && item.genero) {
      const nome = item.genero.trim();

      if (nome) {
        const chave = `jogo-${normalizarGenero(nome)}`;

        if (!generosAdicionados.has(chave)) {
          generosAdicionados.add(chave);

          opcoesGeneros.push({
            id: chave,
            nome,
            tipo: 'jogo',
          });
        }
      }
    }
  });

  opcoesGeneros.sort((a, b) =>
    a.nome.localeCompare(b.nome)
  );

  
  // ========================================
  // APLICAR FILTROS
  // ========================================

  const conteudosFiltrados = filtrosConteudo.dadosFiltrados.filter(
    (item) => {
      const generosDoConteudo: string[] = [];

      if (item.tipo === 'jogos' && item.genero) {
        generosDoConteudo.push(
          `jogo-${normalizarGenero(item.genero)}`
        );
      } else {
        (item.genreIds || []).forEach((id) => {
          generosDoConteudo.push(`tmdb-${id}`);
        });
      }

      let correspondeSelecionados = true;

      if (generosSelecionados.length > 0) {
        if (modoGenero === 'todos') {
          correspondeSelecionados = generosSelecionados.every(
            (genero) => generosDoConteudo.includes(genero)
          );
        } else {
          correspondeSelecionados = generosSelecionados.some(
            (genero) => generosDoConteudo.includes(genero)
          );
        }
      }

      const possuiGeneroExcluido = generosExcluidos.some(
        (genero) => generosDoConteudo.includes(genero)
      );

      return correspondeSelecionados && !possuiGeneroExcluido;
    }
  );

  // ========================================
  // CONTEÚDOS VISÍVEIS
  // ========================================

  const conteudosVisiveis = conteudosFiltrados.slice(
    0,
    limiteConteudos
  );

  const destaquesVisiveis = destaques.slice(
    0,
    limiteDestaques
  );

  // ========================================
  // SELECIONAR GÊNERO
  // ========================================

  function alternarGenero(id: string) {
    setGenerosSelecionados((atuais) => {
      if (atuais.includes(id)) {
        return atuais.filter((item) => item !== id);
      }

      return [...atuais, id];
    });

    setGenerosExcluidos((atuais) =>
      atuais.filter((item) => item !== id)
    );
  }

  // ========================================
  // EXCLUIR GÊNERO
  // ========================================

  function alternarExclusaoGenero(id: string) {
    setGenerosExcluidos((atuais) => {
      if (atuais.includes(id)) {
        return atuais.filter((item) => item !== id);
      }

      return [...atuais, id];
    });

    setGenerosSelecionados((atuais) =>
      atuais.filter((item) => item !== id)
    );
  }

  // ========================================
  // LIMPAR FILTROS
  // ========================================

  function limparFiltros() {
    setGenerosSelecionados([]);
    setGenerosExcluidos([]);
    setModoGenero('qualquer');
  }

  // ========================================
  // ABRIR DETALHES
  // ========================================

  function abrirDetalhes(item: Conteudo) {
    router.push({
      pathname: '/detalhes/[id]',
      params: {
        id: item.id,
        titulo: item.titulo,
        categoria: item.categoria,
        tipoConteudo: item.mediaType || item.tipo,
        nota: item.nota,
        emoji: item.emoji,
        cor: item.cor,
        imagem: item.imagem,
        descricao: item.descricao,
        dataLancamento: item.dataLancamento,
        genero: item.genero || '',
        plataforma: item.plataforma || '',
        desenvolvedora: item.desenvolvedora || '',
        publicadora: item.publicadora || '',
        urlJogo: item.urlJogo || '',
        urlPerfil: item.urlPerfil || '',
      },
    });
  }

  // ========================================
  // LIMPAR PESQUISA
  // ========================================

function limparPesquisa() {
  setPesquisa('');
  filtrosConteudo.setBusca('');
}

  // ========================================
  // TENTAR NOVAMENTE
  // ========================================

  function tentarNovamente() {
    setTentativa((valor) => valor + 1);
  }

  // ========================================
  // TÍTULOS
  // ========================================

  function obterTituloCategoria() {
    if (pesquisa.trim()) {
      return t.resultados;
    }

    switch (categoriaSelecionada) {
      case 'filmes':
        return t.filmes;
      case 'series':
        return t.series;
      case 'animes':
        return t.animes;
      case 'jogos':
        return t.jogos;
      default:
        return t.todosConteudos;
    }
  }

  function obterTituloDestaques() {
    switch (categoriaSelecionada) {
      case 'filmes':
        return t.filmesAlta;
      case 'series':
        return t.seriesAlta;
      case 'animes':
        return t.animesAlta;
      case 'jogos':
        return t.jogosAlta;
      default:
        return t.emAlta;
    }
  }

  function obterSubtituloDestaques() {
    switch (categoriaSelecionada) {
      case 'filmes':
        return t.filmesPopulares;
      case 'series':
        return t.seriesPopulares;
      case 'animes':
        return t.animesPopulares;
      case 'jogos':
        return t.jogosPopulares;
      default:
        return t.populares;
    }
  }

  // ========================================
  // CATEGORIAS
  // ========================================

  const categorias = [
    { id: 'todos', nome: t.todos, icone: 'th-large' },
    { id: 'filmes', nome: t.filmes, icone: 'film' },
    { id: 'series', nome: t.series, icone: 'tv' },
    { id: 'animes', nome: t.animes, icone: 'film' },
    { id: 'jogos', nome: t.jogos, icone: 'gamepad' },
  ] as const;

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
      <StatusBar
        barStyle={
          tema === 'escuro' ? 'light-content' : 'dark-content'
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.conteudo}
      >
        {/* CABEÇALHO */}

        <View style={styles.cabecalho}>
          <View>
            <Text
              style={[
                styles.marca,
                { color: cores.primario },
              ]}
            >
              PIXELCRITIC
            </Text>

            <Text
              style={[
                styles.titulo,
                { color: cores.texto },
              ]}
            >
              {t.explorar}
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

          <View
            style={[
              styles.iconeCabecalho,
              { backgroundColor: cores.primarioClaro },
            ]}
          >
            <FontAwesome
              name="compass"
              size={23}
              color={cores.primario}
            />
          </View>
        </View>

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
              styles.input,
              { color: cores.texto },
            ]}
            placeholder={t.pesquisar}
            placeholderTextColor={cores.textoSecundario}
           value={pesquisa}
onChangeText={(texto) => {
  setPesquisa(texto);
  filtrosConteudo.setBusca(texto);
}}
          />

          {pesquisa.length > 0 && (
            <TouchableOpacity
              onPress={limparPesquisa}
              activeOpacity={0.7}
            >
              <FontAwesome
                name="times-circle"
                size={17}
                color={cores.textoSecundario}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* CATEGORIAS */}

        <View style={styles.secao}>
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
            contentContainerStyle={styles.listaCategorias}
          >
            {categorias.map((item) => {
              const selecionada =
                categoriaSelecionada === item.id;

              const cor = CORES_CATEGORIAS[item.id];

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.botaoCategoria,
                    {
                      backgroundColor: selecionada
                        ? cor
                        : cores.cartao,
                      borderColor: selecionada
                        ? cor
                        : cores.borda,
                    },
                  ]}
                  onPress={() =>
                    setCategoriaSelecionada(item.id)
                  }
                  activeOpacity={0.8}
                >
                  <FontAwesome
                    name={item.icone as any}
                    size={14}
                    color={
                      selecionada
                        ? '#FFFFFF'
                        : cores.textoSecundario
                    }
                  />

                  <Text
                    style={[
                      styles.textoCategoria,
                      {
                        color: selecionada
                          ? '#FFFFFF'
                          : cores.texto,
                      },
                    ]}
                  >
                    {item.nome}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* FILTROS AVANÇADOS */}

        <View style={styles.secao}>
          <TouchableOpacity
            style={[
              styles.botaoAbrirFiltros,
              {
                backgroundColor: cores.cartao,
                borderColor: mostrarFiltros
                  ? corCategoria
                  : cores.borda,
              },
            ]}
            onPress={() => setMostrarFiltros(!mostrarFiltros)}
            activeOpacity={0.8}
          >
            <View style={styles.ladoBotaoFiltros}>
              <View
                style={[
                  styles.iconeFiltro,
                  { backgroundColor: corCategoria },
                ]}
              >
                <FontAwesome
                  name="sliders"
                  size={16}
                  color="#FFFFFF"
                />
              </View>

              <View>
                <Text
                  style={[
                    styles.tituloFiltro,
                    { color: cores.texto },
                  ]}
                >
                  {t.filtros}
                </Text>

                <Text
                  style={[
                    styles.subtituloFiltro,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.subtituloFiltros}
                </Text>
              </View>
            </View>

            <View style={styles.ladoDireitoFiltro}>
              {(generosSelecionados.length > 0 ||
                generosExcluidos.length > 0) && (
                <View
                  style={[
                    styles.contadorFiltros,
                    { backgroundColor: corCategoria },
                  ]}
                >
                  <Text style={styles.textoContadorFiltros}>
                    {generosSelecionados.length +
                      generosExcluidos.length}
                  </Text>
                </View>
              )}

              <FontAwesome
                name={mostrarFiltros ? 'chevron-up' : 'chevron-down'}
                size={13}
                color={cores.textoSecundario}
              />
            </View>
          </TouchableOpacity>

          {mostrarFiltros && (
            <View
              style={[
                styles.painelFiltros,
                {
                  backgroundColor: cores.superficie,
                  borderColor: cores.borda,
                },
              ]}
            >
              <Text
                style={[
                  styles.tituloGrupoFiltro,
                  { color: cores.texto },
                ]}
              >
                {t.combinar}
              </Text>

              <View style={styles.opcoesModo}>
                <TouchableOpacity
                  style={[
                    styles.botaoModo,
                    {
                      backgroundColor:
                        modoGenero === 'qualquer'
                          ? corCategoria
                          : cores.cartao,
                      borderColor:
                        modoGenero === 'qualquer'
                          ? corCategoria
                          : cores.borda,
                    },
                  ]}
                  onPress={() => setModoGenero('qualquer')}
                >
                  <FontAwesome
                    name="check-circle"
                    size={14}
                    color={
                      modoGenero === 'qualquer'
                        ? '#FFFFFF'
                        : cores.textoSecundario
                    }
                  />

                  <Text
                    style={[
                      styles.textoModo,
                      {
                        color:
                          modoGenero === 'qualquer'
                            ? '#FFFFFF'
                            : cores.texto,
                      },
                    ]}
                  >
                    {t.qualquer}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.botaoModo,
                    {
                      backgroundColor:
                        modoGenero === 'todos'
                          ? corCategoria
                          : cores.cartao,
                      borderColor:
                        modoGenero === 'todos'
                          ? corCategoria
                          : cores.borda,
                    },
                  ]}
                  onPress={() => setModoGenero('todos')}
                >
                  <FontAwesome
                    name="check-square"
                    size={14}
                    color={
                      modoGenero === 'todos'
                        ? '#FFFFFF'
                        : cores.textoSecundario
                    }
                  />

                  <Text
                    style={[
                      styles.textoModo,
                      {
                        color:
                          modoGenero === 'todos'
                            ? '#FFFFFF'
                            : cores.texto,
                      },
                    ]}
                  >
                    {t.todosGeneros}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text
                style={[
                  styles.descricaoModo,
                  { color: cores.textoSecundario },
                ]}
              >
                {modoGenero === 'todos'
                  ? t.descricaoTodos
                  : t.descricaoQualquer}
              </Text>

              <View style={styles.cabecalhoGrupoGenero}>
                <Text
                  style={[
                    styles.tituloGrupoFiltro,
                    { color: cores.texto },
                  ]}
                >
                  {t.generos}
                </Text>

                <Text
                  style={[
                    styles.quantidadeGeneros,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {opcoesGeneros.length} {t.opcoes}
                </Text>
              </View>

              {opcoesGeneros.length > 0 ? (
                <View style={styles.listaGeneros}>
                  {opcoesGeneros.map((genero) => {
                    const selecionado =
                      generosSelecionados.includes(genero.id);

                    const excluido =
                      generosExcluidos.includes(genero.id);

                    return (
                      <View
                        key={genero.id}
                        style={styles.linhaGenero}
                      >
                        <TouchableOpacity
                          style={[
                            styles.botaoGenero,
                            {
                              backgroundColor: selecionado
                                ? corCategoria
                                : cores.cartao,
                              borderColor: selecionado
                                ? corCategoria
                                : cores.borda,
                            },
                          ]}
                          onPress={() =>
                            alternarGenero(genero.id)
                          }
                          activeOpacity={0.8}
                        >
                          <FontAwesome
                            name={
                              selecionado
                                ? 'check-circle'
                                : 'circle-o'
                            }
                            size={14}
                            color={
                              selecionado
                                ? '#FFFFFF'
                                : cores.textoSecundario
                            }
                          />

                          <Text
                            style={[
                              styles.textoGenero,
                              {
                                color: selecionado
                                  ? '#FFFFFF'
                                  : cores.texto,
                              },
                            ]}
                          >
                            {genero.nome}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.botaoExcluirGenero,
                            {
                              backgroundColor: excluido
                                ? '#C6535D'
                                : cores.cartao,
                              borderColor: excluido
                                ? '#C6535D'
                                : cores.borda,
                            },
                          ]}
                          onPress={() =>
                            alternarExclusaoGenero(genero.id)
                          }
                          activeOpacity={0.8}
                        >
                          <FontAwesome
                            name="ban"
                            size={13}
                            color={
                              excluido
                                ? '#FFFFFF'
                                : cores.textoSecundario
                            }
                          />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <Text
                  style={[
                    styles.semGeneros,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.nenhumGenero}
                </Text>
              )}

              <View style={styles.legendaFiltros}>
                <View style={styles.itemLegenda}>
                  <FontAwesome
                    name="check-circle"
                    size={12}
                    color={corCategoria}
                  />
                  <Text
                    style={[
                      styles.textoLegenda,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {t.incluir}
                  </Text>
                </View>

                <View style={styles.itemLegenda}>
                  <FontAwesome
                    name="ban"
                    size={12}
                    color="#C6535D"
                  />
                  <Text
                    style={[
                      styles.textoLegenda,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {t.excluir}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.botaoLimparFiltros,
                  { borderColor: cores.borda },
                ]}
                onPress={limparFiltros}
                activeOpacity={0.8}
              >
                <FontAwesome
                  name="eraser"
                  size={14}
                  color={cores.textoSecundario}
                />

                <Text
                  style={[
                    styles.textoLimparFiltros,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.limpar}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* DESTAQUES */}

        {!pesquisa.trim() && (
          <View style={styles.secao}>
            <View style={styles.cabecalhoDestaques}>
              <View>
                <Text
                  style={[
                    styles.tituloSecao,
                    { color: cores.texto },
                  ]}
                >
                  {obterTituloDestaques()}
                </Text>

                <Text
                  style={[
                    styles.subtituloDestaques,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {obterSubtituloDestaques()}
                </Text>
              </View>

              <View
                style={[
                  styles.etiquetaDestaques,
                  { backgroundColor: cores.primarioClaro },
                ]}
              >
                <Text
                  style={[
                    styles.textoEtiqueta,
                    { color: cores.primario },
                  ]}
                >
                  {categoriaSelecionada === 'jogos'
                    ? 'FREETOGAME'
                    : categoriaSelecionada === 'todos'
                      ? 'TMDB + JOGOS'
                      : 'TMDB'}
                </Text>
              </View>
            </View>

            {carregandoDestaques && (
              <View style={styles.carregandoDestaques}>
                <ActivityIndicator
                  size="small"
                  color={cores.primario}
                />

                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.carregandoDestaques}
                </Text>
              </View>
            )}

            {!carregandoDestaques && erroDestaques && (
              <View style={styles.erroDestaques}>
                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.erroDestaques}
                </Text>

                <TouchableOpacity
                  onPress={tentarNovamente}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.textoRecarregar,
                      { color: cores.primario },
                    ]}
                  >
                    {t.tentar}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {!carregandoDestaques &&
              !erroDestaques &&
              destaques.length > 0 && (
                <>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.listaDestaques}
                  >
                    {destaquesVisiveis.map((item) => (
                      <TouchableOpacity
                        key={`${item.tipo}-${item.id}`}
                        style={[
                          styles.cartaoDestaque,
                          { backgroundColor: cores.cartao },
                        ]}
                        activeOpacity={0.85}
                        onPress={() => abrirDetalhes(item)}
                      >
                        {item.imagem ? (
                          <Image
                            source={{ uri: item.imagem }}
                            style={styles.imagemDestaque}
                            resizeMode="cover"
                          />
                        ) : (
                          <View
                            style={[
                              styles.imagemDestaque,
                              styles.semImagemDestaque,
                              { backgroundColor: item.cor },
                            ]}
                          >
                            <Text style={styles.emojiDestaque}>
                              {item.emoji}
                            </Text>
                          </View>
                        )}

                        <View style={styles.informacoesDestaque}>
                          <Text
                            style={[
                              styles.nomeDestaque,
                              { color: cores.texto },
                            ]}
                            numberOfLines={2}
                          >
                            {item.titulo}
                          </Text>

                          <Text
                            style={[
                              styles.tipoDestaque,
                              { color: item.cor },
                            ]}
                          >
                            {item.categoria}
                          </Text>

                          {item.nota !== '' && (
                            <View style={styles.nota}>
                              <FontAwesome
                                name="star"
                                size={12}
                                color="#FACC15"
                              />

                              <Text style={styles.textoNota}>
                                {item.nota}
                              </Text>
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  {destaques.length > limiteDestaques && (
                    <TouchableOpacity
                      style={[
                        styles.botaoCarregarMais,
                        {
                          backgroundColor: cores.cartao,
                          borderColor: cores.borda,
                        },
                      ]}
                      onPress={carregarMaisDestaques}
                      activeOpacity={0.8}
                    >
                      <FontAwesome
                        name="plus-circle"
                        size={16}
                        color={corCategoria}
                      />

                      <Text
                        style={[
                          styles.textoCarregarMais,
                          { color: corCategoria },
                        ]}
                      >
                        {t.carregarDestaques}
                      </Text>
                    </TouchableOpacity>
                  )}
                </>
              )}

            {!carregandoDestaques &&
              !erroDestaques &&
              destaques.length === 0 && (
                <Text
                  style={[
                    styles.textoEstado,
                    {
                      color: cores.textoSecundario,
                      marginHorizontal: 22,
                    },
                  ]}
                >
                  {t.nenhumDestaque}
                </Text>
              )}
          </View>
        )}

        {/* RESULTADOS */}

        <View style={styles.secao}>
          <View style={styles.cabecalhoSecao}>
            <Text
              style={[
                styles.tituloSecao,
                { color: cores.texto },
              ]}
            >
              {obterTituloCategoria()}
            </Text>

            <Text
              style={[
                styles.quantidade,
                { color: cores.textoSecundario },
              ]}
            >
              {carregando
                ? t.carregando
                : `${conteudosVisiveis.length} de ${conteudosFiltrados.length}`}
            </Text>
          </View>

          {/* CARREGANDO */}

          {carregando && (
            <View style={styles.estado}>
              <ActivityIndicator
                size="large"
                color={corCategoria}
              />

              <Text
                style={[
                  styles.textoEstado,
                  { color: cores.textoSecundario },
                ]}
              >
                {t.carregandoConteudos}
              </Text>
            </View>
          )}

          {/* ERRO */}

          {!carregando && erro !== '' && (
            <View style={styles.estado}>
              <FontAwesome
                name="exclamation-circle"
                size={30}
                color={cores.erro}
              />

              <Text
                style={[
                  styles.textoErro,
                  { color: cores.texto },
                ]}
              >
                {erro}
              </Text>

              <TouchableOpacity
                style={[
                  styles.botaoTentar,
                  { backgroundColor: corCategoria },
                ]}
                onPress={tentarNovamente}
                activeOpacity={0.8}
              >
                <Text style={styles.textoBotaoTentar}>
                  {t.tentar}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* LISTA */}

          {!carregando &&
            erro === '' &&
            (conteudosFiltrados.length > 0 ? (
              <>
                <View style={styles.listaConteudos}>
                  {conteudosVisiveis.map((item, index) => (
                    <TouchableOpacity
                      key={`${item.tipo}-${item.id}-${index}`}
                      style={[
                        styles.cartao,
                        { backgroundColor: cores.cartao },
                      ]}
                      activeOpacity={0.8}
                      onPress={() => abrirDetalhes(item)}
                    >
                      {item.imagem ? (
                        <Image
                          source={{ uri: item.imagem }}
                          style={styles.capa}
                          resizeMode="cover"
                        />
                      ) : (
                        <View
                          style={[
                            styles.capa,
                            styles.semImagem,
                            { backgroundColor: item.cor },
                          ]}
                        >
                          <Text style={styles.emoji}>
                            {item.emoji}
                          </Text>
                        </View>
                      )}

                      <View style={styles.informacoes}>
                        <Text
                          style={[
                            styles.nomeConteudo,
                            { color: cores.texto },
                          ]}
                          numberOfLines={2}
                        >
                          {item.titulo}
                        </Text>

                        <Text
                          style={[
                            styles.tipoConteudo,
                            { color: item.cor },
                          ]}
                        >
                          {item.categoria}
                        </Text>

                        {item.nota !== '' ? (
                          <View style={styles.nota}>
                            <FontAwesome
                              name="star"
                              size={12}
                              color="#FACC15"
                            />

                            <Text style={styles.textoNota}>
                              {item.nota}
                            </Text>
                          </View>
                        ) : (
                          <Text
                            style={[
                              styles.tipoConteudo,
                              { color: item.cor },
                            ]}
                          >
                            {t.disponivel}
                          </Text>
                        )}

                        {item.dataLancamento !== '' && (
                          <Text
                            style={[
                              styles.dataLancamento,
                              { color: cores.textoSecundario },
                            ]}
                          >
                            {item.dataLancamento}
                          </Text>
                        )}

                        {item.genero && (
                          <Text
                            style={[
                              styles.dataLancamento,
                              { color: cores.textoSecundario },
                            ]}
                            numberOfLines={1}
                          >
                            {item.genero}
                          </Text>
                        )}
                      </View>

                      <FontAwesome
                        name="angle-right"
                        size={20}
                        color={cores.textoSecundario}
                      />
                    </TouchableOpacity>
                  ))}
                </View>

                {/* CARREGAR MAIS */}

                {conteudosFiltrados.length > limiteConteudos && (
                  <TouchableOpacity
                    style={[
                      styles.botaoCarregarMais,
                      {
                        backgroundColor: cores.cartao,
                        borderColor: cores.borda,
                      },
                    ]}
                    onPress={carregarMaisConteudos}
                    activeOpacity={0.8}
                  >
                    <FontAwesome
                      name="plus-circle"
                      size={17}
                      color={corCategoria}
                    />

                    <Text
                      style={[
                        styles.textoCarregarMais,
                        { color: corCategoria },
                      ]}
                    >
                      {t.carregarMais}
                    </Text>
                  </TouchableOpacity>
                )}

                {conteudosFiltrados.length > 0 &&
                  conteudosVisiveis.length === conteudosFiltrados.length && (
                    <Text
                      style={[
                        styles.textoFimLista,
                        { color: cores.textoSecundario },
                      ]}
                    >
                      {t.fimLista}
                    </Text>
                  )}
              </>
            ) : (
              <View style={styles.semResultados}>
                <FontAwesome
                  name="search"
                  size={35}
                  color={cores.textoSecundario}
                />

                <Text
                  style={[
                    styles.textoSemResultados,
                    { color: cores.texto },
                  ]}
                >
                  {t.nenhumConteudo}
                </Text>

                <Text
                  style={[
                    styles.subtextoSemResultados,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.tentarOutro}
                </Text>

                {(generosSelecionados.length > 0 ||
                  generosExcluidos.length > 0) && (
                  <TouchableOpacity
                    style={[
                      styles.botaoTentar,
                      { backgroundColor: corCategoria },
                    ]}
                    onPress={limparFiltros}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.textoBotaoTentar}>
                      {t.limpar}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
        </View>

        {/* RODAPÉ */}

        <Text
          style={[
            styles.rodape,
            { color: cores.textoSecundario },
          ]}
        >
          {t.descoberta}
        </Text>

        <Text
          style={[
            styles.creditos,
            { color: cores.textoSecundario },
          ]}
        >
          {t.creditos}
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

  conteudo: {
    paddingTop: 55,
    paddingBottom: 35,
  },

  cabecalho: {
    marginHorizontal: 22,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  marca: {
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 2,
  },

  titulo: {
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 9,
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

  campoPesquisa: {
    marginHorizontal: 22,
    marginTop: 25,
    height: 53,
    borderWidth: 1,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },

  input: {
    flex: 1,
    fontSize: 13,
    height: '100%',
  },

  secao: {
    marginTop: 30,
  },

  tituloSecao: {
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 22,
  },

  listaCategorias: {
    paddingHorizontal: 22,
    gap: 10,
    marginTop: 15,
  },

  botaoCategoria: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },

  textoCategoria: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  // FILTROS

  botaoAbrirFiltros: {
    marginHorizontal: 22,
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  ladoBotaoFiltros: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  iconeFiltro: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tituloFiltro: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  subtituloFiltro: {
    fontSize: 10,
    marginTop: 4,
  },

  ladoDireitoFiltro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  contadorFiltros: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },

  textoContadorFiltros: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },

  painelFiltros: {
    marginHorizontal: 22,
    marginTop: 10,
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
  },

  tituloGrupoFiltro: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  opcoesModo: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },

  botaoModo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
  },

  textoModo: {
    fontSize: 11,
    fontWeight: 'bold',
  },

  descricaoModo: {
    fontSize: 10,
    lineHeight: 16,
    marginTop: 9,
  },

  cabecalhoGrupoGenero: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 12,
  },

  quantidadeGeneros: {
    fontSize: 10,
  },

  listaGeneros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },

  linhaGenero: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  botaoGenero: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 9,
    borderRadius: 10,
    borderWidth: 1,
  },

  textoGenero: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },

  botaoExcluirGenero: {
    width: 32,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
  },

  semGeneros: {
    fontSize: 11,
    paddingVertical: 15,
  },

  legendaFiltros: {
    flexDirection: 'row',
    gap: 18,
    marginTop: 17,
  },

  itemLegenda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  textoLegenda: {
    fontSize: 10,
  },

  botaoLimparFiltros: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 11,
    marginTop: 17,
  },

  textoLimparFiltros: {
    fontSize: 11,
    fontWeight: 'bold',
  },

  // DESTAQUES

  cabecalhoDestaques: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  subtituloDestaques: {
    fontSize: 11,
    marginHorizontal: 22,
    marginTop: 5,
  },

  etiquetaDestaques: {
    marginRight: 22,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },

  textoEtiqueta: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },

  carregandoDestaques: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 25,
  },

  erroDestaques: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 10,
  },

  textoRecarregar: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  listaDestaques: {
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 5,
    gap: 13,
  },

  cartaoDestaque: {
    width: 145,
    borderRadius: 15,
    overflow: 'hidden',
  },

  imagemDestaque: {
    width: '100%',
    height: 185,
    backgroundColor: '#374151',
  },

  semImagemDestaque: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  emojiDestaque: {
    fontSize: 35,
  },

  informacoesDestaque: {
    padding: 10,
    gap: 5,
  },

  nomeDestaque: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  tipoDestaque: {
    fontSize: 11,
  },

  // RESULTADOS

  cabecalhoSecao: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  quantidade: {
    fontSize: 11,
    marginRight: 22,
  },

  listaConteudos: {
    marginHorizontal: 22,
    marginTop: 15,
    gap: 12,
  },

  cartao: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: 16,
    gap: 13,
  },

  capa: {
    width: 75,
    height: 95,
    borderRadius: 12,
    backgroundColor: '#374151',
  },

  semImagem: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  emoji: {
    fontSize: 35,
  },

  informacoes: {
    flex: 1,
    gap: 5,
  },

  nomeConteudo: {
    fontSize: 15,
    fontWeight: 'bold',
  },

  tipoConteudo: {
    fontSize: 12,
  },

  nota: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },

  textoNota: {
    color: '#EAB308',
    fontSize: 12,
    fontWeight: 'bold',
  },

  dataLancamento: {
    fontSize: 10,
    marginTop: 2,
  },

  // BOTÃO CARREGAR MAIS

  botaoCarregarMais: {
    marginHorizontal: 22,
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  textoCarregarMais: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  textoFimLista: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 18,
    marginHorizontal: 22,
  },

  estado: {
    alignItems: 'center',
    paddingVertical: 35,
    paddingHorizontal: 22,
    gap: 12,
  },

  textoEstado: {
    fontSize: 13,
  },

  textoErro: {
    fontSize: 13,
    textAlign: 'center',
  },

  botaoTentar: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 12,
  },

  textoBotaoTentar: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },

  semResultados: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 45,
    paddingHorizontal: 25,
  },

  textoSemResultados: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 15,
  },

  subtextoSemResultados: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 7,
  },

  rodape: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 35,
    marginHorizontal: 22,
  },

  creditos: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 8,
    marginHorizontal: 22,
  },
});
