
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from './config';

// ENDEREÇO DA API DE RESENHAS

const RESENHAS_API_URL =
  `${API_URL.replace(/\/api\/?$/, '')}/resenhas`;

// TIPOS DE CONTEÚDO

export type TipoResenha = 'filme' | 'serie' | 'anime' | 'jogo';

// INTERFACE DA RESENHA

export interface Resenha {
  id: number;
  usuario_id: number;
  nome_usuario: string;
  foto_usuario: string | null;
  conteudo_id: string;
  tipo_conteudo: TipoResenha;
  nota: number;
  comentario: string;
  criado_em: string;
  atualizado_em: string;
}

// RESPOSTA DA LISTAGEM

export interface RespostaResenhas {
  sucesso: boolean;
  mensagem?: string;
  total: number;
  media: number;
  resenhas: Resenha[];
}

// RESPOSTA DAS OPERAÇÕES

interface RespostaOperacao {
  sucesso: boolean;
  mensagem: string;
  id?: number;
}

// OBTER TOKEN

async function obterToken(): Promise<string> {
  const token = await AsyncStorage.getItem(
    '@myEntertainment:token'
  );

  if (!token) {
    throw new Error('Você precisa entrar na sua conta.');
  }

  return token;
}

// LISTAR RESENHAS

export async function listarResenhas(
  conteudoId: string,
  tipoConteudo: TipoResenha
): Promise<RespostaResenhas> {
  try {
    const parametros = new URLSearchParams({
      conteudo_id: conteudoId,
      tipo_conteudo: tipoConteudo,
    });

    const resposta = await fetch(
      `${RESENHAS_API_URL}/listar.php?${parametros.toString()}`
    );

    const dados = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Não foi possível carregar as resenhas.'
      );
    }

    return dados;
  } catch (erro) {
    console.error('Erro ao listar resenhas:', erro);

    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Erro ao carregar resenhas.'
    );
  }
}

// CADASTRAR RESENHA

export async function cadastrarResenha(
  conteudoId: string,
  tipoConteudo: TipoResenha,
  nota: number,
  comentario: string
): Promise<RespostaOperacao> {
  try {
    const token = await obterToken();

    const resposta = await fetch(
      `${RESENHAS_API_URL}/cadastrar.php`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          conteudo_id: conteudoId,
          tipo_conteudo: tipoConteudo,
          nota,
          comentario,
        }),
      }
    );

    const dados = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Não foi possível publicar a resenha.'
      );
    }

    return dados;
  } catch (erro) {
    console.error('Erro ao cadastrar resenha:', erro);

    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Erro ao publicar resenha.'
    );
  }
}

// EDITAR RESENHA

export async function editarResenha(
  id: number,
  nota: number,
  comentario: string
): Promise<RespostaOperacao> {
  try {
    const token = await obterToken();

    const resposta = await fetch(
      `${RESENHAS_API_URL}/editar.php`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id,
          nota,
          comentario,
        }),
      }
    );

    const dados = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Não foi possível editar a resenha.'
      );
    }

    return dados;
  } catch (erro) {
    console.error('Erro ao editar resenha:', erro);

    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Erro ao editar resenha.'
    );
  }
}

// EXCLUIR RESENHA

export async function excluirResenha(
  id: number
): Promise<RespostaOperacao> {
  try {
    const token = await obterToken();

    const resposta = await fetch(
      `${RESENHAS_API_URL}/excluir.php`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id }),
      }
    );

    const dados = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Não foi possível excluir a resenha.'
      );
    }

    return dados;
  } catch (erro) {
    console.error('Erro ao excluir resenha:', erro);

    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Erro ao excluir resenha.'
    );
  }
}



 // ======================================
 // LISTAR MINHAS RESENHAS
 // ======================================

export async function listarMinhasResenhas(): Promise<RespostaResenhas> {
  try {
    const token = await obterToken();

    const resposta = await fetch(
      `${RESENHAS_API_URL}/listarMinhas.php`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      }
    );

    const dados: RespostaResenhas = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Não foi possível carregar suas resenhas.'
      );
    }

    return dados;
  } catch (erro) {
    console.error('Erro ao listar minhas resenhas:', erro);

    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Erro ao carregar suas avaliações.'
    );
  }
}

// ======================================
// LISTAR RESENHAS DE UM USUÁRIO
// ======================================

export async function listarResenhasPorUsuario(
  usuarioId: number
): Promise<RespostaResenhas> {
  try {
    if (!usuarioId || usuarioId <= 0) {
      throw new Error('Identificador de usuário inválido.');
    }

    const token = await AsyncStorage.getItem(
      '@myEntertainment:token'
    );

    const resposta = await fetch(
      `${RESENHAS_API_URL}/listarPorUsuario.php?id=${usuarioId}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
      }
    );

    const dados: RespostaResenhas = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(
        dados.mensagem || 'Não foi possível carregar as resenhas.'
      );
    }

    return dados;

  } catch (erro) {
    console.error('Erro ao listar resenhas do usuário:', erro);

    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Erro ao carregar as resenhas do usuário.'
    );
  }
}
