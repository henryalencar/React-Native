
import { FILMES_SERIES_API_URL } from './filmesSeriesConfig';

import {
  MediaItem,
  MediaResponse,
} from '../../types/filmesSeries';

import {
  Pessoa,
  PessoaResponse,
  TrabalhoPessoa,
  FilmografiaResponse,
} from '../../types/pessoa';

// ==========================================
// TIPOS
// ==========================================

export type IdiomaAPI = 'pt' | 'en' | 'es';

interface RawMedia {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  media_type?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  number_of_episodes?: number;
  original_language?: string;
  origin_country?: string[];
}

interface RawCastMember {
  id: number;
  name?: string;
  original_name?: string;
  character?: string;
  profile_path?: string | null;
  order?: number;
}

export interface CastMember {
  id: number;
  nome: string;
  personagem: string;
  foto: string | null;
  ordem: number;
}

export interface DetalheMedia {
  id: number;
  titulo: string;
  descricao: string;
  nota: number;
  imagem: string | null;
  imagem_fundo: string | null;
  data_lancamento: string;
  generos: {
    id: number;
    name: string;
  }[];
  idioma_original: string;
}

// ==========================================
// TIPOS DOS TRAILERS
// ==========================================

export interface TrailerMedia {
  id: string;
  nome: string;
  chave: string;
  site: string;
  tipo: string;
  oficial: boolean;
  idioma: string;
  regiao: string;
  tamanho: number;
  publicado_em: string;
  url: string;
}

// ==========================================
// IDIOMAS
// ==========================================

function converterIdioma(idioma: IdiomaAPI = 'pt'): string {
  const idiomas = {
    pt: 'pt-BR',
    en: 'en-US',
    es: 'es-ES',
  };

  return idiomas[idioma] || 'pt-BR';
}

function adicionarIdioma(
  endpoint: string,
  idioma: IdiomaAPI = 'pt'
): string {
  const separador = endpoint.includes('?') ? '&' : '?';

  return `${endpoint}${separador}idioma=${converterIdioma(idioma)}`;
}

// ==========================================
// CONFIGURAÇÕES DE IMAGENS
// ==========================================

const TMDB_IMAGE_URL = 'https://image.tmdb.org/t/p/w185';

// ==========================================
// CONVERSÃO DE MÍDIA
// ==========================================

function converterMidia(
  item: RawMedia,
  tipoPadrao?: 'movie' | 'tv' | 'anime'
): MediaItem {
  let mediaType: 'movie' | 'tv' | 'anime' =
    tipoPadrao || 'movie';

  if (item.media_type === 'movie' || item.media_type === 'tv') {
    mediaType = item.media_type;
  }

  if (
    mediaType === 'tv' &&
    (
      item.original_language === 'ja' ||
      item.origin_country?.includes('JP')
    )
  ) {
    mediaType = 'anime';
  }

  return {
    id: Number(item.id),
    title:
      item.title ||
      item.name ||
      item.original_title ||
      item.original_name ||
      'Sem título',
    mediaType,
    overview: item.overview || '',
    posterPath: item.poster_path || null,
    backdropPath: item.backdrop_path || null,
    voteAverage: Number(item.vote_average || 0),
    releaseDate:
      item.release_date ||
      item.first_air_date ||
      '',
    genreIds: Array.isArray(item.genre_ids)
      ? item.genre_ids
      : [],
    totalEpisodes: Number(item.number_of_episodes || 0),
  };
}

// ==========================================
// BUSCAR DADOS DA API
// ==========================================

async function buscarDados(
  endpoint: string,
  tipoPadrao?: 'movie' | 'tv' | 'anime',
  idioma: IdiomaAPI = 'pt'
): Promise<MediaResponse> {
  const url =
    `${FILMES_SERIES_API_URL}/${adicionarIdioma(endpoint, idioma)}`;

  const resposta = await fetch(url);

  if (!resposta.ok) {
    throw new Error(
      `Erro ao consultar a API. Código: ${resposta.status}`
    );
  }

  const dados = await resposta.json();

  return {
    pagina: Number(dados.pagina || 1),
    total_paginas: Number(dados.total_paginas || 1),
    total_resultados: Number(dados.total_resultados || 0),
    resultados: Array.isArray(dados.resultados)
      ? dados.resultados.map((item: RawMedia) =>
          converterMidia(item, tipoPadrao)
        )
      : [],
  };
}

// ==========================================
// BUSCAR DETALHES DO FILME OU SÉRIE
// ==========================================

