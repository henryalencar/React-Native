
import { API_URL } from './config';

import { fetch as expoFetch } from 'expo/fetch';
import { File } from 'expo-file-system';

// ======================================
// INTERFACES
// ======================================

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  foto: string | null;
  biografia?: string | null;
  perfil_privado?: boolean;
}

export interface PerfilUsuario {
  id: number;
  nome: string;
  foto: string | null;
  biografia?: string | null;
}

export interface RespostaPerfil {
  sucesso: boolean;
  mensagem?: string;
  perfil_privado?: boolean;
  proprio_perfil?: boolean;
  usuario?: PerfilUsuario;
}

interface RespostaUsuario {
  sucesso: boolean;
  mensagem: string;
  usuario?: Usuario;
  token?: string;
  expiracao?: string;
}

// ======================================
// LEITURA SEGURA DA RESPOSTA DA API
// ======================================

async function lerResposta(
  resposta: Response
): Promise<RespostaUsuario> {
  const texto = await resposta.text();

  try {
    return JSON.parse(texto);
  } catch {
    const inicio = texto.substring(0, 180).replace(/\s+/g, ' ');

    throw new Error(
      `A API retornou uma resposta que não é JSON. ` +
      `Código HTTP: ${resposta.status}. ` +
      `Resposta recebida: ${inicio || 'Vazia'}`
    );
  }
}

// ======================================
// CADASTRAR USUÁRIO
// ======================================

export async function cadastrarUsuario(
  nome: string,
  email: string,
  senha: string
): Promise<RespostaUsuario> {
  try {
    const resposta = await fetch(
      `${API_URL}/usuarios/cadastrar.php`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nome,
          email,
          senha,
        }),
      }
    );

    return await lerResposta(resposta);
  } catch (erro) {
    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Não foi possível realizar o cadastro.'
    );
  }
}

// ======================================
// FAZER LOGIN
// ======================================

export async function fazerLogin(
  email: string,
  senha: string
): Promise<RespostaUsuario> {
  try {
    const resposta = await fetch(
      `${API_URL}/usuarios/login.php`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          senha,
        }),
      }
    );

    return await lerResposta(resposta);
  } catch (erro) {
    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Não foi possível realizar o login.'
    );
  }
}

// ======================================
// BUSCAR PERFIL DE USUÁRIO
// ======================================

export async function buscarPerfilUsuario(
  id: number,
  token?: string
): Promise<RespostaPerfil> {
  try {
    const cabecalhos: Record<string, string> = {};

    if (token) {
      cabecalhos.Authorization = `Bearer ${token}`;
    }

    const resposta = await fetch(
      `${API_URL}/usuarios/perfil.php?id=${id}`,
      {
        method: 'GET',
        headers: cabecalhos,
      }
    );

    const texto = await resposta.text();

    let resultado: RespostaPerfil;

    try {
      resultado = JSON.parse(texto);
    } catch {
      throw new Error(
        `A API retornou uma resposta inválida. Código HTTP: ${resposta.status}.`
      );
    }

    if (!resposta.ok || !resultado.sucesso) {
      throw new Error(
        resultado.mensagem || 'Não foi possível buscar o perfil.'
      );
    }

    return resultado;

  } catch (erro) {
    console.error('Erro ao buscar perfil:', erro);

    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Não foi possível buscar o perfil.'
    );
  }
}

// ======================================
// ATUALIZAR PERFIL
// ======================================

export async function atualizarPerfil(
  nome: string,
  biografia: string,
  token: string,
  fotoUri: string | null,
  perfilPrivado?: boolean
): Promise<RespostaUsuario> {
  try {
    const dados = new FormData();

    dados.append('nome', nome);
    dados.append('biografia', biografia);

    if (perfilPrivado !== undefined) {
      dados.append('perfil_privado', perfilPrivado ? '1' : '0');
    }

    if (fotoUri && !fotoUri.startsWith('http')) {
      const arquivo = new File(fotoUri);

      if (!arquivo.exists) {
        throw new Error('A imagem selecionada não foi encontrada.');
      }

      if (!arquivo.size) {
        throw new Error('A imagem selecionada está vazia.');
      }

      dados.append('foto', arquivo);
    }

    const resposta = await expoFetch(
      `${API_URL}/usuarios/atualizar.php`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: dados,
      }
    );

    const resultado = await lerResposta(resposta);

    if (!resposta.ok || !resultado.sucesso) {
      throw new Error(
        resultado.mensagem || 'Erro ao atualizar perfil.'
      );
    }

    return resultado;

  } catch (erro) {
    console.error('Erro ao atualizar perfil:', erro);

    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Não foi possível atualizar o perfil.'
    );
  }
}
