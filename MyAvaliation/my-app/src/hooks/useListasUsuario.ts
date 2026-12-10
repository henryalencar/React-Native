import { useCallback, useState } from 'react';

export default function useListasUsuario<T = any>(listasIniciais: T[] = []) {
  const [listas, setListas] = useState<T[]>(listasIniciais);

  const adicionar = useCallback((lista: T) => {
    setListas((anteriores) => [...anteriores, lista]);
  }, []);

  const remover = useCallback((identificador: string | number) => {
    setListas((anteriores) =>
      anteriores.filter((lista: any) => lista.id !== identificador)
    );
  }, []);

  const atualizar = useCallback(
    (identificador: string | number, novosDados: Partial<T>) => {
      setListas((anteriores) =>
        anteriores.map((lista: any) =>
          lista.id === identificador
            ? { ...lista, ...novosDados }
            : lista
        )
      );
    },
    []
  );

  const substituir = useCallback((novasListas: T[]) => {
    setListas(novasListas);
  }, []);

  const limpar = useCallback(() => {
    setListas([]);
  }, []);

  return {
    listas,
    quantidade: listas.length,
    adicionar,
    remover,
    atualizar,
    substituir,
    limpar,
    setListas,
  };
}