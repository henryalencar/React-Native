
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  Idioma,
  traducoes,
  ChaveTraducao,
} from '../traducoes/idiomas';

interface IdiomaContextoDados {
  idioma: Idioma;
  traduzir: (chave: ChaveTraducao) => string;
  selecionarIdioma: (idioma: Idioma) => void;
}

const CHAVE_IDIOMA = '@pixelCritic:idioma';

const IdiomaContexto = createContext<IdiomaContextoDados>(
  {} as IdiomaContextoDados
);

interface IdiomaProviderProps {
  children: ReactNode;
}

export function IdiomaProvider({ children }: IdiomaProviderProps) {
  const [idioma, setIdioma] = useState<Idioma>('pt');

  useEffect(() => {
    carregarIdioma();
  }, []);

  async function carregarIdioma() {
    try {
      const idiomaSalvo = await AsyncStorage.getItem(CHAVE_IDIOMA);

      if (
        idiomaSalvo === 'pt' ||
        idiomaSalvo === 'en' ||
        idiomaSalvo === 'es'
      ) {
        setIdioma(idiomaSalvo);
      }
    } catch (erro) {
      console.error('Erro ao carregar idioma:', erro);
    }
  }

  async function selecionarIdioma(novoIdioma: Idioma) {
    setIdioma(novoIdioma);

    try {
      await AsyncStorage.setItem(CHAVE_IDIOMA, novoIdioma);
    } catch (erro) {
      console.error('Erro ao salvar idioma:', erro);
    }
  }

  function traduzir(chave: ChaveTraducao): string {
    return traducoes[idioma][chave];
  }

  return (
    <IdiomaContexto.Provider
      value={{
        idioma,
        traduzir,
        selecionarIdioma,
      }}
    >
      {children}
    </IdiomaContexto.Provider>
  );
}

export function useIdioma() {
  const contexto = useContext(IdiomaContexto);

  if (!contexto) {
    throw new Error(
      'useIdioma deve ser usado dentro de IdiomaProvider'
    );
  }

  return contexto;
}
