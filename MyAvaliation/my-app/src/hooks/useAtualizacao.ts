import { useCallback, useState } from 'react';

export default function useAtualizacao() {
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState<Date | null>(null);

  const atualizar = useCallback(async (funcao: () => Promise<any>) => {
    if (atualizando) return;

    try {
      setAtualizando(true);
      setErro(null);

      await funcao();

      setUltimaAtualizacao(new Date());
      return true;
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível atualizar os dados.');
      return false;
    } finally {
      setAtualizando(false);
    }
  }, [atualizando]);

  const limparErro = useCallback(() => {
    setErro(null);
  }, []);

  return {
    atualizando,
    erro,
    ultimaAtualizacao,
    atualizar,
    limparErro,
  };
}