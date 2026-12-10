
export type MediaCategory = 'all' | 'movie' | 'tv' | 'anime';

export interface MediaItem {
  id: number;
  title: string;
  mediaType: 'movie' | 'tv' | 'anime';
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number;
  releaseDate: string;
  genreIds: number[];
  totalEpisodes: number;
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  display_priority: number;
}

export interface MediaResponse {
  pagina: number;
  total_paginas: number;
  total_resultados: number;
  resultados: MediaItem[];
}
