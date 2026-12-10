
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  Switch,
  Modal,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

import { useTema } from '../../../src/contexts/temaContext';

import {
  buscarDetalhesLista,
  editarListaComImagem,
  excluirLista,
  type PrivacidadeLista,
} from '../../../src/services/api/listasService';

const CHAVE_TOKEN = '@myEntertainment:token';

export default function EditarLista() {
  const { cores } = useTema();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [privacidade, setPrivacidade] =
    useState<PrivacidadeLista>('privada');

  const [capa, setCapa] = useState('');
  const [imagemSelecionada, setImagemSelecionada] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [modalExcluirVisivel, setModalExcluirVisivel] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  // ======================================
  // CARREGAR DADOS DA LISTA
  // ======================================

  useEffect(() => {
    async function carregarDados() {
      try {
        const token = await AsyncStorage.getItem(CHAVE_TOKEN);

        if (!token) {
          Alert.alert(
            'Sessão necessária',
            'Entre na sua conta para editar esta lista.'
          );
          router.back();
          return;
        }

        const resposta = await buscarDetalhesLista(
          Number(id),
          1,
          10,
          token
        );

        setNome(resposta.lista.nome || '');
        setDescricao(resposta.lista.descricao || '');
        setPrivacidade(resposta.lista.privacidade);
        setCapa(resposta.lista.capa || '');

      } catch (erro) {
        Alert.alert(
          'Erro',
          erro instanceof Error
            ? erro.message
            : 'Não foi possível carregar a lista.'
        );

        router.back();

      } finally {
        setCarregando(false);
      }
    }

    if (id && Number.isFinite(Number(id))) {
      carregarDados();
    } else {
      setCarregando(false);
      Alert.alert('Erro', 'Identificador da lista inválido.');
      router.back();
    }
  }, [id]);

  // ======================================
  // ESCOLHER IMAGEM DA GALERIA
  // ======================================

  async function escolherImagem() {
    try {
      const permissao =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissao.granted) {
        Alert.alert(
          'Permissão necessária',
          'Precisamos de acesso à galeria para você escolher uma capa.'
        );
        return;
      }

      const resultado =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [16, 9],
          quality: 0.85,
        });

      if (!resultado.canceled && resultado.assets.length > 0) {
        setImagemSelecionada(resultado.assets[0]);
        setCapa('');
      }

    } catch {
      Alert.alert(
        'Erro',
        'Não foi possível abrir a galeria.'
      );
    }
  }

  // ======================================
  // REMOVER CAPA
  // ======================================

  function removerCapa() {
    setCapa('');
    setImagemSelecionada(null);
  }

  // ======================================
  // SALVAR ALTERAÇÕES
  // ======================================

  async function salvarAlteracoes() {
    if (!nome.trim()) {
      Alert.alert('Atenção', 'Informe o nome da lista.');
      return;
    }

    if (nome.trim().length > 100) {
      Alert.alert(
        'Atenção',
        'O nome deve ter no máximo 100 caracteres.'
      );
      return;
    }

    if (descricao.trim().length > 500) {
      Alert.alert(
        'Atenção',
        'A descrição deve ter no máximo 500 caracteres.'
      );
      return;
    }

    try {
      setSalvando(true);

      const token = await AsyncStorage.getItem(CHAVE_TOKEN);

      if (!token) {
        Alert.alert(
          'Sessão necessária',
          'Entre na sua conta para salvar as alterações.'
        );
        return;
      }

      const arquivo = imagemSelecionada
        ? {
            uri: imagemSelecionada.uri,
            name:
              imagemSelecionada.fileName ||
              `capa_lista_${Date.now()}.jpg`,
            type:
              imagemSelecionada.mimeType ||
              'image/jpeg',
          }
        : undefined;

      await editarListaComImagem(
        Number(id),
        {
          nome: nome.trim(),
          descricao: descricao.trim(),
          privacidade,
          capa: capa.trim() || null,
        },
        token,
        arquivo
      );

      Alert.alert(
        'Tudo certo!',
        'Sua lista foi atualizada com sucesso!',
        [
          {
            text: 'Continuar',
            onPress: () => router.back(),
          },
        ]
      );

    } catch (erro) {
      Alert.alert(
        'Não foi possível salvar',
        erro instanceof Error
          ? erro.message
          : 'Ocorreu um erro ao editar a lista.'
      );

    } finally {
      setSalvando(false);
    }
  }

  // ======================================
  // EXCLUIR LISTA
  // ======================================

  async function confirmarExclusao() {
    try {
      setExcluindo(true);

      const token = await AsyncStorage.getItem(CHAVE_TOKEN);

      if (!token) {
        setModalExcluirVisivel(false);
        Alert.alert(
          'Sessão necessária',
          'Entre na sua conta para excluir esta lista.'
        );
        return;
      }

      await excluirLista(Number(id), token);

      setModalExcluirVisivel(false);

      Alert.alert(
        'Lista excluída',
        'A lista foi excluída com sucesso.',
        [
          {
            text: 'Continuar',
            onPress: () => router.replace('/listas'),
          },
        ],
        { cancelable: false }
      );
    } catch (erro) {
      setModalExcluirVisivel(false);
      Alert.alert(
        'Não foi possível excluir',
        erro instanceof Error
          ? erro.message
          : 'Ocorreu um erro ao excluir a lista.'
      );
    } finally {
      setExcluindo(false);
    }
  }

  // ======================================
  // PREVIEW DA CAPA
  // ======================================

  const imagemPreview = imagemSelecionada?.uri || capa.trim();

  // ======================================
  // CARREGAMENTO
  // ======================================

  if (carregando) {
    return (
      <View
        style={[
          styles.centralizado,
          { backgroundColor: cores.fundo },
        ]}
      >
        <ActivityIndicator size="large" color="#7C3AED" />

        <Text
          style={[
            styles.textoCarregando,
            { color: cores.textoSecundario },
          ]}
        >
          Carregando dados da lista...
        </Text>
      </View>
    );
  }

  // ======================================
  // TELA
  // ======================================

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled"
      >
        {/* VOLTAR */}

        <TouchableOpacity
          style={styles.botaoVoltar}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <FontAwesome
            name="arrow-left"
            size={16}
            color={cores.texto}
          />

          <Text
            style={[
              styles.textoVoltar,
              { color: cores.texto },
            ]}
          >
            Voltar para lista
          </Text>
        </TouchableOpacity>

        {/* TÍTULO */}

        <View style={styles.cabecalho}>
          <View style={styles.iconeCabecalho}>
            <FontAwesome
              name="pencil"
              size={23}
              color="#FFFFFF"
            />
          </View>

          <Text
            style={[
              styles.titulo,
              { color: cores.texto },
            ]}
          >
            Editar lista
          </Text>

          <Text
            style={[
              styles.subtitulo,
              { color: cores.textoSecundario },
            ]}
          >
            Personalize sua coleção do seu jeito.
          </Text>
        </View>

        {/* NOME */}

        <Text
          style={[
            styles.label,
            { color: cores.texto },
          ]}
        >
          Nome da lista
        </Text>

        <View
          style={[
            styles.areaInput,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
        >
          <FontAwesome
            name="list"
            size={16}
            color="#A78BFA"
          />

          <TextInput
            style={[
              styles.input,
              { color: cores.texto },
            ]}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex.: Meus filmes favoritos"
            placeholderTextColor={cores.textoSecundario}
            maxLength={100}
          />
        </View>

        <Text
          style={[
            styles.contadorCaracteres,
            { color: cores.textoSecundario },
          ]}
        >
          {nome.length}/100
        </Text>

        {/* DESCRIÇÃO */}

        <Text
          style={[
            styles.label,
            { color: cores.texto },
          ]}
        >
          Descrição
        </Text>

        <View
          style={[
            styles.areaDescricao,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
        >
          <TextInput
            style={[
              styles.inputDescricao,
              { color: cores.texto },
            ]}
            value={descricao}
            onChangeText={setDescricao}
            placeholder="Conte um pouco sobre sua lista..."
            placeholderTextColor={cores.textoSecundario}
            multiline
            textAlignVertical="top"
            maxLength={500}
          />
        </View>

        <Text
          style={[
            styles.contadorCaracteres,
            { color: cores.textoSecundario },
          ]}
        >
          {descricao.length}/500
        </Text>

        {/* PRIVACIDADE */}

        <View
          style={[
            styles.areaPrivacidade,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
        >
          <View style={styles.informacaoPrivacidade}>
            <View style={styles.iconePrivacidade}>
              <FontAwesome
                name={privacidade === 'publica' ? 'globe' : 'lock'}
                size={18}
                color="#A78BFA"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.tituloPrivacidade,
                  { color: cores.texto },
                ]}
              >
                {privacidade === 'publica'
                  ? 'Lista pública'
                  : 'Lista privada'}
              </Text>

              <Text
                style={[
                  styles.descricaoPrivacidade,
                  { color: cores.textoSecundario },
                ]}
              >
                {privacidade === 'publica'
                  ? 'Outras pessoas podem encontrar sua lista.'
                  : 'Somente você pode acessar sua lista.'}
              </Text>
            </View>

            <Switch
              value={privacidade === 'publica'}
              onValueChange={(valor) =>
                setPrivacidade(valor ? 'publica' : 'privada')
              }
              trackColor={{
                false: cores.borda,
                true: '#7C3AED',
              }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* CAPA */}

        <Text
          style={[
            styles.tituloSecao,
            { color: cores.texto },
          ]}
        >
          Capa da lista
        </Text>

        <Text
          style={[
            styles.descricaoSecao,
            { color: cores.textoSecundario },
          ]}
        >
          Escolha uma imagem da galeria ou utilize um link.
        </Text>

        {/* PREVIEW */}

        <View style={styles.areaPreview}>
          {imagemPreview ? (
            <Image
              source={{ uri: imagemPreview }}
              style={styles.preview}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.previewVazio}>
              <FontAwesome
                name="image"
                size={40}
                color="#A78BFA"
              />

              <Text style={styles.textoPreviewVazio}>
                Nenhuma capa selecionada
              </Text>
            </View>
          )}

          {!!imagemPreview && (
            <TouchableOpacity
              style={styles.botaoRemoverCapa}
              onPress={removerCapa}
              activeOpacity={0.8}
            >
              <FontAwesome
                name="trash"
                size={13}
                color="#FFFFFF"
              />

              <Text style={styles.textoRemoverCapa}>
                Remover capa
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* GALERIA */}

        <TouchableOpacity
          style={styles.botaoGaleria}
          onPress={escolherImagem}
          activeOpacity={0.8}
        >
          <FontAwesome
            name="picture-o"
            size={17}
            color="#FFFFFF"
          />

          <Text style={styles.textoBotaoGaleria}>
            Escolher imagem da galeria
          </Text>
        </TouchableOpacity>

        {/* LINK */}

        <Text
          style={[
            styles.label,
            { color: cores.texto },
          ]}
        >
          Ou cole o link de uma imagem
        </Text>

        <View
          style={[
            styles.areaInput,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
        >
          <FontAwesome
            name="link"
            size={16}
            color="#A78BFA"
          />

          <TextInput
            style={[
              styles.input,
              { color: cores.texto },
            ]}
            value={capa}
            onChangeText={(valor) => {
              setCapa(valor);
              if (valor.trim()) {
                setImagemSelecionada(null);
              }
            }}
            placeholder="https://exemplo.com/imagem.jpg"
            placeholderTextColor={cores.textoSecundario}
            autoCapitalize="none"
            keyboardType="url"
          />
        </View>

        <Text
          style={[
            styles.dica,
            { color: cores.textoSecundario },
          ]}
        >
          Use um endereço direto de uma imagem. Se escolher uma foto
          da galeria, ela será utilizada no lugar do link.
        </Text>

        {/* SALVAR */}

        <TouchableOpacity
          style={[
            styles.botaoSalvar,
            salvando && { opacity: 0.7 },
          ]}
          onPress={salvarAlteracoes}
          disabled={salvando}
          activeOpacity={0.85}
        >
          {salvando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <FontAwesome
                name="check"
                size={17}
                color="#FFFFFF"
              />

              <Text style={styles.textoBotaoSalvar}>
                Salvar alterações
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* EXCLUIR LISTA */}

        <View
          style={[
            styles.areaExcluir,
            {
              backgroundColor: cores.superficie,
              borderColor: 'rgba(239,68,68,0.30)',
            },
          ]}
        >
          <View style={styles.conteudoExcluir}>
            <View style={styles.iconeExcluir}>
              <FontAwesome name="trash" size={17} color="#EF4444" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.tituloExcluir, { color: cores.texto }]}>
                Zona de perigo
              </Text>
              <Text
                style={[
                  styles.descricaoExcluir,
                  { color: cores.textoSecundario },
                ]}
              >
                Esta ação é permanente e não poderá ser desfeita.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.botaoExcluir,
              excluindo && { opacity: 0.65 },
            ]}
            onPress={() => setModalExcluirVisivel(true)}
            disabled={excluindo || salvando}
            activeOpacity={0.85}
          >
            <FontAwesome name="trash" size={15} color="#FFFFFF" />
            <Text style={styles.textoBotaoExcluir}>Excluir esta lista</Text>
          </TouchableOpacity>
        </View>

        <Text
          style={[
            styles.rodape,
            { color: cores.textoSecundario },
          ]}
        >
          MY ENTERTAINMENT © 2026
        </Text>
      </ScrollView>

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}

      <Modal
        visible={modalExcluirVisivel}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!excluindo) setModalExcluirVisivel(false);
        }}
      >
        <View style={styles.fundoModalExcluir}>
          <View
            style={[
              styles.cartaoModalExcluir,
              { backgroundColor: cores.superficie, borderColor: cores.borda },
            ]}
          >
            <View style={styles.iconeModalExcluir}>
              <FontAwesome name="exclamation-triangle" size={25} color="#EF4444" />
            </View>

            <Text style={[styles.tituloModalExcluir, { color: cores.texto }]}>
              Excluir lista?
            </Text>

            <Text
              style={[
                styles.textoModalExcluir,
                { color: cores.textoSecundario },
              ]}
            >
              Tem certeza de que deseja excluir a lista{' '}
              <Text style={{ color: cores.texto, fontWeight: '800' }}>
                “{nome || 'Sem nome'}”
              </Text>
              ? Essa ação é permanente.
            </Text>

            <View style={styles.acoesModalExcluir}>
              <TouchableOpacity
                style={[
                  styles.botaoCancelarExcluir,
                  { borderColor: cores.borda },
                ]}
                onPress={() => setModalExcluirVisivel(false)}
                disabled={excluindo}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.textoCancelarExcluir,
                    { color: cores.texto },
                  ]}
                >
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.botaoConfirmarExcluir,
                  excluindo && { opacity: 0.7 },
                ]}
                onPress={confirmarExclusao}
                disabled={excluindo}
                activeOpacity={0.85}
              >
                {excluindo ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <FontAwesome name="trash" size={14} color="#FFFFFF" />
                    <Text style={styles.textoConfirmarExcluir}>Excluir</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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

  conteudo: {
    padding: 20,
    paddingBottom: 45,
  },

  centralizado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoCarregando: {
    marginTop: 13,
    fontSize: 13,
  },

  botaoVoltar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 25,
    paddingVertical: 5,
  },

  textoVoltar: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  cabecalho: {
    marginBottom: 27,
  },

  iconeCabecalho: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  titulo: {
    fontSize: 26,
    fontWeight: '900',
  },

  subtitulo: {
    fontSize: 12,
    marginTop: 6,
  },

  label: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 9,
    marginTop: 17,
  },

  areaInput: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 12,
  },

  contadorCaracteres: {
    fontSize: 10,
    textAlign: 'right',
    marginTop: 5,
  },

  areaDescricao: {
    minHeight: 115,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },

  inputDescricao: {
    flex: 1,
    minHeight: 90,
    fontSize: 13,
  },

  areaPrivacidade: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginTop: 25,
  },

  informacaoPrivacidade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  iconePrivacidade: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(124,58,237,0.13)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  tituloPrivacidade: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  descricaoPrivacidade: {
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },

  tituloSecao: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 30,
  },

  descricaoSecao: {
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
    marginBottom: 14,
  },

  areaPreview: {
    height: 190,
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#1F2937',
    position: 'relative',
  },

  preview: {
    width: '100%',
    height: '100%',
  },

  previewVazio: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  textoPreviewVazio: {
    color: '#D1D5DB',
    fontSize: 12,
  },

  botaoRemoverCapa: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(220,38,38,0.95)',
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 9,
  },

  textoRemoverCapa: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },

  botaoGaleria: {
    height: 49,
    borderRadius: 11,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 13,
  },

  textoBotaoGaleria: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },

  dica: {
    fontSize: 10,
    lineHeight: 16,
    marginTop: 7,
  },

  botaoSalvar: {
    height: 54,
    borderRadius: 13,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 32,
  },

  textoBotaoSalvar: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  areaExcluir: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 15,
    marginTop: 28,
  },

  conteudoExcluir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  iconeExcluir: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(239,68,68,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  tituloExcluir: {
    fontSize: 13,
    fontWeight: '800',
  },

  descricaoExcluir: {
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },

  botaoExcluir: {
    height: 47,
    borderRadius: 11,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 15,
  },

  textoBotaoExcluir: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  fundoModalExcluir: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  cartaoModalExcluir: {
    width: '100%',
    maxWidth: 390,
    borderWidth: 1,
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
  },

  iconeModalExcluir: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: 'rgba(239,68,68,0.13)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  tituloModalExcluir: {
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
  },

  textoModalExcluir: {
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 10,
  },

  acoesModalExcluir: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 23,
  },

  botaoCancelarExcluir: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoCancelarExcluir: {
    fontSize: 12,
    fontWeight: '700',
  },

  botaoConfirmarExcluir: {
    flex: 1,
    height: 46,
    borderRadius: 11,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  textoConfirmarExcluir: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  rodape: {
    textAlign: 'center',
    fontSize: 10,
    marginTop: 30,
  },
});
