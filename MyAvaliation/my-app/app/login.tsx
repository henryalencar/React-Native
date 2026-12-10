
import React, { useState } from 'react';

import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { FontAwesome } from '@expo/vector-icons';
import { router } from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTema } from '../src/contexts/temaContext';
import { useFavoritos } from '../src/contexts/favoritosContext';
import { fazerLogin } from '../src/services/api/usuarioService';

export default function Login() {
  const { cores } = useTema();
  const { carregarFavoritos } = useFavoritos();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const [loginConcluido, setLoginConcluido] = useState(false);
  const [nomeUsuario, setNomeUsuario] = useState('');

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  async function entrar() {
    if (!email.trim() || !senha.trim()) {
      Alert.alert(
        'Atenção',
        'Preencha o e-mail e a senha.'
      );
      return;
    }

    try {
      setCarregando(true);

      const resposta = await fazerLogin(
        email.trim(),
        senha
      );

      if (
        !resposta.sucesso ||
        !resposta.usuario ||
        !resposta.token
      ) {
        Alert.alert(
          'Não foi possível entrar',
          resposta.mensagem || 'Verifique seus dados.'
        );
        return;
      }

      // SALVAR DADOS DA SESSÃO

      await AsyncStorage.multiSet([
        [
          '@myEntertainment:usuario',
          JSON.stringify(resposta.usuario),
        ],
        [
          '@myEntertainment:token',
          resposta.token,
        ],
        [
          '@myEntertainment:expiracao',
          resposta.expiracao || '',
        ],
      ]);

      // CARREGAR FAVORITOS

      await carregarFavoritos();

      // MOSTRAR BOAS-VINDAS

      setNomeUsuario(resposta.usuario.nome || 'Usuário');
      setLoginConcluido(true);

    } catch (erro) {
      console.error('Erro no login:', erro);

      Alert.alert(
        'Erro',
        erro instanceof Error
          ? erro.message
          : 'Não foi possível realizar o login.'
      );

    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // TELA DE BOAS-VINDAS
  // ==========================================

  if (loginConcluido) {
    return (
      <View
        style={[
          styles.container,
          styles.containerBoasVindas,
          { backgroundColor: cores.fundo },
        ]}
      >
        <StatusBar style="light" />

        <View style={styles.conteudoBoasVindas}>

          {/* DETALHE SUPERIOR */}

          <View style={styles.detalheSuperior}>
            <View style={styles.linhaDecorativa} />
            <Text style={styles.textoMarca}>
              PIXELCRITIC
            </Text>
            <View style={styles.linhaDecorativa} />
          </View>

          {/* LOGO */}

          <View style={styles.areaLogoSucesso}>
            <View style={styles.bordaLogo}>
              <Image
                source={require('../src/assets/logoPixelCritic.png')}
                style={styles.logoSucesso}
                resizeMode="contain"
              />
            </View>

            <View style={styles.seloSucesso}>
              <FontAwesome
                name="check"
                size={15}
                color="#FFFFFF"
              />
            </View>
          </View>

          {/* MENSAGEM */}

          <View style={styles.mensagemSucesso}>
            <View style={styles.etiquetaSucesso}>
              <FontAwesome
                name="check-circle"
                size={14}
                color="#4ADE80"
              />

              <Text style={styles.textoEtiqueta}>
                ACESSO CONFIRMADO
              </Text>
            </View>

            <Text style={styles.tituloBoasVindas}>
              Que bom ter você
            </Text>

            <Text style={styles.tituloDestaque}>
              de volta!
            </Text>

            <Text style={styles.nomeUsuario}>
              {nomeUsuario} 👋
            </Text>

            <Text style={styles.descricaoBoasVindas}>
              Sua próxima aventura começa agora.
              Descubra, avalie e organize seus filmes,
              séries, animes e jogos favoritos!
            </Text>
          </View>

          {/* BOTÃO DE ENTRADA */}

          <TouchableOpacity
            style={styles.botaoEntrar}
            onPress={() => router.replace('/(tabs)')}
            activeOpacity={0.85}
          >
            <Text style={styles.textoBotaoEntrar}>
              ENTRAR NO PIXELCRITIC
            </Text>

            <FontAwesome
              name="arrow-right"
              size={17}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          {/* RODAPÉ */}

          <Text style={styles.rodapeBoasVindas}>
            ASSISTA. AVALIE. DESCUBRA.
          </Text>

        </View>
      </View>
    );
  }

  // ==========================================
  // TELA DE LOGIN
  // ==========================================

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* BOTÃO VOLTAR */}

        <View style={styles.areaVoltar}>
          <TouchableOpacity
            style={[
              styles.botaoVoltar,
              {
                backgroundColor: cores.superficie,
                borderColor: cores.borda,
              },
            ]}
            onPress={voltar}
            disabled={carregando}
            activeOpacity={0.7}
          >
            <FontAwesome
              name="arrow-left"
              size={18}
              color={cores.texto}
            />

            <Text
              style={[
                styles.textoVoltar,
                { color: cores.texto },
              ]}
            >
              Voltar
            </Text>
          </TouchableOpacity>
        </View>

        {/* CABEÇALHO */}

        <View style={styles.cabecalho}>

          <View style={styles.logo}>
            <Image
              source={require('../src/assets/logoPixelCritic.png')}
              style={styles.imagemLogo}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.nomeAplicativo}>
            PIXELCRITIC
          </Text>

          <Text
            style={[
              styles.subtitulo,
              { color: cores.textoSecundario },
            ]}
          >
            Entre na sua conta e continue sua diversão.
          </Text>

        </View>

        {/* FORMULÁRIO */}

        <View
          style={[
            styles.cartao,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
        >

          <Text
            style={[
              styles.titulo,
              { color: cores.texto },
            ]}
          >
            Bem-vindo de volta!
          </Text>

          <Text
            style={[
              styles.descricao,
              { color: cores.textoSecundario },
            ]}
          >
            Acesse sua conta para continuar.
          </Text>

          {/* E-MAIL */}

          <Text
            style={[
              styles.label,
              { color: cores.texto },
            ]}
          >
            E-mail
          </Text>

          <View
            style={[
              styles.campo,
              {
                backgroundColor: cores.fundo,
                borderColor: cores.borda,
              },
            ]}
          >
            <FontAwesome
              name="envelope-o"
              size={18}
              color={cores.textoSecundario}
            />

            <TextInput
              style={[
                styles.input,
                { color: cores.texto },
              ]}
              placeholder="Digite seu e-mail"
              placeholderTextColor={cores.textoSecundario}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!carregando}
            />
          </View>

          {/* SENHA */}

          <Text
            style={[
              styles.label,
              { color: cores.texto },
            ]}
          >
            Senha
          </Text>

          <View
            style={[
              styles.campo,
              {
                backgroundColor: cores.fundo,
                borderColor: cores.borda,
              },
            ]}
          >
            <FontAwesome
              name="lock"
              size={20}
              color={cores.textoSecundario}
            />

            <TextInput
              style={[
                styles.input,
                { color: cores.texto },
              ]}
              placeholder="Digite sua senha"
              placeholderTextColor={cores.textoSecundario}
              value={senha}
              onChangeText={setSenha}
              secureTextEntry={!mostrarSenha}
              autoCapitalize="none"
              editable={!carregando}
              onSubmitEditing={entrar}
            />

            <TouchableOpacity
              onPress={() => setMostrarSenha(!mostrarSenha)}
              disabled={carregando}
            >
              <FontAwesome
                name={mostrarSenha ? 'eye-slash' : 'eye'}
                size={19}
                color={cores.textoSecundario}
              />
            </TouchableOpacity>
          </View>

          {/* BOTÃO ENTRAR */}

          <TouchableOpacity
            style={[
              styles.botao,
              carregando && styles.botaoDesabilitado,
            ]}
            onPress={entrar}
            disabled={carregando}
            activeOpacity={0.8}
          >
            {carregando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.textoBotao}>
                ENTRAR
              </Text>
            )}
          </TouchableOpacity>

          {/* CADASTRO */}

          <View style={styles.areaCadastro}>
            <Text
              style={[
                styles.textoCadastro,
                { color: cores.textoSecundario },
              ]}
            >
              Ainda não tem uma conta?
            </Text>

            <TouchableOpacity
              onPress={() => router.push('/cadastro')}
              disabled={carregando}
            >
              <Text style={styles.linkCadastro}>
                Cadastre-se
              </Text>
            </TouchableOpacity>
          </View>

        </View>

        {/* RODAPÉ */}

        <Text
          style={[
            styles.rodape,
            { color: cores.textoSecundario },
          ]}
        >
          PIXELCRITIC © 2026
        </Text>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ==========================================
