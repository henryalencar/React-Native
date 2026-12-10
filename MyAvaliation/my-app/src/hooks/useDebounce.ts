
import { useEffect, useState } from 'react';

export default function useDebounce<T>(valor: T, atraso: number = 500): T {
  const [valorDebounced, setValorDebounced] = useState<T>(valor);

  useEffect(() => {
    const temporizador = setTimeout(() => {
      setValorDebounced(valor);
    }, atraso);

    return () => {
      clearTimeout(temporizador);
    };
  }, [valor, atraso]);

  return valorDebounced;
}
