
import { API_URL } from './config';
import { fetch as expoFetch } from 'expo/fetch';

// ======================================
// TIPOS
// ======================================

export interface RespostaAPI {
  sucesso: boolean;
  mensagem?: string;
  [chave: string]: any;
}

// ======================================
// FUNÇÃO CENTRAL DE REQUISIÇÃO
// ======================================

async function requisicao(
  endpoint: string,
  token: string,
  metodo: 'GET' | 'POST' = 'GET',
  dados?: Record<string, any>
): Promise<RespostaAPI> {
  try {
    const resposta = await expoFetch(
      `${API_URL}/mensagens/${endpoint}`,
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
      throw new Error(
        `Resposta inválida da API. Código HTTP: ${resposta.status}.`
      );
    }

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
        : 'Não foi possível conectar ao servidor.'
    );
  }
}

// ======================================
// INICIAR CONVERSA
// ======================================

export async function iniciarConversa(
  usuarioId: number,
  token: string
) {
  return requisicao(
    'iniciar_conversa.php',
    token,
    'POST',
    { usuario_id: usuarioId }
  );
}

// ======================================
// ENVIAR MENSAGEM
// ======================================

export async function enviarMensagem(
  conversaId: number,
  mensagem: string,
  token: string
) {
  return requisicao(
    'enviar.php',
    token,
    'POST',
    {
      conversa_id: conversaId,
      mensagem,
    }
  );
}

// ======================================
// LISTAR MENSAGENS
// ======================================

export async function listarMensagens(
  conversaId: number,
  token: string
) {
  return requisicao(
    `listar.php?conversa_id=${conversaId}`,
    token
  );
}

// ======================================
// MARCAR MENSAGENS COMO LIDAS
// ======================================

export async function marcarMensagensLidas(
  conversaId: number,
  token: string
) {
  return requisicao(
    'marcar_lidas.php',
    token,
    'POST',
    { conversa_id: conversaId }
  );
}

// ======================================
// MINHAS CONVERSAS
// ======================================

export async function minhasConversas(token: string) {
  return requisicao(
    'minhas_conversas.php',
    token
  );
}

// ======================================
// BUSCAR USUÁRIOS
// ======================================

export async function buscarUsuarios(
  busca: string,
  token: string
) {
  return requisicao(
    `buscar_usuarios.php?busca=${encodeURIComponent(busca)}`,
    token
  );
}

// ======================================
// OCULTAR CONVERSA
// ======================================

export async function ocultarConversa(
  conversaId: number,
  token: string
) {
  return requisicao(
    'ocultar_conversa.php',
    token,
    'POST',
    { conversa_id: conversaId }
  );
}

// ======================================
// BLOQUEAR USUÁRIO
// ======================================

export async function bloquearUsuario(
  usuarioId: number,
  token: string
) {
  return requisicao(
    'bloquear_usuario.php',
    token,
    'POST',
    { usuario_id: usuarioId }
  );
}

// ======================================
// DESBLOQUEAR USUÁRIO
// ======================================

export async function desbloquearUsuario(
  usuarioId: number,
  token: string
) {
  return requisicao(
    'desbloquear_usuario.php',
    token,
    'POST',
    { usuario_id: usuarioId }
  );
}

// ======================================
// LISTAR USUÁRIOS BLOQUEADOS
// ======================================

export async function listarBloqueados(token: string) {
  return requisicao(
    'listar_bloqueados.php',
    token
  );
}

// ======================================
// CONTAR MENSAGENS NÃO LIDAS
// ======================================

export async function contarNaoLidas(token: string) {
  return requisicao(
    'contar_nao_lidas.php',
    token
  );
}
