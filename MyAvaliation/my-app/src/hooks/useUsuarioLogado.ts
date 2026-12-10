import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVE_USUARIO = '@myEntertainment:usuario';
const CHAVE_TOKEN = '@myEntertainment:token';

type SessaoUsuario = {
  usuario: any;
  token: string | null;
};

export default function useUsuarioLogado() {
  const [usuario, setUsuario] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  const atualizar = useCallback(async (): Promise<SessaoUsuario | null> => {
    try {
      setCarregando(true);

      const dados = await AsyncStorage.multiGet([
        CHAVE_USUARIO,
        CHAVE_TOKEN,
      ]);

      const dadosUsuario = dados[0][1];
      const tokenSalvo = dados[1][1];
      const usuarioSalvo = dadosUsuario ? JSON.parse(dadosUsuario) : null;

      setUsuario(usuarioSalvo);
      setToken(tokenSalvo);

      return { usuario: usuarioSalvo, token: tokenSalvo };
    } catch (erro) {
      console.log('Erro ao verificar sessão:', erro);
      setUsuario(null);
      setToken(null);
      return null;
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    atualizar();
  }, [atualizar]);

  return {
    usuario,
    token,
    logado: !!usuario && !!token,
    carregando,
    atualizar,
  };
}