// ESTILOS
// ==========================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
  },

  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 35,
  },

  areaVoltar: {
    width: '100%',
    marginBottom: 20,
  },

  botaoVoltar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },

  textoVoltar: {
    fontSize: 14,
    fontWeight: '600',
  },

  cabecalho: {
    alignItems: 'center',
    marginBottom: 35,
  },

  logo: {
    width: 100,
    height: 100,
    borderRadius: 25,
    backgroundColor: '#1A1724',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    elevation: 5,
    overflow: 'hidden',
  },

  imagemLogo: {
    width: 90,
    height: 90,
  },

  nomeAplicativo: {
    fontSize: 25,
    fontWeight: '900',
    color: '#A78BFA',
    letterSpacing: 1.5,
  },

  subtitulo: {
    fontSize: 14,
    marginTop: 9,
    textAlign: 'center',
  },

  cartao: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 24,
  },

  titulo: {
    fontSize: 25,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  descricao: {
    fontSize: 14,
    marginBottom: 28,
  },

  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 9,
    marginTop: 16,
  },

  campo: {
    height: 55,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
  },

  input: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    marginLeft: 12,
  },

  botao: {
    height: 55,
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
  },

  botaoDesabilitado: {
    opacity: 0.7,
  },

  textoBotao: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1,
  },

  areaCadastro: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 25,
    gap: 5,
  },

  textoCadastro: {
    fontSize: 13,
  },

  linkCadastro: {
    color: '#A78BFA',
    fontSize: 13,
    fontWeight: 'bold',
  },

  rodape: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 35,
    letterSpacing: 1,
  },

  // ========================================
  // BOAS-VINDAS
  // ========================================

  containerBoasVindas: {
    justifyContent: 'center',
    paddingHorizontal: 28,
  },

  conteudoBoasVindas: {
    alignItems: 'center',
    width: '100%',
  },

  detalheSuperior: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    gap: 14,
    marginBottom: 65,
  },

  linhaDecorativa: {
    flex: 1,
    height: 1,
    backgroundColor: '#302B3D',
  },

  textoMarca: {
    color: '#A78BFA',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 3,
  },

  areaLogoSucesso: {
    marginBottom: 38,
    position: 'relative',
  },

  bordaLogo: {
    width: 145,
    height: 145,
    borderRadius: 38,
    backgroundColor: '#1A1724',
    borderWidth: 1,
    borderColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#7C3AED',
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.4,
    shadowRadius: 20,
  },

  logoSucesso: {
    width: 125,
    height: 125,
  },

  seloSucesso: {
    position: 'absolute',
    right: -8,
    bottom: -8,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#16A34A',
    borderWidth: 4,
    borderColor: '#100E17',
    alignItems: 'center',
    justifyContent: 'center',
  },

  mensagemSucesso: {
    alignItems: 'center',
    width: '100%',
  },

  etiquetaSucesso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#163322',
    borderWidth: 1,
    borderColor: '#245D3A',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 30,
    marginBottom: 27,
  },

  textoEtiqueta: {
    color: '#4ADE80',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  tituloBoasVindas: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: '800',
    textAlign: 'center',
  },

  tituloDestaque: {
    color: '#A78BFA',
    fontSize: 34,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 3,
  },

  nomeUsuario: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '700',
    marginTop: 24,
  },

  descricaoBoasVindas: {
    color: '#AAA4B8',
    fontSize: 14,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 17,
    maxWidth: 310,
  },

  botaoEntrar: {
    width: '100%',
    minHeight: 58,
    backgroundColor: '#7C3AED',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginTop: 42,
    paddingHorizontal: 18,
    elevation: 5,
    shadowColor: '#7C3AED',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },

  textoBotaoEntrar: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.7,
  },

  rodapeBoasVindas: {
    color: '#777386',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 45,
  },

});
