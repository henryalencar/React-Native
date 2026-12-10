
import {
  MediaCategory,
  MediaItem,
  WatchProvider,
} from '../../types/filmesSeries';

import type { Idioma } from '../../traducoes/idiomas';

// ==========================================
// CONFIGURAÇÕES DO TMDB
// ==========================================

const BASE_URL = 'https://api.themoviedb.org/3';

export const IMAGE_W500 =
  'https://image.tmdb.org/t/p/w500';

export const IMAGE_W200 =
  'https://image.tmdb.org/t/p/w200';

const TOKEN = process.env.EXPO_PUBLIC_TMDB_TOKEN;

const headers = {
  accept: 'application/json',
  Authorization: `Bearer ${TOKEN}`,
};

// ==========================================
// CONVERTER IDIOMA
// ==========================================

function converterIdioma(idioma: Idioma = 'pt'): string {
  switch (idioma) {
    case 'en':
      return 'en-US';

    case 'es':
      return 'es-ES';

    default:
      return 'pt-BR';
  }
}

// ==========================================
// VERIFICAR TOKEN
// ==========================================

function verificarToken() {
  if (!TOKEN) {
    throw new Error(
      'Token do TMDB não encontrado. Confira o arquivo .env.'
    );
  }
}

// ==========================================
// TRATAR RESPOSTAS DA API
// ==========================================

async function requisicaoTMDB(url: string): Promise<any> {
  verificarToken();

  let resposta: Response;

  try {
    resposta = await fetch(url, {
      method: 'GET',
      headers,
    });
  } catch (erro) {
    console.error('Erro de conexão com TMDB:', erro);

    throw new Error(
      'Não foi possível conectar ao TMDB. Verifique sua internet.'
    );
  }

  const texto = await resposta.text();

  let dados: any;

  try {
    dados = JSON.parse(texto);
  } catch {
    console.error(
      'Resposta inválida recebida do TMDB:',
      texto.substring(0, 500)
    );

    throw new Error(
      `O TMDB retornou uma resposta que não é JSON. HTTP: ${resposta.status}.`
    );
  }

  if (!resposta.ok) {
    console.error('Erro retornado pelo TMDB:', dados);

    throw new Error(
      `Erro TMDB ${resposta.status}: ${
        dados.status_message ||
        'Não foi possível carregar os conteúdos.'
      }`
    );
  }

  return dados;
}

// ==========================================
// CONVERTER CONTEÚDO DO TMDB
// ==========================================

function mapTmdbItem(
  raw: any,
  forcedType?: 'movie' | 'tv' | 'anime'
): MediaItem {
  const isTv =
    forcedType === 'tv' ||
    forcedType === 'anime' ||
    Boolean(raw.first_air_date);

  const genreIds: number[] =
    raw.genre_ids ||
    (raw.genres
      ? raw.genres.map((g: any) => g.id)
      : []);

  const originCountry: string[] =
    raw.origin_country || [];

  const isAnime =
    forcedType === 'anime' ||
    (
      isTv &&
      genreIds.includes(16) &&
      (
        originCountry.includes('JP') ||
        raw.original_language === 'ja'
      )
    );

  return {
    id: raw.id,

    title:
      raw.title ||
      raw.name ||
      'Sem título',

    mediaType: isAnime
      ? 'anime'
      : isTv
      ? 'tv'
      : 'movie',

    overview: raw.overview || '',

    posterPath: raw.poster_path || null,

    backdropPath: raw.backdrop_path || null,

    voteAverage:
      typeof raw.vote_average === 'number'
        ? raw.vote_average
        : 0,

    releaseDate:
      raw.release_date ||
      raw.first_air_date ||
      '',

    genreIds,

    totalEpisodes:
      raw.number_of_episodes ||
      (isTv ? 12 : 1),
  };
}

// ==========================================
// SERVIÇOS DO TMDB
// ==========================================

