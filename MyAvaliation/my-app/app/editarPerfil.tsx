
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  StatusBar,
  Image,
  Switch,
  Modal,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

import { useTema } from '../src/contexts/temaContext';
import {
  Usuario,
  atualizarPerfil,
} from '../src/services/api/usuarioService';

const CHAVE_USUARIO = '@myEntertainment:usuario';
const CHAVE_TOKEN = '@myEntertainment:token';
const CHAVE_AVATAR = '@pixelCritic:avatar:';

const AVATARES = [
  { id: 'gamer', emoji: '🎮', cor: '#6D28D9', nome: 'Gamer' },
  { id: 'raposa', emoji: '🦊', cor: '#EA580C', nome: 'Raposa' },
  { id: 'panda', emoji: '🐼', cor: '#475569', nome: 'Panda' },
  { id: 'gato', emoji: '🐱', cor: '#DB2777', nome: 'Gato' },
  { id: 'leao', emoji: '🦁', cor: '#CA8A04', nome: 'Leão' },
  { id: 'alien', emoji: '👾', cor: '#7C3AED', nome: 'Alien' },
  { id: 'robo', emoji: '🤖', cor: '#0284C7', nome: 'Robô' },
  { id: 'coruja', emoji: '🦉', cor: '#92400E', nome: 'Coruja' },
  { id: 'sapo', emoji: '🐸', cor: '#16A34A', nome: 'Sapo' },
  { id: 'lobo', emoji: '🐺', cor: '#64748B', nome: 'Lobo' },
  { id: 'polvo', emoji: '🐙', cor: '#9333EA', nome: 'Polvo' },
  { id: 'unicornio', emoji: '🦄', cor: '#DB2777', nome: 'Unicórnio' },
  { id: 'astronauta-homem', emoji: '👨‍🚀', cor: '#1D4ED8', nome: 'Astronauta' },
  { id: 'astronauta-mulher', emoji: '👩‍🚀', cor: '#9333EA', nome: 'Astronauta' },
  { id: 'programador', emoji: '👨‍💻', cor: '#0369A1', nome: 'Programador' },
  { id: 'programadora', emoji: '👩‍💻', cor: '#DB2777', nome: 'Programadora' },
  { id: 'artista-homem', emoji: '👨‍🎨', cor: '#C2410C', nome: 'Artista' },
  { id: 'artista-mulher', emoji: '👩‍🎨', cor: '#BE185D', nome: 'Artista' },
  { id: 'chef-homem', emoji: '👨‍🍳', cor: '#15803D', nome: 'Chef' },
  { id: 'chef-mulher', emoji: '👩‍🍳', cor: '#CA8A04', nome: 'Chef' },
  { id: 'mago', emoji: '🧙‍♂️', cor: '#166534', nome: 'Mago' },
  { id: 'maga', emoji: '🧙‍♀️', cor: '#A21CAF', nome: 'Maga' },
  { id: 'heroi', emoji: '🦸‍♂️', cor: '#B91C1C', nome: 'Super-herói' },
  { id: 'heroina', emoji: '🦸‍♀️', cor: '#7C3AED', nome: 'Super-heroína' },
];

