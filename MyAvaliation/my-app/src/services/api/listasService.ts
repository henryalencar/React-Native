
import { API_URL } from './config';
import { File } from 'expo-file-system';

// ======================================
// TIPOS
// ======================================

export type PrivacidadeLista = 'publica' | 'privada';

export type TipoConteudoLista =
  | 'filme'
  | 'serie'
  | 'anime'
  | 'jogo';

export interface Lista {
  id: number;
  usuario_id: number;
  nome: string;
  descricao: string | null;
  privacidade: PrivacidadeLista;
  capa: string | null;
  criado_em?: string;
  atualizado_em?: string;
  usuario_nome?: string;
  usuario_foto?: string | null;
  total_itens?: number;
}

export interface ItemLista {
  id: number;
  lista_id: number;
  conteudo_id: string;
  tipo_conteudo: TipoConteudoLista;
  titulo: string;
  imagem: string | null;
  nota: string | null;
  descricao: string | null;
  data_lancamento: string | null;
  genero: string | null;
  adicionado_em?: string;
}

export interface RespostaAPI {
  sucesso: boolean;
  mensagem?: string;
}

export interface RespostaMinhasListas extends RespostaAPI {
  listas: Lista[];
}

export interface RespostaListasPublicas extends RespostaAPI {
  total: number;
  pagina: number;
  limite: number;
  temMais: boolean;
  listas: Lista[];
}

export interface RespostaDetalhesLista extends RespostaAPI {
  lista: Lista;
  total: number;
  pagina: number;
  limite: number;
  temMais: boolean;
  itens: ItemLista[];
}

// ======================================
// DADOS PARA CRIAR E EDITAR LISTAS
// ======================================

export interface DadosLista {
  nome: string;
  descricao: string;
  privacidade: PrivacidadeLista;
  capa: string | null;
}

// ======================================
// DADOS PARA ADICIONAR CONTEÚDO
// ======================================

export interface DadosItemLista {
  lista_id: number;
  conteudo_id: string | number;
  tipo_conteudo: TipoConteudoLista;
  titulo: string;
  imagem: string | null;
  nota: string | number | null;
  descricao: string | null;
  data_lancamento: string | null;
  genero: string | null;
}

// ======================================
// LER RESPOSTA DA API
// ======================================

async function lerResposta<T>(
  resposta: Response
): Promise<T> {
  const texto = await resposta.text();

  try {
    return JSON.parse(texto) as T;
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
// REQUISIÇÃO PADRÃO
// ======================================

async function requisicao<T>(
  endpoint: string,
  metodo: 'GET' | 'POST' = 'GET',
  token?: string,
  dados?: object
): Promise<T> {
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (dados) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const resposta = await fetch(
      `${API_URL}/listas/${endpoint}`,
      {
        method: metodo,
        headers,
        body: dados ? JSON.stringify(dados) : undefined,
      }
    );

    const resultado = await lerResposta<
      T & RespostaAPI
    >(resposta);

    if (!resposta.ok || !resultado.sucesso) {
      throw new Error(
        resultado.mensagem || 'Não foi possível realizar a operação.'
      );
    }

    return resultado;

  } catch (erro) {
    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Não foi possível conectar à API de listas.'
    );
  }
}

// ======================================
// MINHAS LISTAS
// ======================================

export async function listarMinhasListas(
  token: string
): Promise<RespostaMinhasListas> {
  return requisicao<RespostaMinhasListas>(
    'minhasListas.php',
    'GET',
    token
  );
}

// ======================================
// LISTAS PÚBLICAS
// ======================================

export async function listarListasPublicas(
  pagina: number = 1,
  limite: number = 10
): Promise<RespostaListasPublicas> {
  const parametros = new URLSearchParams({
    pagina: String(pagina),
    limite: String(limite),
  });

  return requisicao<RespostaListasPublicas>(
    `listarPublicas.php?${parametros.toString()}`
  );
}

// ======================================
// DETALHES DE UMA LISTA
// ======================================

