
import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_URL } from './config';

// STATUS DISPONÍVEIS

export type StatusFavorito =
  | 'quero_ver'
  | 'assistindo'
  | 'concluido'
  | 'abandonado'
  | 'quero_jogar'
  | 'jogando'
  | 'zerado';

// RESPOSTA DA API

export interface Favorito {
  id: string;
  titulo: string;
  categoria: string;
  imagem: string;
  nota: string;
  descricao: string;
  emoji: string;
  cor: string;
  genero: string;
  plataforma: string;
  desenvolvedora: string;
  publicadora: string;
  dataLancamento: string;
  urlJogo: string;
  urlPerfil: string;
  status: StatusFavorito;
}

interface RespostaAPI {
  sucesso: boolean;
  mensagem: string;
  favoritos?: Favorito[];
}

// OBTER TOKEN DO USUÁRIO

async function obterToken(): Promise<string> {
  const token = await AsyncStorage.getItem(
    '@myEntertainment:token'
  );

  if (!token) {
    throw new Error('Usuário não autenticado. Faça login novamente.');
  }

  return token;
}

// LISTAR FAVORITOS

export async function buscarFavoritos(): Promise<Favorito[]> {
  try {
    const token = await obterToken();

    const resposta = await fetch(
      `${API_URL}/favoritos/listar.php`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const dados: RespostaAPI = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Erro ao carregar favoritos.'
      );
    }

    return (dados.favoritos || []).map((item) => ({
      ...item,
      status: item.status || 'quero_ver',
    }));

  } catch (erro) {
    console.error('Erro ao buscar favoritos:', erro);
    throw erro;
  }
}

// CADASTRAR FAVORITO

export async function cadastrarFavorito(
  item: Favorito
): Promise<void> {
  try {
    const token = await obterToken();

    const resposta = await fetch(
      `${API_URL}/favoritos/cadastrar.php`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...item,
          status: item.status || 'quero_ver',
        }),
      }
    );

    const dados: RespostaAPI = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Erro ao cadastrar favorito.'
      );
    }

  } catch (erro) {
    console.error('Erro ao cadastrar favorito:', erro);
    throw erro;
  }
}

// ATUALIZAR STATUS DO FAVORITO

export async function atualizarStatusFavorito(
  id: string,
  status: StatusFavorito
): Promise<void> {
  try {
    const token = await obterToken();

    const resposta = await fetch(
      `${API_URL}/favoritos/atualizarStatus.php`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id,
          status,
        }),
      }
    );

    const dados: RespostaAPI = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Erro ao atualizar status.'
      );
    }

  } catch (erro) {
    console.error('Erro ao atualizar status:', erro);
    throw erro;
  }
}

// REMOVER FAVORITO

export async function removerFavoritoAPI(
  id: string
): Promise<void> {
  try {
    const token = await obterToken();

    const resposta = await fetch(
      `${API_URL}/favoritos/remover.php`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id }),
      }
    );

    const dados: RespostaAPI = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Erro ao remover favorito.'
      );
    }

  } catch (erro) {
    console.error('Erro ao remover favorito:', erro);
    throw erro;
  }
}
