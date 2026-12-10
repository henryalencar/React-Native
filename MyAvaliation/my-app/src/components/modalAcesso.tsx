
import React from 'react';

import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';

interface ModalAcessoProps {
  visivel: boolean;
  idioma: 'pt' | 'en' | 'es';
  onFechar: () => void;
  onEntrar: () => void;
  onCadastrar: () => void;
}

const TEXTOS = {
  pt: {
    titulo: 'Sua jornada começa aqui!',
    descricao:
      'Crie sua conta gratuitamente para curtir conteúdos, montar sua coleção e compartilhar suas avaliações com a comunidade.',
    cadastrar: 'Criar minha conta',
    entrar: 'Já tenho uma conta',
    continuar: 'Continuar explorando',
  },
  en: {
    titulo: 'Your journey starts here!',
    descricao:
      'Create your free account to like content, build your collection and share your reviews with the community.',
    cadastrar: 'Create my account',
    entrar: 'I already have an account',
    continuar: 'Continue exploring',
  },
  es: {
    titulo: '¡Tu aventura comienza aquí!',
    descricao:
      'Crea tu cuenta gratis para dar me gusta, crear tu colección y compartir tus reseñas con la comunidad.',
    cadastrar: 'Crear mi cuenta',
    entrar: 'Ya tengo una cuenta',
    continuar: 'Seguir explorando',
  },
};

export default function ModalAcesso({
  visivel,
  idioma,
  onFechar,
  onEntrar,
  onCadastrar,
}: ModalAcessoProps) {
  const t = TEXTOS[idioma];

  return (
    <Modal
      visible={visivel}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onFechar}
    >
      <View style={styles.fundo}>
        <View style={styles.cartao}>
          <TouchableOpacity
            style={styles.fechar}
            onPress={onFechar}
          >
            <FontAwesome name="close" size={19} color="#AAA4B8" />
          </TouchableOpacity>

          <View style={styles.icone}>
            <FontAwesome name="user-plus" size={30} color="#FFFFFF" />
          </View>

          <Text style={styles.titulo}>{t.titulo}</Text>

          <Text style={styles.descricao}>{t.descricao}</Text>

          <TouchableOpacity
            style={styles.botaoCadastrar}
            onPress={onCadastrar}
            activeOpacity={0.85}
          >
            <Text style={styles.textoBotaoCadastrar}>
              {t.cadastrar}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.botaoEntrar}
            onPress={onEntrar}
            activeOpacity={0.85}
          >
            <Text style={styles.textoBotaoEntrar}>
              {t.entrar}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.botaoContinuar}
            onPress={onFechar}
          >
            <Text style={styles.textoContinuar}>
              {t.continuar}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  cartao: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: '#1A1724',
    borderRadius: 25,
    padding: 25,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#302B3D',
  },
  fechar: {
    alignSelf: 'flex-end',
    padding: 5,
  },
  icone: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 20,
  },
  titulo: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  descricao: {
    color: '#AAA4B8',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 25,
  },
  botaoCadastrar: {
    width: '100%',
    backgroundColor: '#7C3AED',
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: 'center',
  },
  textoBotaoCadastrar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  botaoEntrar: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#8B5CF6',
    borderRadius: 13,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  textoBotaoEntrar: {
    color: '#C4B5FD',
    fontSize: 14,
    fontWeight: 'bold',
  },
  botaoContinuar: {
    padding: 13,
    marginTop: 5,
  },
  textoContinuar: {
    color: '#AAA4B8',
    fontSize: 13,
  },
});
