import { useCallback, useState } from 'react';

export default function useEstadoCarregamento(
  carregamentoInicial: boolean = false
) {
  const [carregando, setCarregando] = useState(carregamentoInicial);
  const [erro, setErro] = useState<string | null>(null);

  const iniciar = useCallback(() => {
    setErro(null);
    setCarregando(true);
  }, []);

  const finalizar = useCallback(() => {
    setCarregando(false);
  }, []);

  const definirErro = useCallback((mensagem: string) => {
    setErro(mensagem);
    setCarregando(false);
  }, []);

  const limparErro = useCallback(() => {
    setErro(null);
  }, []);

  const resetar = useCallback(() => {
    setCarregando(false);
    setErro(null);
  }, []);

  return {
    carregando,
    erro,
    iniciar,
    finalizar,
    definirErro,
    limparErro,
    resetar,
    setCarregando,
    setErro,
  };
}
