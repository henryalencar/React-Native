// ==========================================
// TIPO: PESSOA / ATOR
// ==========================================

export interface Pessoa {
  id: number;
  nome: string;
  nome_original: string;
  biografia: string;
  data_nascimento: string | null;
  data_falecimento: string | null;
  local_nascimento: string;
  foto: string | null;
  departamento: string;
  popularidade: number;
  site_oficial: string | null;
  genero: number;
}

// ==========================================
// TIPO: FILMOGRAFIA
// ==========================================

export interface TrabalhoPessoa {
  id: number;
  tipo: 'movie' | 'tv';
  titulo: string;
  titulo_original: string;
  personagem: string;
  funcao: string;
  departamento: string;
  data_lancamento: string;
  nota: number;
  popularidade: number;
  descricao: string;
  poster: string | null;
  backdrop: string | null;
}



export interface PessoaResponse {
  erro: boolean;
  pessoa: Pessoa;
}

export interface FilmografiaResponse {
  erro: boolean;
  total_resultados: number;
  resultados: TrabalhoPessoa[];
}