async function getDetalhes(
  id: number | string,
  tipo: 'movie' | 'tv',
  idioma: IdiomaAPI = 'pt'
): Promise<DetalheMedia> {
  const endpoint =
    `detalhes.php?id=${encodeURIComponent(String(id))}&tipo=${tipo}`;

  const url =
    `${FILMES_SERIES_API_URL}/${adicionarIdioma(endpoint, idioma)}`;

  const resposta = await fetch(url);

  if (!resposta.ok) {
    throw new Error(
      `Erro ao buscar detalhes. Código: ${resposta.status}`
    );
  }

  const dados = await resposta.json();

  if (dados.erro) {
    throw new Error(
      dados.mensagem || 'Não foi possível carregar os detalhes.'
    );
  }

  return {
    id: Number(dados.id || id),
    titulo: dados.titulo || '',
    descricao: dados.descricao || '',
    nota: Number(dados.nota || 0),
    imagem: dados.imagem || null,
    imagem_fundo: dados.imagem_fundo || null,
    data_lancamento: dados.data_lancamento || '',
    generos: Array.isArray(dados.generos)
      ? dados.generos
      : [],
    idioma_original: dados.idioma_original || '',
  };
}

// ==========================================
// BUSCAR TRAILERS
// ==========================================

async function getTrailers(
  id: number | string,
  tipo: 'movie' | 'tv',
  idioma: IdiomaAPI = 'pt'
): Promise<TrailerMedia[]> {
  const endpoint =
    `videos.php?id=${encodeURIComponent(String(id))}&tipo=${tipo}`;

  const url =
    `${FILMES_SERIES_API_URL}/${adicionarIdioma(endpoint, idioma)}`;

  const resposta = await fetch(url);

  if (!resposta.ok) {
    throw new Error(
      `Erro ao buscar trailers. Código: ${resposta.status}`
    );
  }

  const dados = await resposta.json();

  if (dados.erro) {
    throw new Error(
      dados.mensagem || 'Não foi possível buscar os trailers.'
    );
  }

  const lista = Array.isArray(dados.trailers)
    ? dados.trailers
    : [];

  const trailers: TrailerMedia[] = lista
    .filter((video: any) =>
      video.site === 'YouTube' &&
      video.key
    )
    .map((video: any) => ({
      id: String(video.id || ''),
      nome: video.name || 'Trailer',
      chave: video.key,
      site: video.site || 'YouTube',
      tipo: video.type || '',
      oficial: Boolean(video.official),
      idioma: video.iso_639_1 || '',
      regiao: video.iso_3166_1 || '',
      tamanho: Number(video.size || 0),
      publicado_em: video.published_at || '',
      url: `https://www.youtube.com/watch?v=${video.key}`,
    }));

  // Priorizar trailers oficiais e trailers completos
  trailers.sort((a, b) => {
    if (a.oficial !== b.oficial) {
      return Number(b.oficial) - Number(a.oficial);
    }

    const trailerA = a.tipo === 'Trailer' ? 1 : 0;
    const trailerB = b.tipo === 'Trailer' ? 1 : 0;

    return trailerB - trailerA;
  });

  return trailers;
}

// ==========================================
// BUSCAR ELENCO
// ==========================================

async function getElenco(
  id: number | string,
  tipo: 'movie' | 'tv' = 'movie',
  idioma: IdiomaAPI = 'pt'
): Promise<CastMember[]> {
  const endpoint =
    `elenco.php?id=${encodeURIComponent(String(id))}&tipo=${tipo}`;

  const url =
    `${FILMES_SERIES_API_URL}/${adicionarIdioma(endpoint, idioma)}`;

  const resposta = await fetch(url);

  if (!resposta.ok) {
    throw new Error(
      `Erro ao buscar elenco. Código: ${resposta.status}`
    );
  }

  const dados = await resposta.json();

  const lista: RawCastMember[] = Array.isArray(dados)
    ? dados
    : Array.isArray(dados.resultados)
      ? dados.resultados
      : Array.isArray(dados.cast)
        ? dados.cast
        : [];

  return lista.map((ator) => ({
    id: Number(ator.id),
    nome: ator.name || ator.original_name || 'Nome desconhecido',
    personagem: ator.character || 'Personagem não informado',
    foto: ator.profile_path
      ? `${TMDB_IMAGE_URL}${ator.profile_path}`
      : null,
    ordem: Number(ator.order || 0),
  })).sort((a, b) => a.ordem - b.ordem);
}