export const tmdbApi = {

  // ========================================
  // DESTAQUES DA SEMANA
  // ========================================

  getTrendingAll: async (
    idioma: Idioma = 'pt'
  ): Promise<MediaItem[]> => {
    const language = converterIdioma(idioma);

    const data = await requisicaoTMDB(
      `${BASE_URL}/trending/all/week?language=${language}`
    );

    return (data.results || [])
      .filter(
        (item: any) =>
          item.media_type === 'movie' ||
          item.media_type === 'tv'
      )
      .map((item: any) => mapTmdbItem(item));
  },

  // ========================================
  // BUSCAR POR CATEGORIA
  // ========================================

  discoverByCategory: async (
    category: MediaCategory,
    options?: {
      genreId?: number;
      year?: string;
      sortBy?: string;
      idioma?: Idioma;
    }
  ): Promise<MediaItem[]> => {

    const language = converterIdioma(options?.idioma);

    const sortBy =
      options?.sortBy || 'popularity.desc';

    const yearParamMovie = options?.year
      ? `&primary_release_year=${options.year}`
      : '';

    const yearParamTv = options?.year
      ? `&first_air_date_year=${options.year}`
      : '';

    // FILMES

    if (category === 'movie') {
      const genreParam = options?.genreId
        ? `&with_genres=${options.genreId}`
        : '';

      const data = await requisicaoTMDB(
        `${BASE_URL}/discover/movie?language=${language}&sort_by=${encodeURIComponent(sortBy)}${genreParam}${yearParamMovie}`
      );

      return (data.results || []).map(
        (item: any) => mapTmdbItem(item, 'movie')
      );
    }

    // ANIMES

    if (category === 'anime') {
      const genres = options?.genreId
        ? `16,${options.genreId}`
        : '16';

      const data = await requisicaoTMDB(
        `${BASE_URL}/discover/tv?language=${language}&sort_by=${encodeURIComponent(sortBy)}&with_genres=${genres}&with_original_language=ja${yearParamTv}`
      );

      return (data.results || []).map(
        (item: any) => mapTmdbItem(item, 'anime')
      );
    }

    // SÉRIES

    if (category === 'tv') {
      const genreParam = options?.genreId
        ? `&with_genres=${options.genreId}`
        : '&without_genres=16';

      const data = await requisicaoTMDB(
        `${BASE_URL}/discover/tv?language=${language}&sort_by=${encodeURIComponent(sortBy)}${genreParam}${yearParamTv}`
      );

      return (data.results || []).map(
        (item: any) => mapTmdbItem(item, 'tv')
      );
    }

    // TODOS OS CONTEÚDOS

    const [movies, tvs] = await Promise.all([
      tmdbApi.discoverByCategory('movie', options),
      tmdbApi.discoverByCategory('tv', options),
    ]);

    return [
      ...movies.slice(0, 10),
      ...tvs.slice(0, 10),
    ];
  },

  // ========================================
  // PESQUISAR CONTEÚDOS
  // ========================================

  searchMulti: async (
    query: string,
    category: MediaCategory = 'all',
    idioma: Idioma = 'pt'
  ): Promise<MediaItem[]> => {

    if (!query.trim()) {
      return [];
    }

    const language = converterIdioma(idioma);

    const data = await requisicaoTMDB(
      `${BASE_URL}/search/multi?query=${encodeURIComponent(query)}&language=${language}`
    );

    const mapped: MediaItem[] = (data.results || [])
      .filter(
        (item: any) =>
          item.media_type === 'movie' ||
          item.media_type === 'tv'
      )
      .map((item: any) => mapTmdbItem(item));

    if (category === 'all') {
      return mapped;
    }

    return mapped.filter(
      (item) => item.mediaType === category
    );
  },

  // ========================================
  // DETALHES BÁSICOS DO CONTEÚDO
  // ========================================

  getBasicDetails: async (
    id: number,
    mediaType: 'movie' | 'tv' | 'anime',
    idioma: Idioma = 'pt'
  ): Promise<MediaItem> => {

    const language = converterIdioma(idioma);

    const endpointType =
      mediaType === 'movie' ? 'movie' : 'tv';

    const data = await requisicaoTMDB(
      `${BASE_URL}/${endpointType}/${id}?language=${language}`
    );

    return mapTmdbItem(data, mediaType);
  },

  // ========================================
  // DETALHES COMPLETOS DO CONTEÚDO
  // ========================================

  getDetails: async (
    id: number,
    mediaType: 'movie' | 'tv' | 'anime',
    idioma: Idioma = 'pt'
  ): Promise<{
    item: MediaItem;
    providers: WatchProvider[];
    similar: MediaItem[];
  }> => {

    const language = converterIdioma(idioma);

    const endpointType =
      mediaType === 'movie' ? 'movie' : 'tv';

    const [details, providersData, recommendations] =
      await Promise.all([
        requisicaoTMDB(
          `${BASE_URL}/${endpointType}/${id}?language=${language}`
        ),

        requisicaoTMDB(
          `${BASE_URL}/${endpointType}/${id}/watch/providers`
        ),

        requisicaoTMDB(
          `${BASE_URL}/${endpointType}/${id}/recommendations?language=${language}`
        ),
      ]);

    // ITEM PRINCIPAL

    const item = mapTmdbItem(details, mediaType);

    // PLATAFORMAS DE STREAMING

    const providers: WatchProvider[] =
      providersData.results?.BR?.flatrate || [];

    // RECOMENDAÇÕES

    const similar: MediaItem[] =
      (recommendations.results || []).map(
        (result: any) => mapTmdbItem(result, mediaType)
      );

    return {
      item,
      providers,
      similar,
    };
  },

  // ========================================
  // GÊNEROS
  // ========================================

  getGenres: async (
    idioma: Idioma = 'pt'
  ): Promise<any[]> => {

    const language = converterIdioma(idioma);

    const [movies, tvs] = await Promise.all([
      requisicaoTMDB(
        `${BASE_URL}/genre/movie/list?language=${language}`
      ),

      requisicaoTMDB(
        `${BASE_URL}/genre/tv/list?language=${language}`
      ),
    ]);

    return [
      ...(movies.genres || []),
      ...(tvs.genres || []),
    ];
  },
};
