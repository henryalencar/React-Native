
import { API_URL } from './config';
import { fetch as expoFetch } from 'expo/fetch';

// ======================================
// TIPOS
// ======================================

export type MensagemComunidade = {
  id: number;
  comunidade_id: number;
  usuario_id: number;
  usuario_nome: string;
  usuario_foto: string | null;
  mensagem: string;
  criado_em: string;
  atualizado_em: string;
};

type RespostaAPI = {
  sucesso: boolean;
  mensagem?: string;
  [chave: string]: any;
};

export type RespostaListarMensagens = {
  sucesso: boolean;
  pagina: number;
  limite: number;
  total: number;
  total_paginas: number;
  mensagens: MensagemComunidade[];
};

export type RespostaEnviarMensagem = {
  sucesso: boolean;
  mensagem: string;
  dados: MensagemComunidade;
};

// ======================================
// REQUISIÇÃO CENTRAL
// ======================================

async function requisicao(
  endpoint: string,
  token: string,
  metodo: 'GET' | 'POST' = 'GET',
  dados?: Record<string, any>
): Promise<RespostaAPI> {
  try {
    const resposta = await expoFetch(
      `${API_URL}/comunidades/${endpoint}`,
      {
        method: metodo,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(metodo === 'POST'
            ? { 'Content-Type': 'application/json' }
            : {}),
        },
        ...(metodo === 'POST' && dados
          ? { body: JSON.stringify(dados) }
          : {}),
      }
    );

    const texto = await resposta.text();

    let resultado: RespostaAPI;

    try {
      resultado = JSON.parse(texto);
    } catch {
      throw new Error('O servidor retornou uma resposta inválida.');
    }

    if (!resposta.ok || !resultado.sucesso) {
      throw new Error(
        resultado.mensagem || 'Não foi possível concluir a operação.'
      );
    }

    return resultado;
  } catch (erro: any) {
    if (erro instanceof Error) {
      throw erro;
    }

    throw new Error('Não foi possível conectar ao servidor.');
  }
}

// ======================================
// LISTAR MENSAGENS
// ======================================

export async function listarMensagensComunidade(
  comunidadeId: number,
  token: string
): Promise<RespostaListarMensagens> {
  const resultado = await requisicao(
    `listar_mensagens.php?comunidade_id=${comunidadeId}`,
    token
  );

  return resultado as RespostaListarMensagens;
}

// ======================================
// ENVIAR MENSAGEM
// ======================================

export async function enviarMensagemComunidade(
  comunidadeId: number,
  mensagem: string,
  token: string
): Promise<RespostaEnviarMensagem> {
  const resultado = await requisicao(
    'enviar_mensagem.php',
    token,
    'POST',
    {
      comunidade_id: comunidadeId,
      mensagem,
    }
  );

  return resultado as RespostaEnviarMensagem;
}
