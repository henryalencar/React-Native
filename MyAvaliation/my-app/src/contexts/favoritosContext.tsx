
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  buscarFavoritos,
  cadastrarFavorito,
  removerFavoritoAPI,
  atualizarStatusFavorito,
  StatusFavorito,
} from '../services/api/favoritosService';

// ==========================================
// ESTRUTURA DE UM FAVORITO
// ==========================================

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

// ==========================================
// ESTRUTURA DO CONTEXTO
// ==========================================

interface FavoritosContextData {
  favoritos: Favorito[];
  carregandoFavoritos: boolean;
  estaAutenticado: boolean;

  carregarFavoritos: () => Promise<void>;

  adicionarFavorito: (item: Favorito) => Promise<void>;

  removerFavorito: (id: string) => Promise<void>;

  verificarFavorito: (id: string) => boolean;

  alternarFavorito: (item: Favorito) => Promise<void>;

  alterarStatus: (
    id: string,
    status: StatusFavorito
  ) => Promise<void>;
}

// ==========================================
// CONTEXTO
// ==========================================

const FavoritosContext = createContext<
  FavoritosContextData | undefined
>(undefined);

// ==========================================
// PROPRIEDADES DO PROVIDER
// ==========================================

interface FavoritosProviderProps {
  children: ReactNode;
}

// ==========================================
// PROVIDER
// ==========================================

