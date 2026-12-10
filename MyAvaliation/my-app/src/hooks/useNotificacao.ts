import { useCallback, useEffect, useState } from 'react';

type TipoNotificacao = 'sucesso' | 'erro' | 'aviso' | 'info';

interface Notificacao {
  mensagem: string;
  tipo: TipoNotificacao;
}

export default function useNotificacao(tempo = 3500) {
  const [notificacao, setNotificacao] = useState<Notificacao | null>(null);

  const mostrar = useCallback(
    (mensagem: string, tipo: TipoNotificacao = 'info') => {
      setNotificacao({ mensagem, tipo });
    },
    []
  );

  const sucesso = useCallback((mensagem: string) => {
    setNotificacao({ mensagem, tipo: 'sucesso' });
  }, []);

  const erro = useCallback((mensagem: string) => {
    setNotificacao({ mensagem, tipo: 'erro' });
  }, []);

  const aviso = useCallback((mensagem: string) => {
    setNotificacao({ mensagem, tipo: 'aviso' });
  }, []);

  const info = useCallback((mensagem: string) => {
    setNotificacao({ mensagem, tipo: 'info' });
  }, []);

  const fechar = useCallback(() => {
    setNotificacao(null);
  }, []);

  useEffect(() => {
    if (!notificacao || tempo <= 0) return;

    const timer = setTimeout(() => {
      setNotificacao(null);
    }, tempo);

    return () => clearTimeout(timer);
  }, [notificacao, tempo]);

  return {
    notificacao,
    mostrar,
    sucesso,
    erro,
    aviso,
    info,
    fechar,
    visivel: !!notificacao,
  };
}