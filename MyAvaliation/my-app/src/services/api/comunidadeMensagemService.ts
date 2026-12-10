
import { fetch as expoFetch } from 'expo/fetch';
import { API_URL } from './config';

export interface MensagemComunidade {
  id: number;
  comunidade_id: number;
  usuario_id: number;
  usuario_nome: string;
  usuario_foto: string | null;
  mensagem: string;
  criado_em: string;
  atualizado_em: string;
}

interface RespostaAPI<T = unknown> {
  sucesso: boolean;
  mensagem?: string;
  dados?: T;
  mensagens?: MensagemComunidade[];
  pagina?: number;
  limite?: number;
  total?: number;
  total_paginas?: number;
}

async function requisicao<T>(
  endpoint: string,
  token: string,
  metodo: 'GET' | 'POST',
  dados?: Record<string, unknown>
): Promise<T> {
  const resposta = await expoFetch(`${API_URL}${endpoint}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...(dados ? { body: JSON.stringify(dados) } : {}),
  });

  const resultado = await resposta.json() as RespostaAPI<T>;

  if (!resposta.ok || !resultado.sucesso) {
    throw new Error(
      resultado.mensagem || 'Não foi possível realizar a operação.'
    );
  }

  return resultado as T;
}

// LISTAR MENSAGENS
export async function listarMensagensComunidade(
  comunidadeId: number,
  token: string,
  pagina: number = 1,
  limite: number = 30
) {
  const resultado = await requisicao<RespostaAPI>(
    `/comunidades/listar_mensagens.php?comunidade_id=${comunidadeId}&pagina=${pagina}&limite=${limite}`,
    token,
    'GET'
  );

  return {
    mensagens: resultado.mensagens || [],
    total: resultado.total || 0,
    pagina: resultado.pagina || pagina,
    total_paginas: resultado.total_paginas || 0,
  };
}

// ENVIAR MENSAGEM
export async function enviarMensagemComunidade(
  comunidadeId: number,
  mensagem: string,
  token: string
): Promise<MensagemComunidade> {
  const resultado = await requisicao<{
    dados: MensagemComunidade;
  }>(
    '/comunidades/enviar_mensagem.php',
    token,
    'POST',
    {
      comunidade_id: comunidadeId,
      mensagem,
    }
  );

  return resultado.dados;
}

// EDITAR MENSAGEM
export async function editarMensagemComunidade(
  id: number,
  mensagem: string,
  token: string
) {
  return requisicao(
    '/comunidades/editar_mensagem.php',
    token,
    'POST',
    {
      id,
      mensagem,
    }
  );
}

// EXCLUIR MENSAGEM
export async function excluirMensagemComunidade(
  id: number,
  token: string
) {
  return requisicao(
    '/comunidades/excluir_mensagem.php',
    token,
    'POST',
    {
      id,
    }
  );
}