// ==========================================
// BUSCAR PERFIL DA PESSOA / ATOR
// ==========================================

async function getPessoa(
  id: number | string,
  idioma: IdiomaAPI = 'pt'
): Promise<Pessoa> {
  const endpoint =
    `pessoa.php?id=${encodeURIComponent(String(id))}`;

  const url =
    `${FILMES_SERIES_API_URL}/${adicionarIdioma(endpoint, idioma)}`;

  const resposta = await fetch(url);

  if (!resposta.ok) {
    throw new Error(
      `Erro ao buscar perfil da pessoa. Código: ${resposta.status}`
    );
  }

  const dados: PessoaResponse = await resposta.json();

  if (dados.erro || !dados.pessoa) {
    throw new Error('Não foi possível encontrar essa pessoa.');
  }

  return dados.pessoa;
}

// ==========================================
// BUSCAR FILMOGRAFIA DA PESSOA
// ==========================================

async function getFilmografia(
  id: number | string,
  idioma: IdiomaAPI = 'pt'
): Promise<TrabalhoPessoa[]> {
  const endpoint =
    `filmografia.php?id=${encodeURIComponent(String(id))}`;

  const url =
    `${FILMES_SERIES_API_URL}/${adicionarIdioma(endpoint, idioma)}`;

  const resposta = await fetch(url);

  if (!resposta.ok) {
    throw new Error(
      `Erro ao buscar filmografia. Código: ${resposta.status}`
    );
  }

  const dados: FilmografiaResponse = await resposta.json();

  if (dados.erro || !Array.isArray(dados.resultados)) {
    throw new Error('Não foi possível carregar a filmografia.');
  }

  const trabalhos = dados.resultados;

  const unicos = trabalhos.filter((item, index, lista) => {
    return index === lista.findIndex((outro) =>
      outro.id === item.id && outro.tipo === item.tipo
    );
  });

  return unicos;
}

// ==========================================
// BUSCAR FILMES
// ==========================================

async function getFilmes(
  page: number = 1,
  idioma: IdiomaAPI = 'pt'
): Promise<MediaResponse> {
  return buscarDados(
    `filmes.php?page=${page}`,
    'movie',
    idioma
  );
}

// ==========================================
// BUSCAR SÉRIES
// ==========================================

async function getSeries(
  page: number = 1,
  idioma: IdiomaAPI = 'pt'
): Promise<MediaResponse> {
  return buscarDados(
    `series.php?page=${page}`,
    'tv',
    idioma
  );
}

// ==========================================
// BUSCAR ANIMES
// ==========================================

async function getAnimes(
  page: number = 1,
  idioma: IdiomaAPI = 'pt'
): Promise<MediaResponse> {
  return buscarDados(
    `animes.php?page=${page}`,
    'anime',
    idioma
  );
}

// ==========================================
// PESQUISAR
// ==========================================

async function buscar(
  query: string,
  page: number = 1,
  idioma: IdiomaAPI = 'pt'
): Promise<MediaResponse> {
  const pesquisa = encodeURIComponent(query);

  return buscarDados(
    `buscar.php?query=${pesquisa}&page=${page}`,
    undefined,
    idioma
  );
}

// ==========================================
// BUSCAR POR CATEGORIA
// ==========================================

async function getConteudos(
  categoria: 'all' | 'movie' | 'tv' | 'anime',
  page: number = 1,
  idioma: IdiomaAPI = 'pt'
): Promise<MediaResponse> {
  switch (categoria) {
    case 'movie':
      return getFilmes(page, idioma);

    case 'tv':
      return getSeries(page, idioma);

    case 'anime':
      return getAnimes(page, idioma);

    default: {
      const [filmes, series, animes] = await Promise.all([
        getFilmes(page, idioma),
        getSeries(page, idioma),
        getAnimes(page, idioma),
      ]);

      const resultados = [
        ...filmes.resultados,
        ...series.resultados,
        ...animes.resultados,
      ];

      return {
        pagina: page,
        total_paginas: Math.max(
          filmes.total_paginas,
          series.total_paginas,
          animes.total_paginas
        ),
        total_resultados:
          filmes.total_resultados +
          series.total_resultados +
          animes.total_resultados,
        resultados,
      };
    }
  }
}

// ==========================================
// EXPORTAÇÕES
// ==========================================

export const filmesSeriesService = {
  getFilmes,
  getSeries,
  getAnimes,
  buscar,
  getConteudos,
  getDetalhes,
  getTrailers,
  getElenco,
  getPessoa,
  getFilmografia,
};
