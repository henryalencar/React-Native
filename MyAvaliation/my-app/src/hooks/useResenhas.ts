
import { useCallback, useMemo, useState } from 'react';

export interface ResenhaBase {
  id: number | string;
  nota: number;
  [chave: string]: any;
}

export default function useResenhas<T extends ResenhaBase = ResenhaBase>(
  resenhasIniciais: T[] = []
) {
  const [resenhas, setResenhas] = useState<T[]>(resenhasIniciais);

  const quantidade = resenhas.length;

  const media = useMemo(() => {
    if (resenhas.length === 0) return 0;

    const soma = resenhas.reduce(
      (total, resenha) => total + (Number(resenha.nota) || 0),
      0
    );

    return soma / resenhas.length;
  }, [resenhas]);

  const adicionar = useCallback((resenha: T) => {
    setResenhas((atual) => [resenha, ...atual]);
  }, []);

  const remover = useCallback((id: number | string) => {
    setResenhas((atual) =>
      atual.filter((resenha) => String(resenha.id) !== String(id))
    );
  }, []);

  const atualizar = useCallback((resenhaAtualizada: T) => {
    setResenhas((atual) =>
      atual.map((resenha) =>
        String(resenha.id) === String(resenhaAtualizada.id)
          ? resenhaAtualizada
          : resenha
      )
    );
  }, []);

  const substituir = useCallback((novasResenhas: T[]) => {
    setResenhas(novasResenhas);
  }, []);

  const limpar = useCallback(() => {
    setResenhas([]);
  }, []);

  return {
    resenhas,
    quantidade,
    media,
    adicionar,
    remover,
    atualizar,
    substituir,
    limpar,
    setResenhas,
  };
}