export default function EditarPerfil() {
  const { cores } = useTema();

  const [nome, setNome] = useState('');
  const [biografia, setBiografia] = useState('');
  const [foto, setFoto] = useState<string | null>(null);
  const [avatarSelecionado, setAvatarSelecionado] = useState<string | null>(null);
  const [usuarioId, setUsuarioId] = useState<number | null>(null);

  const [perfilPrivado, setPerfilPrivado] = useState(false);
  const [paginaAvatar, setPaginaAvatar] = useState(0);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // MODAL DE SUCESSO
  const [mostrarSucesso, setMostrarSucesso] = useState(false);

  useEffect(() => {
    carregarUsuario();
  }, []);

  // ======================================
  // CARREGAR USUÁRIO
  // ======================================

  async function carregarUsuario() {
    try {
      const dados = await AsyncStorage.getItem(CHAVE_USUARIO);

      if (!dados) {
        Alert.alert('Atenção', 'Faça login para editar seu perfil.');
        router.replace('/login');
        return;
      }

      const usuario: Usuario = JSON.parse(dados);

      setUsuarioId(usuario.id);
      setNome(usuario.nome || '');
      setBiografia(usuario.biografia || '');
      setFoto(usuario.foto || null);
      setPerfilPrivado(Boolean(usuario.perfil_privado));

      const avatarSalvo = await AsyncStorage.getItem(
        `${CHAVE_AVATAR}${usuario.id}`
      );

      setAvatarSelecionado(avatarSalvo);
    } catch (erro) {
      Alert.alert('Erro', 'Não foi possível carregar seu perfil.');
    } finally {
      setCarregando(false);
    }
  }

  // ======================================
  // ESCOLHER FOTO
  // ======================================

  async function escolherFoto() {
    try {
      const permissao =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissao.granted) {
        Alert.alert(
          'Permissão necessária',
          'Precisamos de acesso à galeria para você escolher sua foto.'
        );
        return;
      }

      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!resultado.canceled && resultado.assets.length > 0) {
        setFoto(resultado.assets[0].uri);
        setAvatarSelecionado(null);
      }
    } catch (erro) {
      Alert.alert('Erro', 'Não foi possível abrir sua galeria.');
    }
  }

  // ======================================
  // SELECIONAR AVATAR
  // ======================================

  function selecionarAvatar(id: string) {
    setAvatarSelecionado(id);
    setFoto(null);
  }

  // ======================================
  // RENDERIZAR AVATAR
  // ======================================

  function renderAvatar(avatar: (typeof AVATARES)[number]) {
    const selecionado = avatarSelecionado === avatar.id;

    return (
      <TouchableOpacity
        key={avatar.id}
        style={[
          styles.itemAvatar,
          {
            backgroundColor: avatar.cor,
            borderColor: selecionado ? '#FFFFFF' : 'transparent',
            borderWidth: selecionado ? 3 : 0,
            transform: [{ scale: selecionado ? 1.06 : 1 }],
          },
        ]}
        onPress={() => selecionarAvatar(avatar.id)}
        activeOpacity={0.8}
        disabled={salvando}
      >
        <Text style={styles.emojiAvatar}>{avatar.emoji}</Text>

        {selecionado && (
          <View style={styles.seloSelecionado}>
            <FontAwesome name="check" size={11} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    );
  }

  // ======================================
  // SALVAR PERFIL
  // ======================================

  async function salvarPerfil() {
    if (!nome.trim()) {
      Alert.alert('Atenção', 'Informe seu nome.');
      return;
    }

    if (nome.trim().length < 3) {
      Alert.alert(
        'Atenção',
        'Seu nome precisa ter pelo menos 3 caracteres.'
      );
      return;
    }

    if (biografia.length > 250) {
      Alert.alert(
        'Atenção',
        'A biografia pode ter até 250 caracteres.'
      );
      return;
    }

    try {
      setSalvando(true);

      const token = await AsyncStorage.getItem(CHAVE_TOKEN);

      if (!token) {
        Alert.alert('Sessão expirada', 'Faça login novamente.');
        router.replace('/login');
        return;
      }

      const resposta = await atualizarPerfil(
        nome.trim(),
        biografia.trim(),
        token,
        foto,
        perfilPrivado
      );

      if (!resposta.sucesso || !resposta.usuario) {
        Alert.alert(
          'Não foi possível salvar',
          resposta.mensagem || 'Tente novamente.'
        );
        return;
      }

      // ATUALIZAR DADOS LOCAIS

      await AsyncStorage.setItem(
        CHAVE_USUARIO,
        JSON.stringify(resposta.usuario)
      );

      // SALVAR AVATAR ESCOLHIDO

      if (usuarioId !== null) {
        if (avatarSelecionado) {
          await AsyncStorage.setItem(
            `${CHAVE_AVATAR}${usuarioId}`,
            avatarSelecionado
          );
        } else {
          await AsyncStorage.removeItem(
            `${CHAVE_AVATAR}${usuarioId}`
          );
        }
      }

      // EXIBIR MODAL PERSONALIZADO DE SUCESSO

      setMostrarSucesso(true);

    } catch (erro) {
      Alert.alert(
        'Erro',
        erro instanceof Error
          ? erro.message
          : 'Não foi possível atualizar o perfil.'
      );
    } finally {
      setSalvando(false);
    }
  }

  // ======================================
  // AVATARES E PAGINAÇÃO
  // ======================================

  const avatarAtual = AVATARES.find(
    (avatar) => avatar.id === avatarSelecionado
  );

  const avataresPagina = AVATARES.slice(
    paginaAvatar * 12,
    paginaAvatar * 12 + 12
  );

  // ======================================
  // CARREGAMENTO
  // ======================================

  if (carregando) {
    return (
      <View style={[styles.carregando, { backgroundColor: cores.fundo }]}>
        <ActivityIndicator size="large" color={cores.primario} />

        <Text style={{ color: cores.texto, marginTop: 12 }}>
          Carregando perfil...
        </Text>
      </View>
    );
  }

  // ======================================
  // TELA
  // ======================================

  return (
    <View style={[styles.container, { backgroundColor: cores.fundo }]}>
      <StatusBar
        barStyle={
          cores.texto === '#FFFFFF' ? 'light-content' : 'dark-content'
        }
      />

      {/* MODAL DE SUCESSO */}

      <Modal
        visible={mostrarSucesso}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          setMostrarSucesso(false);
          router.back();
        }}
      >
        <View style={styles.fundoModalSucesso}>
          <View
            style={[
              styles.cartaoModalSucesso,
              {
                backgroundColor: cores.cartao,
                borderColor: cores.borda,
              },
            ]}
          >
            <View style={styles.detalheModalSucesso} />

            <View style={styles.iconeSucesso}>
              <FontAwesome
                name="check"
                size={35}
                color="#FFFFFF"
              />
            </View>

            <View style={styles.etiquetaSucesso}>
              <FontAwesome
                name="check-circle"
                size={12}
                color="#4ADE80"
              />

              <Text style={styles.textoEtiquetaSucesso}>
                OPERAÇÃO CONCLUÍDA
              </Text>
            </View>

            <Text
              style={[
                styles.tituloModalSucesso,
                { color: cores.texto },
              ]}
            >
              Perfil atualizado com sucesso!
            </Text>

            <Text
              style={[
                styles.descricaoModalSucesso,
                { color: cores.textoSecundario },
              ]}
            >
              Suas alterações foram salvas. Aproveite sua experiência
              personalizada no PixelCritic!
            </Text>

            <View
              style={[
                styles.linhaModalSucesso,
                { backgroundColor: cores.borda },
              ]}
            />

            <TouchableOpacity
              style={styles.botaoModalSucesso}
              activeOpacity={0.85}
              onPress={() => {
                setMostrarSucesso(false);
                router.back();
              }}
            >
              <Text style={styles.textoBotaoModalSucesso}>
                Continuar
              </Text>

              <FontAwesome
                name="arrow-right"
                size={15}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            <Text
              style={[
                styles.rodapeModalSucesso,
                { color: cores.textoSecundario },
              ]}
            >
              PIXELCRITIC • SUA EXPERIÊNCIA, SEU UNIVERSO
            </Text>
          </View>
        </View>
      </Modal>

      {/* CABEÇALHO */}

      <View style={styles.cabecalho}>
        <TouchableOpacity
          style={[
            styles.botaoVoltar,
            {
              backgroundColor: cores.cartao,
              borderColor: cores.borda,
            },
          ]}
          onPress={() => router.back()}
          disabled={salvando}
        >
          <FontAwesome name="arrow-left" size={18} color={cores.texto} />
        </TouchableOpacity>

        <View style={styles.tituloContainer}>
          <Text style={[styles.titulo, { color: cores.texto }]}>
            Editar perfil
          </Text>

          <Text style={[styles.subtitulo, { color: cores.textoSecundario }]}>
            Personalize sua identidade no PixelCritic
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.conteudo}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: cores.cartao,
              borderColor: cores.borda,
            },
          ]}
        >
          {/* PRÉ-VISUALIZAÇÃO */}

          <View
            style={[
              styles.areaFoto,
              {
                backgroundColor: avatarAtual?.cor || '#7C3AED',
              },
            ]}
          >
            {avatarAtual ? (
              <Text style={styles.emojiPreview}>
                {avatarAtual.emoji}
              </Text>
            ) : foto ? (
              <Image source={{ uri: foto }} style={styles.avatarImagem} />
            ) : (
              <View style={styles.avatarSemFoto}>
                <FontAwesome name="user" size={42} color="#FFFFFF" />
              </View>
            )}
          </View>

          <Text style={[styles.nomePreview, { color: cores.texto }]}>
            {nome.trim() || 'Seu nome'}
          </Text>

          <Text style={[styles.perfilPreview, { color: cores.textoSecundario }]}>
            Membro PixelCritic
          </Text>

          <View style={styles.divisor} />

          {/* FOTO PESSOAL */}

          <View style={styles.cabecalhoAvatares}>
            <Text style={[styles.etiqueta, { color: cores.texto }]}>
              SUA FOTO DE PERFIL
            </Text>

            <FontAwesome name="camera" size={20} color={cores.primario} />
          </View>

          <Text
            style={[
              styles.descricaoAvatares,
              { color: cores.textoSecundario },
            ]}
          >
            Escolha uma foto da galeria do seu celular para usar como perfil.
          </Text>

          <TouchableOpacity
            style={[
              styles.botaoFoto,
              {
                borderColor: cores.primario,
                backgroundColor: cores.fundo,
              },
            ]}
            onPress={escolherFoto}
            activeOpacity={0.8}
            disabled={salvando}
          >
            <FontAwesome name="image" size={18} color={cores.primario} />

            <Text style={[styles.textoBotaoFoto, { color: cores.texto }]}>
              Escolher foto do celular
            </Text>
          </TouchableOpacity>

          {foto && !avatarSelecionado && (
            <TouchableOpacity
              onPress={() => setFoto(null)}
              style={styles.botaoRemoverFoto}
              disabled={salvando}
            >
              <FontAwesome name="times-circle" size={14} color="#EF4444" />

              <Text style={styles.textoRemoverFoto}>
                Remover foto
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.divisor} />

          {/* GALERIA DE AVATARES */}

          <View style={styles.cabecalhoAvatares}>
            <Text style={[styles.etiqueta, { color: cores.texto }]}>
              ESCOLHA SEU AVATAR
            </Text>

            <FontAwesome name="smile-o" size={20} color={cores.primario} />
          </View>

          <Text
            style={[
              styles.descricaoAvatares,
              { color: cores.textoSecundario },
            ]}
          >
            Prefere não usar uma foto pessoal? Escolha um personagem para
            representar seu perfil.
          </Text>

          {/* NAVEGAÇÃO DAS PÁGINAS */}

          <View style={styles.navegacaoAvatares}>
            <TouchableOpacity
              style={[
                styles.botaoPagina,
                {
                  backgroundColor: cores.fundo,
                  borderColor: cores.borda,
                },
                paginaAvatar === 0 && styles.botaoDesativado,
              ]}
              onPress={() => setPaginaAvatar(0)}
              disabled={paginaAvatar === 0 || salvando}
              activeOpacity={0.7}
            >
              <FontAwesome
                name="chevron-left"
                size={14}
                color={cores.texto}
              />
            </TouchableOpacity>

            <Text style={[styles.textoPagina, { color: cores.texto }]}>
              Página {paginaAvatar + 1} de 2
            </Text>

            <TouchableOpacity
              style={[
                styles.botaoPagina,
                {
                  backgroundColor: cores.fundo,
                  borderColor: cores.borda,
                },
                paginaAvatar === 1 && styles.botaoDesativado,
              ]}
              onPress={() => setPaginaAvatar(1)}
              disabled={paginaAvatar === 1 || salvando}
              activeOpacity={0.7}
            >
              <FontAwesome
                name="chevron-right"
                size={14}
                color={cores.texto}
              />
            </TouchableOpacity>
          </View>

          {/* AVATARES */}

          <View style={styles.gradeAvatares}>
            {avataresPagina.map(renderAvatar)}
          </View>

          <Text style={[styles.dicaAvatares, { color: cores.textoSecundario }]}>
            {paginaAvatar === 0
              ? 'Veja os outros personagens na próxima página.'
              : 'Você está vendo os outros personagens.'}
          </Text>

          {avatarAtual && (
            <Text style={styles.avatarEscolhido}>
              <Text style={{ color: cores.textoSecundario }}>
                Avatar selecionado:
              </Text>{' '}
              {avatarAtual.nome}
            </Text>
          )}


          {/* INFORMAÇÕES PESSOAIS */}

          <Text style={[styles.etiqueta, { color: cores.texto }]}>
            INFORMAÇÕES PESSOAIS
          </Text>

          <Text style={[styles.label, { color: cores.texto }]}>
            Nome completo
          </Text>

          <View
            style={[
              styles.campoContainer,
              {
                backgroundColor: cores.fundo,
                borderColor: cores.borda,
              },
            ]}
          >
            <FontAwesome
              name="user-o"
              size={17}
              color={cores.textoSecundario}
            />

            <TextInput
              style={[styles.input, { color: cores.texto }]}
              value={nome}
              onChangeText={setNome}
              placeholder="Digite seu nome"
              placeholderTextColor={cores.textoSecundario}
              maxLength={80}
              editable={!salvando}
            />
          </View>

          <Text style={[styles.label, { color: cores.texto }]}>
            Biografia
          </Text>

          <View
            style={[
              styles.biografiaContainer,
              {
                backgroundColor: cores.fundo,
                borderColor: cores.borda,
              },
            ]}
          >
            <TextInput
              style={[styles.inputBiografia, { color: cores.texto }]}
              value={biografia}
              onChangeText={setBiografia}
              placeholder="Conte um pouco sobre você e seus gostos por filmes e séries..."
              placeholderTextColor={cores.textoSecundario}
              multiline
              textAlignVertical="top"
              maxLength={250}
              editable={!salvando}
            />
          </View>

          <Text style={[styles.contador, { color: cores.textoSecundario }]}>
            {biografia.length}/250 caracteres
          </Text>

          {/* PRIVACIDADE DO PERFIL */}

          <View style={styles.divisor} />

          <View style={styles.cabecalhoPrivacidade}>
            <FontAwesome
              name="shield"
              size={19}
              color={cores.primario}
            />

            <Text style={[styles.tituloPrivacidade, { color: cores.texto }]}>
              PRIVACIDADE DO PERFIL
            </Text>
          </View>

          <Text
            style={[
              styles.descricaoPrivacidade,
              { color: cores.textoSecundario },
            ]}
          >
            Escolha quem pode visualizar seu perfil e conhecer suas atividades
            no PixelCritic.
          </Text>

          <View
            style={[
              styles.cardPrivacidade,
              {
                backgroundColor: cores.fundo,
                borderColor: perfilPrivado ? '#F59E0B' : '#16A34A',
              },
            ]}
          >
            <View style={styles.linhaPrivacidade}>
              <View
                style={[
                  styles.iconePrivacidade,
                  {
                    backgroundColor: perfilPrivado
                      ? 'rgba(245,158,11,0.13)'
                      : 'rgba(22,163,74,0.13)',
                  },
                ]}
              >
                <FontAwesome
                  name={perfilPrivado ? 'lock' : 'globe'}
                  size={20}
                  color={perfilPrivado ? '#F59E0B' : '#16A34A'}
                />
              </View>

              <View style={styles.textoPrivacidadeContainer}>
                <Text style={[styles.nomePrivacidade, { color: cores.texto }]}>
                  {perfilPrivado ? 'Perfil privado' : 'Perfil público'}
                </Text>

                <Text
                  style={[
                    styles.statusPrivacidade,
                    {
                      color: perfilPrivado ? '#F59E0B' : '#16A34A',
                    },
                  ]}
                >
                  {perfilPrivado ? 'Somente você' : 'Visível para todos'}
                </Text>
              </View>

              <Switch
                value={perfilPrivado}
                onValueChange={setPerfilPrivado}
                disabled={salvando}
                trackColor={{
                  false: '#16A34A',
                  true: '#F59E0B',
                }}
                thumbColor="#FFFFFF"
                ios_backgroundColor="#16A34A"
              />
            </View>

            <View style={styles.divisorPrivacidade} />

            <Text
              style={[
                styles.explicacaoPrivacidade,
                { color: cores.textoSecundario },
              ]}
            >
              {perfilPrivado
                ? 'Seu perfil ficará restrito. Outros usuários verão que ele é privado e não poderão acessar suas informações e atividades pelo perfil público.'
                : 'Seu perfil poderá ser encontrado por outros usuários. Eles poderão conhecer sua biografia, avaliações, comentários e listas públicas.'}
            </Text>
          </View>
        </View>

        {/* AVISO */}

        <View style={styles.aviso}>
          <FontAwesome
            name="info-circle"
            size={17}
            color={cores.primario}
          />

          <Text style={[styles.avisoTexto, { color: cores.textoSecundario }]}>
            Você pode alterar suas informações e a privacidade do seu perfil
            sempre que quiser.
          </Text>
        </View>

        {/* SALVAR */}

        <TouchableOpacity
          style={[
            styles.botaoSalvar,
            { backgroundColor: cores.primario },
            salvando && { opacity: 0.7 },
          ]}
          onPress={salvarPerfil}
          disabled={salvando}
        >
          {salvando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <FontAwesome name="check" size={17} color="#FFFFFF" />

              <Text style={styles.textoBotao}>
                Salvar alterações
              </Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.botaoCancelar}
          onPress={() => router.back()}
          disabled={salvando}
        >
          <Text
            style={[
              styles.textoCancelar,
              { color: cores.textoSecundario },
            ]}
          >
            Cancelar
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

// ======================================
// ESTILOS
// ======================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  carregando: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 55,
    paddingBottom: 20,
  },

  botaoVoltar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tituloContainer: {
    marginLeft: 15,
    flex: 1,
  },

  titulo: {
    fontSize: 23,
    fontWeight: 'bold',
  },

  subtitulo: {
    fontSize: 12,
    marginTop: 4,
  },

  conteudo: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
  },

  areaFoto: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 15,
    borderWidth: 3,
    borderColor: '#A78BFA',
  },

  emojiPreview: {
    fontSize: 58,
  },

  avatarImagem: {
    width: '100%',
    height: '100%',
  },

  avatarSemFoto: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  nomePreview: {
    fontSize: 20,
    fontWeight: 'bold',
  },

  perfilPreview: {
    fontSize: 13,
    marginTop: 5,
  },

  divisor: {
    height: 1,
    width: '100%',
    backgroundColor: '#8B5CF6',
    opacity: 0.2,
    marginVertical: 25,
  },

  cabecalhoAvatares: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  etiqueta: {
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1.3,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },

  descricaoAvatares: {
    fontSize: 12,
    alignSelf: 'flex-start',
    marginBottom: 18,
  },

  navegacaoAvatares: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 25,
    marginBottom: 18,
  },

  botaoPagina: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botaoDesativado: {
    opacity: 0.3,
  },

  textoPagina: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  gradeAvatares: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 15,
  },

  itemAvatar: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  emojiAvatar: {
    fontSize: 39,
  },

  seloSelecionado: {
    position: 'absolute',
    right: -5,
    top: -5,
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: '#16A34A',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  dicaAvatares: {
    fontSize: 11,
    marginTop: 15,
    textAlign: 'center',
  },

  avatarEscolhido: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 17,
    alignSelf: 'flex-start',
  },

  botaoFoto: {
    width: '100%',
    minHeight: 50,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 23,
  },

  textoBotaoFoto: {
    fontSize: 13,
    fontWeight: '600',
  },

  botaoRemoverFoto: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    marginTop: 12,
  },

  textoRemoverFoto: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: 'bold',
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    alignSelf: 'flex-start',
    marginBottom: 9,
    marginTop: 15,
  },

  campoContainer: {
    width: '100%',
    height: 54,
    borderWidth: 1,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
  },

  input: {
    flex: 1,
    fontSize: 15,
    marginLeft: 12,
  },

  biografiaContainer: {
    width: '100%',
    minHeight: 120,
    borderWidth: 1,
    borderRadius: 13,
    padding: 13,
  },

  inputBiografia: {
    minHeight: 90,
    fontSize: 14,
    lineHeight: 21,
  },

  contador: {
    fontSize: 11,
    alignSelf: 'flex-end',
    marginTop: 7,
  },

  // PRIVACIDADE

  cabecalhoPrivacidade: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },

  tituloPrivacidade: {
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.2,
  },

  descricaoPrivacidade: {
    width: '100%',
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 15,
  },

  cardPrivacidade: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
  },

  linhaPrivacidade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  iconePrivacidade: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoPrivacidadeContainer: {
    flex: 1,
  },

  nomePrivacidade: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  statusPrivacidade: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },

  divisorPrivacidade: {
    height: 1,
    backgroundColor: '#8B5CF6',
    opacity: 0.2,
    marginVertical: 14,
  },

  explicacaoPrivacidade: {
    fontSize: 12,
    lineHeight: 19,
  },

  // FINALIZAÇÃO

  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
    gap: 10,
  },

  avisoTexto: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },

  botaoSalvar: {
    height: 55,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  textoBotao: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  botaoCancelar: {
    alignItems: 'center',
    padding: 18,
  },

  textoCancelar: {
    fontSize: 14,
    fontWeight: '600',
  },

  // ======================================
  // MODAL DE SUCESSO
  // ======================================

  fundoModalSucesso: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 25,
  },

  cartaoModalSucesso: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 25,
    paddingTop: 32,
    paddingBottom: 23,
    alignItems: 'center',
    overflow: 'hidden',
  },

  detalheModalSucesso: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: '#8B5CF6',
  },

  iconeSucesso: {
    width: 82,
    height: 82,
    borderRadius: 27,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: '#A78BFA',
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },

  etiquetaSucesso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#22C55E18',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginBottom: 15,
  },

  textoEtiquetaSucesso: {
    color: '#4ADE80',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },

  tituloModalSucesso: {
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 29,
  },

  descricaoModalSucesso: {
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 12,
    paddingHorizontal: 3,
  },

  linhaModalSucesso: {
    height: 1,
    width: '100%',
    marginVertical: 23,
  },

  botaoModalSucesso: {
    width: '100%',
    height: 53,
    borderRadius: 15,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    elevation: 4,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 7,
  },

  textoBotaoModalSucesso: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  rodapeModalSucesso: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 20,
    textAlign: 'center',
  },
});