export async function buscarDetalhesLista(
  listaId: number,
  pagina: number = 1,
  limite: number = 10,
  token?: string
): Promise<RespostaDetalhesLista> {
  const parametros = new URLSearchParams({
    id: String(listaId),
    pagina: String(pagina),
    limite: String(limite),
  });

  return requisicao<RespostaDetalhesLista>(
    `detalhes.php?${parametros.toString()}`,
    'GET',
    token
  );
}

// ======================================
// CRIAR LISTA
// ======================================

export async function criarLista(
  dados: DadosLista,
  token: string
): Promise<RespostaAPI & { lista?: Lista }> {
  return requisicao(
    'criar.php',
    'POST',
    token,
    dados
  );
}

// ======================================
// EDITAR LISTA
// ======================================

export async function editarLista(
  listaId: number,
  dados: DadosLista,
  token: string
): Promise<RespostaAPI> {
  return requisicao(
    'editar.php',
    'POST',
    token,
    {
      lista_id: listaId,
      ...dados,
    }
  );
}

// ======================================
// EXCLUIR LISTA
// ======================================

export async function excluirLista(
  listaId: number,
  token: string
): Promise<RespostaAPI> {
  return requisicao(
    'excluir.php',
    'POST',
    token,
    {
      lista_id: listaId,
    }
  );
}

// ======================================
// ADICIONAR CONTEÚDO À LISTA
// ======================================

export async function adicionarItemLista(
  dados: DadosItemLista,
  token: string
): Promise<RespostaAPI> {
  return requisicao(
    'adicionarItem.php',
    'POST',
    token,
    dados
  );
}

// ======================================
// REMOVER CONTEÚDO DA LISTA
// ======================================

export async function removerItemLista(
  itemId: number,
  token: string
): Promise<RespostaAPI> {
  return requisicao(
    'removerItem.php',
    'POST',
    token,
    {
      item_id: itemId,
    }
  );
}

// ======================================
// EDITAR LISTA COM IMAGEM DA GALERIA
// ======================================

export async function editarListaComImagem(
  listaId: number,
  dados: DadosLista,
  token: string,
  imagem?: {
    uri: string;
    name: string;
    type: string;
  }
): Promise<RespostaAPI> {

  const formulario = new FormData();

  formulario.append('lista_id', String(listaId));
  formulario.append('nome', dados.nome);
  formulario.append('descricao', dados.descricao);
  formulario.append('privacidade', dados.privacidade);
  formulario.append('capa', dados.capa || '');

  // Adiciona a imagem como um arquivo compatível com o Expo
  if (imagem) {
    const arquivo = new File(imagem.uri);

    formulario.append(
      'imagem',
      arquivo,
      imagem.name
    );
  }

  const resposta = await fetch(`${API_URL}/listas/editar.php`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: formulario,
  });

  const resultado = await lerResposta<RespostaAPI>(resposta);

  if (!resposta.ok || !resultado.sucesso) {
    throw new Error(
      resultado.mensagem || 'Não foi possível editar a lista.'
    );
  }

  return resultado;
}

// ======================================
// LISTAR LISTAS PÚBLICAS DE UM USUÁRIO
// ======================================

export async function listarListasPorUsuario(
  usuarioId: number,
  pagina: number = 1,
  limite: number = 10
): Promise<RespostaListasPublicas> {

  if (!usuarioId || usuarioId <= 0) {
    throw new Error('Identificador de usuário inválido.');
  }

  const parametros = new URLSearchParams({
    id: String(usuarioId),
    pagina: String(pagina),
    limite: String(limite),
  });

  const token = await (async () => {
    const { default: AsyncStorage } =
      await import('@react-native-async-storage/async-storage');

    return AsyncStorage.getItem('@myEntertainment:token');
  })();

  return requisicao<RespostaListasPublicas>(
    `listarPorUsuario.php?${parametros.toString()}`,
    'GET',
    token || undefined
  );
}
