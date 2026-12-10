
import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVE_USUARIO = '@myEntertainment:usuario';
const PREFIXO_AVATAR = '@pixelCritic:avatar:';

interface UsuarioHook {
  id?: number | string;
  nome?: string;
  foto?: string | null;
  [key: string]: any;
}

export default function useAvatarUsuario(
  carregarAutomaticamente = true
) {
  const [usuario, setUsuario] = useState<UsuarioHook | null>(null);
  const [avatarPersonalizado, setAvatarPersonalizado] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  const atualizar = useCallback(async () => {
    try {
      setCarregando(true);

      const dados = await AsyncStorage.getItem(CHAVE_USUARIO);

      if (!dados) {
        setUsuario(null);
        setAvatarPersonalizado(null);
        return;
      }

      const usuarioSalvo: UsuarioHook = JSON.parse(dados);
      let avatarSalvo: string | null = null;

      if (usuarioSalvo.id !== undefined && usuarioSalvo.id !== null) {
        avatarSalvo = await AsyncStorage.getItem(
          `${PREFIXO_AVATAR}${usuarioSalvo.id}`
        );
      }

      setUsuario(usuarioSalvo);
      setAvatarPersonalizado(avatarSalvo);
    } catch (erro) {
      console.log('Erro ao carregar avatar do usuário:', erro);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (carregarAutomaticamente) {
      atualizar();
    }
  }, [carregarAutomaticamente, atualizar]);

  return {
    usuario,
    avatarPersonalizado,
    fotoPerfil: usuario?.foto || null,
    carregando,
    atualizar,
  };
}
