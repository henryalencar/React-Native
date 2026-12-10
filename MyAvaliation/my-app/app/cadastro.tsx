
import React, { useState } from 'react';

import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  StatusBar,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';
import { router } from 'expo-router';

import { useTema } from '../src/contexts/temaContext';
import { cadastrarUsuario } from '../src/services/api/usuarioService';

export default function Cadastro() {
  const { cores } = useTema();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmacao, setMostrarConfirmacao] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const [cadastroConcluido, setCadastroConcluido] = useState(false);

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  async function realizarCadastro() {
    if (!nome.trim() || !email.trim() || !senha || !confirmarSenha) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }

    if (senha.length < 8) {
      Alert.alert(
        'Senha inválida',
        'A senha precisa ter pelo menos 8 caracteres.'
      );
      return;
    }

    if (senha !== confirmarSenha) {
      Alert.alert(
        'Senhas diferentes',
        'As senhas não coincidem.'
      );
      return;
    }

    try {
      setCarregando(true);

      const resposta = await cadastrarUsuario(
        nome.trim(),
        email.trim(),
        senha
      );

      if (!resposta.sucesso) {
        Alert.alert(
          'Não foi possível cadastrar',
          resposta.mensagem
        );
        return;
      }

      // Exibe a tela personalizada de sucesso
      setCadastroConcluido(true);

    } catch (erro: any) {
      Alert.alert(
        'Erro',
        erro.message || 'Não foi possível realizar o cadastro.'
      );
    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // TELA DE CADASTRO CONCLUÍDO
  // ==========================================

  if (cadastroConcluido) {
    return (
      <View style={styles.sucessoContainer}>
        <StatusBar
         barStyle="light-content" />

        <View style={styles.sucessoConteudo}>

          <View style={styles.sucessoLogo}>
            <Image
              source={require('../src/assets/logoPixelCritic.png')}
              style={styles.sucessoImagemLogo}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.sucessoNome}>
            PIXELCRITIC
          </Text>

          <View style={styles.iconeSucesso}>
            <FontAwesome
              name="check"
              size={34}
              color="#FFFFFF"
            />
          </View>

          <Text style={styles.sucessoTitulo}>
            Cadastro realizado com sucesso!
          </Text>

          <Text style={styles.sucessoSubtitulo}>
            Seja muito bem-vindo ao PixelCritic, {nome.trim()}!
          </Text>

          <Text style={styles.sucessoDescricao}>
            Sua conta foi criada. Agora você pode descobrir novos
            universos, organizar seus favoritos e compartilhar suas
            experiências com filmes, séries, animes e jogos.
          </Text>

          <View style={styles.sucessoDestaque}>
            <FontAwesome
              name="star"
              size={18}
              color="#A78BFA"
            />

            <Text style={styles.sucessoDestaqueTexto}>
              Sua experiência de entretenimento começa aqui.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.botaoSucesso}
            onPress={() => router.replace('/login')}
            activeOpacity={0.85}
          >
            <Text style={styles.textoBotaoSucesso}>
              FAZER LOGIN
            </Text>

            <FontAwesome
              name="arrow-right"
              size={17}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          <Text style={styles.sucessoRodape}>
            PIXELCRITIC • ASSISTA. AVALIE. DESCUBRA.
          </Text>

        </View>
      </View>
    );
  }

  // ==========================================
  // FORMULÁRIO DE CADASTRO
  // ==========================================

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >

      <ScrollView
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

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

        <View style={styles.topo}>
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
        </View>

        <View style={styles.cabecalho}>
          <Text
            style={[
              styles.titulo,
              { color: cores.texto },
            ]}
          >
            Crie sua conta
          </Text>

          <Text
            style={[
              styles.subtitulo,
              { color: cores.textoSecundario },
            ]}
          >
            Entre para organizar seus filmes, séries e jogos favoritos.
          </Text>
        </View>

        <View style={styles.formulario}>

          <Text style={styles.label}>
            Nome completo
          </Text>

          <View
            style={[
              styles.campo,
              {
                backgroundColor: cores.superficie,
                borderColor: cores.borda,
              },
            ]}
          >
            <FontAwesome
              name="user-o"
              size={18}
              color="#9292A5"
            />

            <TextInput
              style={styles.input}
              placeholder="Digite seu nome"
              placeholderTextColor="#9292A5"
              value={nome}
              onChangeText={setNome}
              autoCapitalize="words"
              autoCorrect={false}
              editable={!carregando}
            />
          </View>

          <Text style={styles.label}>
            E-mail
          </Text>

          <View
            style={[
              styles.campo,
              {
                backgroundColor: cores.superficie,
                borderColor: cores.borda,
              },
            ]}
          >
            <FontAwesome
              name="envelope-o"
              size={17}
              color="#9292A5"
            />

            <TextInput
              style={styles.input}
              placeholder="Digite seu e-mail"
              placeholderTextColor="#9292A5"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!carregando}
            />
          </View>

          <Text style={styles.label}>
            Senha
          </Text>

          <View
            style={[
              styles.campo,
              {
                backgroundColor: cores.superficie,
                borderColor: cores.borda,
              },
            ]}
          >
            <FontAwesome
              name="lock"
              size={20}
              color="#9292A5"
            />

            <TextInput
              style={styles.input}
              placeholder="Mínimo de 8 caracteres"
              placeholderTextColor="#9292A5"
              value={senha}
              onChangeText={setSenha}
              secureTextEntry={!mostrarSenha}
              autoCapitalize="none"
              editable={!carregando}
            />

            <TouchableOpacity
              onPress={() => setMostrarSenha(!mostrarSenha)}
              disabled={carregando}
            >
              <FontAwesome
                name={mostrarSenha ? 'eye-slash' : 'eye'}
                size={18}
                color="#9292A5"
              />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>
            Confirmar senha
          </Text>

          <View
            style={[
              styles.campo,
              {
                backgroundColor: cores.superficie,
                borderColor: cores.borda,
              },
            ]}
          >
            <FontAwesome
              name="lock"
              size={20}
              color="#9292A5"
            />

            <TextInput
              style={styles.input}
              placeholder="Digite sua senha novamente"
              placeholderTextColor="#9292A5"
              value={confirmarSenha}
              onChangeText={setConfirmarSenha}
              secureTextEntry={!mostrarConfirmacao}
              autoCapitalize="none"
              editable={!carregando}
            />

            <TouchableOpacity
              onPress={() =>
                setMostrarConfirmacao(!mostrarConfirmacao)
              }
              disabled={carregando}
            >
              <FontAwesome
                name={mostrarConfirmacao ? 'eye-slash' : 'eye'}
                size={18}
                color="#9292A5"
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.botao,
              carregando && styles.botaoDesativado,
            ]}
            onPress={realizarCadastro}
            disabled={carregando}
            activeOpacity={0.8}
          >
            {carregando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.textoBotao}>
                  CRIAR MINHA CONTA
                </Text>

                <FontAwesome
                  name="arrow-right"
                  size={16}
                  color="#FFFFFF"
                />
              </>
            )}
          </TouchableOpacity>

          <View style={styles.rodape}>
            <Text style={styles.textoRodape}>
              Já possui uma conta?
            </Text>

            <TouchableOpacity
              onPress={() => router.push('/login')}
              disabled={carregando}
            >
              <Text style={styles.link}>
                {' '}Entrar
              </Text>
            </TouchableOpacity>
          </View>

        </View>

        <Text
          style={[
            styles.termos,
            { color: cores.textoSecundario },
          ]}
        >
          Sua experiência de entretenimento começa aqui.
        </Text>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
  },

  conteudo: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 25,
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

  topo: {
    alignItems: 'center',
    marginBottom: 35,
  },

  logo: {
    width: 85,
    height: 85,
    borderRadius: 22,
    backgroundColor: '#1A1724',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    elevation: 5,
    overflow: 'hidden',
  },

  imagemLogo: {
    width: 78,
    height: 78,
  },

  nomeAplicativo: {
    color: '#A78BFA',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  cabecalho: {
    marginBottom: 28,
  },

  titulo: {
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 9,
  },

  subtitulo: {
    fontSize: 14,
    lineHeight: 21,
  },

  formulario: {
    width: '100%',
  },

  label: {
    color: '#A78BFA',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 17,
  },

  campo: {
    height: 55,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },

  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    height: '100%',
  },

  botao: {
    height: 56,
    borderRadius: 14,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 30,
  },

  botaoDesativado: {
    opacity: 0.6,
  },

  textoBotao: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  rodape: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
  },

  textoRodape: {
    color: '#9292A5',
    fontSize: 13,
  },

  link: {
    color: '#A78BFA',
    fontSize: 14,
    fontWeight: '800',
  },

  termos: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 35,
  },

  // ==========================================
  // ESTILOS DA TELA DE SUCESSO
  // ==========================================

  sucessoContainer: {
    flex: 1,
    backgroundColor: '#100E17',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },

  sucessoConteudo: {
    alignItems: 'center',
    width: '100%',
  },

  sucessoLogo: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: '#1A1724',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 14,
    elevation: 8,
  },

  sucessoImagemLogo: {
    width: 90,
    height: 90,
  },

  sucessoNome: {
    color: '#A78BFA',
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 35,
  },

  iconeSucesso: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#16A36A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
    elevation: 8,
  },

  sucessoTitulo: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 35,
    marginBottom: 14,
  },

  sucessoSubtitulo: {
    color: '#A78BFA',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 25,
    marginBottom: 18,
  },

  sucessoDescricao: {
    color: '#AAA4B8',
    fontSize: 14,
    lineHeight: 23,
    textAlign: 'center',
    marginBottom: 28,
  },

  sucessoDestaque: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1A1724',
    borderWidth: 1,
    borderColor: '#302B3D',
    borderRadius: 14,
    padding: 16,
    width: '100%',
    gap: 12,
    marginBottom: 32,
  },

  sucessoDestaqueTexto: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    lineHeight: 20,
  },

  botaoSucesso: {
    width: '100%',
    height: 58,
    borderRadius: 15,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 13,
    elevation: 5,
  },

  textoBotaoSucesso: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
  },

  sucessoRodape: {
    color: '#777184',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
    marginTop: 35,
  },

});
