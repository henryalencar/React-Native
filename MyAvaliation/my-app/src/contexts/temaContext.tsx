
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  coresClaro,
  coresEscuro,
  Cores,
  paletaCores,
  CorTema,
} from '../constants/cores';

type Tema = 'claro' | 'escuro';

interface TemaContextoDados {
  tema: Tema;
  cores: Cores;
  corSelecionada: CorTema;
  coresDisponiveis: typeof paletaCores;
  alternarTema: () => void;
  selecionarCor: (cor: CorTema) => void;
}

const CHAVE_TEMA = '@pixelCritic:tema';
const CHAVE_COR = '@pixelCritic:cor';

const TemaContexto = createContext<TemaContextoDados>(
  {} as TemaContextoDados
);

interface TemaProviderProps {
  children: ReactNode;
}

export function TemaProvider({ children }: TemaProviderProps) {
  const [tema, setTema] = useState<Tema>('escuro');
  const [corSelecionada, setCorSelecionada] =
    useState<CorTema>('roxo');

  useEffect(() => {
    carregarPreferencias();
  }, []);

  async function carregarPreferencias() {
    try {
      const [temaSalvo, corSalva] = await AsyncStorage.multiGet([
        CHAVE_TEMA,
        CHAVE_COR,
      ]);

      if (temaSalvo[1] === 'claro' || temaSalvo[1] === 'escuro') {
        setTema(temaSalvo[1]);
      }

      if (
        corSalva[1] &&
        paletaCores.some((item) => item.id === corSalva[1])
      ) {
        setCorSelecionada(corSalva[1] as CorTema);
      }
    } catch (erro) {
      console.error('Erro ao carregar personalização:', erro);
    }
  }

  async function alternarTema() {
    const novoTema: Tema =
      tema === 'escuro' ? 'claro' : 'escuro';

    setTema(novoTema);

    try {
      await AsyncStorage.setItem(CHAVE_TEMA, novoTema);
    } catch (erro) {
      console.error('Erro ao salvar tema:', erro);
    }
  }

  async function selecionarCor(cor: CorTema) {
    setCorSelecionada(cor);

    try {
      await AsyncStorage.setItem(CHAVE_COR, cor);
    } catch (erro) {
      console.error('Erro ao salvar cor:', erro);
    }
  }

  const coresBase = tema === 'escuro'
    ? coresEscuro
    : coresClaro;

  const paletaSelecionada = paletaCores.find(
    (item) => item.id === corSelecionada
  );

  const cores: Cores = {
    ...coresBase,
    primario: tema === 'escuro'
      ? paletaSelecionada?.corEscura ?? coresBase.primario
      : paletaSelecionada?.cor ?? coresBase.primario,
    primarioClaro: tema === 'escuro'
      ? `${paletaSelecionada?.cor ?? '#8B5CF6'}33`
      : `${paletaSelecionada?.cor ?? '#8B5CF6'}22`,
  };

  return (
    <TemaContexto.Provider
      value={{
        tema,
        cores,
        corSelecionada,
        coresDisponiveis: paletaCores,
        alternarTema,
        selecionarCor,
      }}
    >
      {children}
    </TemaContexto.Provider>
  );
}

export function useTema() {
  const contexto = useContext(TemaContexto);

  if (!contexto) {
    throw new Error(
      'useTema deve ser usado dentro de TemaProvider'
    );
  }

  return contexto;
}