export function FavoritosProvider({
  children,
}: FavoritosProviderProps) {

  const [favoritos, setFavoritos] = useState<Favorito[]>([]);

  const [carregandoFavoritos, setCarregandoFavoritos] =
    useState(true);

  const [estaAutenticado, setEstaAutenticado] =
    useState(false);

  // ==========================================
  // IDENTIFICAÇÃO DO USUÁRIO
  // ==========================================

  async function obterDadosAutenticacao(): Promise<{
    token: string;
    usuarioId: string;
  } | null> {

    const token = await AsyncStorage.getItem(
      '@myEntertainment:token'
    );

    const dadosUsuario = await AsyncStorage.getItem(
      '@myEntertainment:usuario'
    );

    if (!token || !dadosUsuario) {
      return null;
    }

    try {

      const usuario = JSON.parse(dadosUsuario);

      if (!usuario?.id) {
        return null;
      }

      return {
        token,
        usuarioId: String(usuario.id),
      };

    } catch {
      return null;
    }
  }

  // ==========================================
  // GARANTIR QUE O USUÁRIO ESTÁ LOGADO
  // ==========================================

  async function exigirAutenticacao(): Promise<string> {

    const autenticacao = await obterDadosAutenticacao();

    if (!autenticacao) {
      setEstaAutenticado(false);

      throw new Error(
        'Entre na sua conta para utilizar sua coleção.'
      );
    }

    setEstaAutenticado(true);

    return autenticacao.usuarioId;
  }

  // ==========================================
  // CACHE INDIVIDUAL POR USUÁRIO
  // ==========================================

  function obterChaveFavoritos(usuarioId: string) {
    return `@myEntertainment:favoritos:${usuarioId}`;
  }

  async function salvarCache(
    lista: Favorito[],
    usuarioId: string
  ) {

    await AsyncStorage.setItem(
      obterChaveFavoritos(usuarioId),
      JSON.stringify(lista)
    );
  }

  // ==========================================
  // NORMALIZAR DADOS
  // ==========================================

  function normalizarFavoritos(
    lista: Favorito[]
  ): Favorito[] {

    if (!Array.isArray(lista)) {
      return [];
    }

    return lista.map((item) => ({
      ...item,
      id: String(item.id),
      status: item.status || 'quero_ver',
    }));
  }

  // ==========================================
  // CARREGAR FAVORITOS
  // ==========================================

  async function carregarFavoritos() {

    setCarregandoFavoritos(true);

    try {

      const autenticacao = await obterDadosAutenticacao();

      // Visitante não possui coleção autenticada.
      // Não utiliza o cache antigo compartilhado.

      if (!autenticacao) {

        setEstaAutenticado(false);
        setFavoritos([]);

        return;
      }

      const { usuarioId } = autenticacao;

      setEstaAutenticado(true);

      const chaveCache = obterChaveFavoritos(usuarioId);

      // Carrega primeiro o cache da conta atual.

      const cache = await AsyncStorage.getItem(chaveCache);

      if (cache) {

        try {

          setFavoritos(
            normalizarFavoritos(JSON.parse(cache))
          );

        } catch {

          await AsyncStorage.removeItem(chaveCache);
          setFavoritos([]);

        }

      } else {

        setFavoritos([]);

      }

      // Busca os dados atualizados no MySQL.

      const favoritosServidor = await buscarFavoritos();

      const listaAtualizada = normalizarFavoritos(
        favoritosServidor
      );

      setFavoritos(listaAtualizada);

      await salvarCache(listaAtualizada, usuarioId);

    } catch (erro) {

      console.error(
        'Erro ao carregar favoritos:',
        erro
      );

      // Se a API falhar, mantém somente o cache
      // pertencente à conta autenticada.

      const autenticacao = await obterDadosAutenticacao();

      if (!autenticacao) {

        setEstaAutenticado(false);
        setFavoritos([]);

        return;
      }

      setEstaAutenticado(true);

      try {

        const cache = await AsyncStorage.getItem(
          obterChaveFavoritos(autenticacao.usuarioId)
        );

        setFavoritos(
          cache
            ? normalizarFavoritos(JSON.parse(cache))
            : []
        );

      } catch {

        setFavoritos([]);

      }

    } finally {

      setCarregandoFavoritos(false);

    }
  }

  // ==========================================
  // VERIFICAR FAVORITO
  // ==========================================

  function verificarFavorito(id: string): boolean {

    return favoritos.some(
      (item) => String(item.id) === String(id)
    );

  }

  // ==========================================
  // ADICIONAR FAVORITO
  // ==========================================

  async function adicionarFavorito(item: Favorito) {

    try {

      const usuarioId = await exigirAutenticacao();

      if (verificarFavorito(item.id)) {
        return;
      }

      const novoFavorito: Favorito = {
        ...item,
        id: String(item.id),
        status: item.status || 'quero_ver',
      };

      // Primeiro salva no servidor.

      await cadastrarFavorito(novoFavorito);

      // Atualiza o estado local.

      const novosFavoritos = [
        ...favoritos,
        novoFavorito,
      ];

      setFavoritos(novosFavoritos);

      // Atualiza o cache da conta atual.

      await salvarCache(novosFavoritos, usuarioId);

    } catch (erro) {

      console.error(
        'Erro ao adicionar favorito:',
        erro
      );

      throw erro;

    }
  }

  // ==========================================
  // REMOVER FAVORITO
  // ==========================================

  async function removerFavorito(id: string) {

    try {

      const usuarioId = await exigirAutenticacao();

      // Primeiro remove do MySQL.

      await removerFavoritoAPI(id);

      // Atualiza o estado local.

      const novosFavoritos = favoritos.filter(
        (item) => String(item.id) !== String(id)
      );

      setFavoritos(novosFavoritos);

      // Atualiza o cache.

      await salvarCache(novosFavoritos, usuarioId);

    } catch (erro) {

      console.error(
        'Erro ao remover favorito:',
        erro
      );

      throw erro;

    }
  }

  // ==========================================
  // ALTERAR STATUS
  // ==========================================

  async function alterarStatus(
    id: string,
    status: StatusFavorito
  ) {

    try {

      const usuarioId = await exigirAutenticacao();

      const favoritoExiste = favoritos.some(
        (item) => String(item.id) === String(id)
      );

      if (!favoritoExiste) {

        throw new Error(
          'Conteúdo não encontrado na sua coleção.'
        );

      }

      // Primeiro atualiza no servidor.

      await atualizarStatusFavorito(id, status);

      // Atualiza o estado local.

      const novosFavoritos = favoritos.map((item) =>
        String(item.id) === String(id)
          ? { ...item, status }
          : item
      );

      setFavoritos(novosFavoritos);

      // Atualiza o cache.

      await salvarCache(novosFavoritos, usuarioId);

    } catch (erro) {

      console.error(
        'Erro ao alterar status:',
        erro
      );

      throw erro;

    }
  }

  // ==========================================
  // ALTERNAR FAVORITO
  // ==========================================

  async function alternarFavorito(item: Favorito) {

    // Verifica o login antes de qualquer interação.

    await exigirAutenticacao();

    if (verificarFavorito(item.id)) {

      await removerFavorito(item.id);

    } else {

      await adicionarFavorito(item);

    }
  }

  // ==========================================
  // CARREGAMENTO INICIAL
  // ==========================================

  useEffect(() => {

    carregarFavoritos();

  }, []);

  // ==========================================
  // PROVIDER
  // ==========================================

  return (
    <FavoritosContext.Provider
      value={{
        favoritos,
        carregandoFavoritos,
        estaAutenticado,
        carregarFavoritos,
        adicionarFavorito,
        removerFavorito,
        verificarFavorito,
        alternarFavorito,
        alterarStatus,
      }}
    >
      {children}
    </FavoritosContext.Provider>
  );
}

// ==========================================
// HOOK PERSONALIZADO
// ==========================================

export function useFavoritos() {

  const contexto = useContext(FavoritosContext);

  if (!contexto) {

    throw new Error(
      'useFavoritos precisa ser utilizado dentro de FavoritosProvider.'
    );

  }

  return contexto;
}
