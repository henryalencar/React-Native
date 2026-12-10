import React, { useCallback, useEffect, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  Image,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';

import {
  router,
  useLocalSearchParams,
} from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTema } from '../../src/contexts/temaContext';

import {
  buscarPerfilUsuario,
  PerfilUsuario,
} from '../../src/services/api/usuarioService';

import {
  listarResenhasPorUsuario,
  Resenha,
} from '../../src/services/api/resenhasService';

import {
  listarListasPorUsuario,
  Lista,
} from '../../src/services/api/listasService';

import {
  tmdbApi,
  IMAGE_W200,
} from '../../src/services/api/tmdbApi';

import { MediaItem } from '../../src/types/filmesSeries';

// ==========================================
// CONFIGURAÇÕES
// ==========================================

const CHAVE_TOKEN = '@myEntertainment:token';

// ==========================================
// TELA DE PERFIL DO USUÁRIO
// ==========================================

export default function PerfilUsuarioScreen() {

  const { cores } = useTema();

  // ========================================
  // PARÂMETROS DA ROTA
  // ========================================

  const params = useLocalSearchParams<{ id: string }>();

  const idUsuario = Number(
    Array.isArray(params.id) ? params.id[0] : params.id
  );

  // ========================================
  // ESTADOS DO PERFIL
  // ========================================

  const [usuario, setUsuario] = useState<PerfilUsuario | null>(null);

  const [perfilPrivado, setPerfilPrivado] = useState(false);

  const [proprioPerfil, setProprioPerfil] = useState(false);

  const [carregando, setCarregando] = useState(true);

  const [erro, setErro] = useState('');

  // ========================================
  // ESTADOS DAS RESENHAS
  // ========================================

  const [resenhas, setResenhas] = useState<Resenha[]>([]);

  const [totalResenhas, setTotalResenhas] = useState(0);

  const [mediaResenhas, setMediaResenhas] = useState(0);

  const [carregandoResenhas, setCarregandoResenhas] = useState(false);

  const [erroResenhas, setErroResenhas] = useState('');

  // ========================================
  // ESTADOS DAS LISTAS
  // ========================================

  const [listas, setListas] = useState<Lista[]>([]);

  const [carregandoListas, setCarregandoListas] = useState(false);

  const [erroListas, setErroListas] = useState('');

  // ========================================
  // ESTADOS DOS DETALHES DAS RESENHAS
  // ========================================

  const [resenhaExpandida, setResenhaExpandida] = useState<
    number | string | null
  >(null);

  const [detalhesResenhas, setDetalhesResenhas] = useState<
    Record<string, MediaItem | null>
  >({});

  const [carregandoDetalhes, setCarregandoDetalhes] = useState<
    Record<string, boolean>
  >({});

  const [errosDetalhes, setErrosDetalhes] = useState<
    Record<string, boolean>
  >({});

  // ========================================
  // CARREGAR RESENHAS
  // ========================================

  const carregarResenhas = useCallback(async () => {

    try {

      setCarregandoResenhas(true);
      setErroResenhas('');

      const resultado = await listarResenhasPorUsuario(idUsuario);

      setResenhas(resultado.resenhas || []);
      setTotalResenhas(Number(resultado.total) || 0);
      setMediaResenhas(Number(resultado.media) || 0);

    } catch (erro) {

      console.log('ERRO AO CARREGAR RESENHAS:', erro);

      setResenhas([]);
      setTotalResenhas(0);
      setMediaResenhas(0);

      setErroResenhas(
        erro instanceof Error
          ? erro.message
          : 'Não foi possível carregar as avaliações.'
      );

    } finally {

      setCarregandoResenhas(false);

    }

  }, [idUsuario]);

  // ========================================
  // CARREGAR LISTAS
  // ========================================

  const carregarListas = useCallback(async () => {

    try {

      setCarregandoListas(true);
      setErroListas('');

      const resultado = await listarListasPorUsuario(idUsuario);

      setListas(resultado.listas || []);

    } catch (erro) {

      console.log('ERRO AO CARREGAR LISTAS:', erro);

      setListas([]);

      setErroListas(
        erro instanceof Error
          ? erro.message
          : 'Não foi possível carregar as listas.'
      );

    } finally {

      setCarregandoListas(false);

    }

  }, [idUsuario]);

  // ========================================
  // IDENTIFICAR TIPO COMPATÍVEL COM TMDB
  // ========================================

  function obterTipoTMDB(
    tipo: string
  ): 'movie' | 'tv' | 'anime' | null {

    const tipoNormalizado = tipo.toLowerCase().trim();

    if (
      tipoNormalizado === 'filme' ||
      tipoNormalizado === 'movie'
    ) {
      return 'movie';
    }

    if (
      tipoNormalizado === 'serie' ||
      tipoNormalizado === 'série' ||
      tipoNormalizado === 'tv'
    ) {
      return 'tv';
    }

    if (tipoNormalizado === 'anime') {
      return 'anime';
    }

    return null;
  }

  // ========================================
  // CARREGAR DETALHES DO CONTEÚDO
  // ========================================

  const carregarDetalhesResenha = async (resenha: Resenha) => {

    const chave = `${resenha.tipo_conteudo}-${resenha.conteudo_id}`;

    // Evita consultas repetidas

    if (
      Object.prototype.hasOwnProperty.call(
        detalhesResenhas,
        chave
      )
    ) {
      return;
    }

    const tipoTMDB = obterTipoTMDB(resenha.tipo_conteudo);

    // Jogos não são consultados no TMDB

    if (!tipoTMDB) {

      setDetalhesResenhas((anterior) => ({
        ...anterior,
        [chave]: null,
      }));

      return;
    }

    try {

      setCarregandoDetalhes((anterior) => ({
        ...anterior,
        [chave]: true,
      }));

      setErrosDetalhes((anterior) => ({
        ...anterior,
        [chave]: false,
      }));

      const detalhes = await tmdbApi.getBasicDetails(
        Number(resenha.conteudo_id),
        tipoTMDB
      );

      setDetalhesResenhas((anterior) => ({
        ...anterior,
        [chave]: detalhes,
      }));

    } catch (erro) {

      console.log(
        'ERRO AO BUSCAR DETALHES DA RESENHA:',
        erro
      );

      setErrosDetalhes((anterior) => ({
        ...anterior,
        [chave]: true,
      }));

    } finally {

      setCarregandoDetalhes((anterior) => ({
        ...anterior,
        [chave]: false,
      }));

    }

  };

  // ========================================
  // EXPANDIR OU RECOLHER RESENHA
  // ========================================

  const alternarResenha = async (resenha: Resenha) => {

    const chave = `${resenha.tipo_conteudo}-${resenha.conteudo_id}`;

    if (String(resenhaExpandida) === String(resenha.id)) {

      if (errosDetalhes[chave]) {
        await carregarDetalhesResenha(resenha);
        return;
      }

      setResenhaExpandida(null);
      return;
    }

    setResenhaExpandida(resenha.id);

    await carregarDetalhesResenha(resenha);

  };

  // ========================================
  // CARREGAR PERFIL
  // ========================================

  const carregarPerfil = useCallback(async () => {

    if (!idUsuario || idUsuario <= 0) {

      setErro('Identificador de usuário inválido.');
      setUsuario(null);
      setCarregando(false);

      return;
    }

    try {

      setCarregando(true);
      setErro('');

      const token = await AsyncStorage.getItem(CHAVE_TOKEN);

      const resultado = await buscarPerfilUsuario(
        idUsuario,
        token || undefined
      );

      if (!resultado.usuario) {
        throw new Error('Não foi possível encontrar este usuário.');
      }

      setUsuario(resultado.usuario);

      setPerfilPrivado(Boolean(resultado.perfil_privado));

      setProprioPerfil(Boolean(resultado.proprio_perfil));

      // ====================================
      // VERIFICAR PRIVACIDADE
      // ====================================

      if (
        resultado.perfil_privado &&
        !resultado.proprio_perfil
      ) {

        setResenhas([]);
        setTotalResenhas(0);
        setMediaResenhas(0);
        setListas([]);

      } else {

        await Promise.all([
          carregarResenhas(),
          carregarListas(),
        ]);

      }

    } catch (erro) {

      console.log('ERRO AO CARREGAR PERFIL:', erro);

      setErro(
        erro instanceof Error
          ? erro.message
          : 'Não foi possível carregar o perfil.'
      );

      setUsuario(null);

    } finally {

      setCarregando(false);

    }

  }, [idUsuario, carregarResenhas, carregarListas]);

  // ========================================
  // CARREGAR QUANDO A TELA ABRIR
  // ========================================

  useEffect(() => {

    carregarPerfil();

  }, [carregarPerfil]);

  // ========================================
  // CARREGAR CAPAS AUTOMATICAMENTE
  // ========================================

  useEffect(() => {

    let cancelado = false;

    const carregarCapas = async () => {

      for (const resenha of resenhas) {

        if (cancelado) {
          return;
        }

        await carregarDetalhesResenha(resenha);

      }

    };

    carregarCapas();

    return () => {
      cancelado = true;
    };

  }, [resenhas]);

  // ========================================
  // OBTER INICIAIS
  // ========================================

  function obterIniciais(nome: string) {

    return nome
      .trim()
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte[0].toUpperCase())
      .join('');

  }

  // ========================================
  // FORMATAR DATA
  // ========================================

  function formatarData(data: string) {

    if (!data) return '';

    const dataFormatada = new Date(
      data.replace(' ', 'T')
    );

    if (Number.isNaN(dataFormatada.getTime())) {
      return data;
    }

    return dataFormatada.toLocaleDateString('pt-BR');

  }

  // ========================================
  // NOME DO TIPO DE CONTEÚDO
  // ========================================

  function obterNomeTipo(tipo: string) {

    const tipos: Record<string, string> = {
      filme: 'Filme',
      movie: 'Filme',
      serie: 'Série',
      'série': 'Série',
      tv: 'Série',
      anime: 'Anime',
      jogo: 'Jogo',
    };

    return tipos[tipo.toLowerCase()] || 'Conteúdo';

  }

  // ========================================
  // ÍCONE DO TIPO DE CONTEÚDO
  // ========================================

  function obterIconeTipo(tipo: string): any {

    const icones: Record<string, any> = {
      filme: 'film',
      movie: 'film',
      serie: 'tv',
      'série': 'tv',
      tv: 'tv',
      anime: 'play-circle',
      jogo: 'gamepad',
    };

    return icones[tipo.toLowerCase()] || 'star';

  }

  // ========================================
  // ESTRELAS DA AVALIAÇÃO
  // ========================================

  function renderizarEstrelas(nota: number) {

    const quantidade = Math.round(Number(nota) / 2);

    return (

      <View style={styles.estrelas}>

        {[1, 2, 3, 4, 5].map((estrela) => (

          <FontAwesome
            key={estrela}
            name={estrela <= quantidade ? 'star' : 'star-o'}
            size={12}
            color="#F59E0B"
          />

        ))}

      </View>

    );

  }

  // ========================================
  // CARREGAMENTO DO PERFIL
  // ========================================

  if (carregando) {

    return (

      <View
        style={[
          styles.carregando,
          { backgroundColor: cores.fundo },
        ]}
      >

        <StatusBar
          barStyle={
            cores.texto === '#FFFFFF'
              ? 'light-content'
              : 'dark-content'
          }
        />

        <ActivityIndicator
          size="large"
          color={cores.primario}
        />

        <Text
          style={[
            styles.textoCarregando,
            { color: cores.textoSecundario },
          ]}
        >
          Carregando perfil...
        </Text>

      </View>

    );

  }

  // ========================================
  // ERRO DO PERFIL
  // ========================================

  if (erro || !usuario) {

    return (

      <View
        style={[
          styles.container,
          styles.centralizado,
          { backgroundColor: cores.fundo },
        ]}
      >

        <StatusBar
          barStyle={
            cores.texto === '#FFFFFF'
              ? 'light-content'
              : 'dark-content'
          }
        />

        <View
          style={[
            styles.iconeErro,
            { backgroundColor: cores.cartao },
          ]}
        >

          <FontAwesome
            name="exclamation-circle"
            size={35}
            color={cores.erro}
          />

        </View>

        <Text
          style={[
            styles.tituloErro,
            { color: cores.texto },
          ]}
        >
          Não foi possível abrir o perfil
        </Text>

        <Text
          style={[
            styles.descricaoErro,
            { color: cores.textoSecundario },
          ]}
        >
          {erro || 'Usuário não encontrado.'}
        </Text>

        <TouchableOpacity
          style={[
            styles.botaoPrincipal,
            { backgroundColor: cores.primario },
          ]}
          onPress={carregarPerfil}
        >

          <Text style={styles.textoBotaoPrincipal}>
            Tentar novamente
          </Text>

        </TouchableOpacity>

        <TouchableOpacity
          style={styles.botaoVoltar}
          onPress={() => router.back()}
        >

          <Text style={{ color: cores.textoSecundario }}>
            Voltar
          </Text>

        </TouchableOpacity>

      </View>

    );

  }

  // ========================================
  // VERIFICAR PRIVACIDADE
  // ========================================

  const mostrarPerfilPrivado =
    perfilPrivado && !proprioPerfil;

  // ========================================
  // RENDERIZAÇÃO
  // ========================================

  return (

    <View
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
    >

      <StatusBar
        barStyle={
          cores.texto === '#FFFFFF'
            ? 'light-content'
            : 'dark-content'
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.conteudo}
      >

        {/* CABEÇALHO */}

        <View style={styles.cabecalho}>

          <TouchableOpacity
            style={[
              styles.botaoVoltarIcone,
              { backgroundColor: cores.cartao },
            ]}
            onPress={() => router.back()}
          >

            <FontAwesome
              name="arrow-left"
              size={17}
              color={cores.texto}
            />

          </TouchableOpacity>

          <View style={styles.tituloCabecalho}>

            <Text
              style={[
                styles.titulo,
                { color: cores.texto },
              ]}
            >
              Perfil do usuário
            </Text>

            <Text
              style={[
                styles.subtitulo,
                { color: cores.textoSecundario },
              ]}
            >
              PixelCritic
            </Text>

          </View>

          <View
            style={[
              styles.iconeCabecalho,
              { backgroundColor: cores.cartao },
            ]}
          >

            <FontAwesome
              name="user-circle"
              size={21}
              color={cores.primario}
            />

          </View>

        </View>

        {/* CARTÃO DO PERFIL */}

        <View
          style={[
            styles.cartaoPerfil,
            {
              backgroundColor: cores.cartao,
              borderColor: cores.borda,
            },
          ]}
        >

          <View style={styles.avatarContainer}>

            {usuario.foto ? (

              <Image
                source={{ uri: usuario.foto }}
                style={styles.avatarImagem}
                resizeMode="cover"
              />

            ) : (

              <View
                style={[
                  styles.avatarSemFoto,
                  { backgroundColor: cores.primario },
                ]}
              >

                <Text style={styles.iniciais}>
                  {obterIniciais(usuario.nome)}
                </Text>

              </View>

            )}

          </View>

          <Text
            style={[
              styles.nome,
              { color: cores.texto },
            ]}
          >
            {usuario.nome}
          </Text>

          <View style={styles.etiqueta}>

            <FontAwesome
              name="check-circle"
              size={13}
              color={cores.sucesso}
            />

            <Text
              style={[
                styles.textoEtiqueta,
                { color: cores.sucesso },
              ]}
            >
              Membro do PixelCritic
            </Text>

          </View>

          {proprioPerfil && (

            <TouchableOpacity
              style={[
                styles.botaoEditar,
                { backgroundColor: cores.primario },
              ]}
              onPress={() => router.push('/editarPerfil' as any)}
            >

              <FontAwesome
                name="pencil"
                size={15}
                color="#FFFFFF"
              />

              <Text style={styles.textoBotaoEditar}>
                Editar meu perfil
              </Text>

            </TouchableOpacity>

          )}

        </View>

        {/* PERFIL PRIVADO */}

        {mostrarPerfilPrivado ? (

          <View
            style={[
              styles.cartaoPrivado,
              {
                backgroundColor: cores.cartao,
                borderColor: cores.borda,
              },
            ]}
          >

            <View
              style={[
                styles.iconePrivado,
                { backgroundColor: '#F59E0B20' },
              ]}
            >

              <FontAwesome
                name="lock"
                size={30}
                color="#F59E0B"
              />

            </View>

            <Text
              style={[
                styles.tituloPrivado,
                { color: cores.texto },
              ]}
            >
              Este perfil é privado
            </Text>

            <Text
              style={[
                styles.descricaoPrivado,
                { color: cores.textoSecundario },
              ]}
            >
              Este usuário escolheu manter suas informações
              privadas. Por enquanto, você pode visualizar apenas
              seu nome e sua foto de perfil.
            </Text>

          </View>

        ) : (

          <>

            {/* BIOGRAFIA */}

            <Text
              style={[
                styles.tituloSecao,
                { color: cores.texto },
              ]}
            >
              Sobre
            </Text>

            <View
              style={[
                styles.cartaoInformacao,
                {
                  backgroundColor: cores.cartao,
                  borderColor: cores.borda,
                },
              ]}
            >

              <View style={styles.linhaBiografia}>

                <View
                  style={[
                    styles.iconeInformacao,
                    { backgroundColor: cores.primarioClaro },
                  ]}
                >

                  <FontAwesome
                    name="align-left"
                    size={17}
                    color={cores.primario}
                  />

                </View>

                <View style={styles.infoTexto}>

                  <Text
                    style={[
                      styles.label,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    Biografia
                  </Text>

                  <Text
                    style={[
                      styles.biografia,
                      { color: cores.texto },
                    ]}
                  >
                    {usuario.biografia?.trim()
                      ? usuario.biografia
                      : 'Este usuário ainda não adicionou uma biografia.'}
                  </Text>

                </View>

              </View>

            </View>

            {/* ESTATÍSTICAS */}

            <Text
              style={[
                styles.tituloSecao,
                { color: cores.texto },
              ]}
            >
              Avaliações e resenhas
            </Text>

            <View
              style={[
                styles.cartaoEstatisticas,
                {
                  backgroundColor: cores.cartao,
                  borderColor: cores.borda,
                },
              ]}
            >

              <View style={styles.estatistica}>

                <View
                  style={[
                    styles.iconeEstatistica,
                    { backgroundColor: cores.primarioClaro },
                  ]}
                >

                  <FontAwesome
                    name="star"
                    size={19}
                    color={cores.primario}
                  />

                </View>

                <Text
                  style={[
                    styles.valorEstatistica,
                    { color: cores.texto },
                  ]}
                >
                  {carregandoResenhas
                    ? '...'
                    : mediaResenhas.toFixed(1).replace('.', ',')}
                </Text>

                <Text
                  style={[
                    styles.labelEstatistica,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Média geral
                </Text>

              </View>

              <View
                style={[
                  styles.divisorEstatistica,
                  { backgroundColor: cores.borda },
                ]}
              />

              <View style={styles.estatistica}>

                <View
                  style={[
                    styles.iconeEstatistica,
                    { backgroundColor: cores.primarioClaro },
                  ]}
                >

                  <FontAwesome
                    name="comment"
                    size={19}
                    color={cores.primario}
                  />

                </View>

                <Text
                  style={[
                    styles.valorEstatistica,
                    { color: cores.texto },
                  ]}
                >
                  {carregandoResenhas ? '...' : totalResenhas}
                </Text>

                <Text
                  style={[
                    styles.labelEstatistica,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Avaliações
                </Text>

              </View>

            </View>

            {/* RESENHAS RECENTES */}

            <View style={styles.tituloListaResenhas}>

              <Text
                style={[
                  styles.tituloSecao,
                  styles.tituloSemMargem,
                  { color: cores.texto },
                ]}
              >
                Resenhas recentes
              </Text>

              <Text
                style={[
                  styles.contadorResenhas,
                  { color: cores.textoSecundario },
                ]}
              >
                {resenhas.length} de {totalResenhas}
              </Text>

            </View>

            {carregandoResenhas ? (

              <View style={styles.estadoResenhas}>

                <ActivityIndicator
                  size="small"
                  color={cores.primario}
                />

                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Carregando avaliações...
                </Text>

              </View>

            ) : erroResenhas ? (

              <View
                style={[
                  styles.cartaoEstado,
                  {
                    backgroundColor: cores.cartao,
                    borderColor: cores.borda,
                  },
                ]}
              >

                <FontAwesome
                  name="exclamation-circle"
                  size={25}
                  color={cores.erro}
                />

                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {erroResenhas}
                </Text>

                <TouchableOpacity
                  onPress={carregarResenhas}
                  style={[
                    styles.botaoRecarregar,
                    { backgroundColor: cores.primario },
                  ]}
                >

                  <Text style={styles.textoBotaoPrincipal}>
                    Tentar novamente
                  </Text>

                </TouchableOpacity>

              </View>

            ) : resenhas.length === 0 ? (

              <View
                style={[
                  styles.cartaoEstado,
                  {
                    backgroundColor: cores.cartao,
                    borderColor: cores.borda,
                  },
                ]}
              >

                <View
                  style={[
                    styles.iconeAtividade,
                    { backgroundColor: cores.primarioClaro },
                  ]}
                >

                  <FontAwesome
                    name="film"
                    size={22}
                    color={cores.primario}
                  />

                </View>

                <Text
                  style={[
                    styles.tituloAtividades,
                    { color: cores.texto },
                  ]}
                >
                  Nenhuma avaliação ainda
                </Text>

                <Text
                  style={[
                    styles.descricaoAtividades,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Quando este usuário publicar suas avaliações,
                  elas aparecerão aqui.
                </Text>

              </View>

            ) : (

              <View style={styles.listaResenhas}>

                {resenhas.map((resenha) => {

                  const chave =
                    `${resenha.tipo_conteudo}-${resenha.conteudo_id}`;

                  const expandida =
                    String(resenhaExpandida) === String(resenha.id);

                  const detalhes = detalhesResenhas[chave];

                  const tipoTMDB = obterTipoTMDB(
                    resenha.tipo_conteudo
                  );

                  const carregandoDetalhesDaResenha =
                    Boolean(carregandoDetalhes[chave]);

                  const erroDetalhesDaResenha =
                    Boolean(errosDetalhes[chave]);

                  return (

                    <TouchableOpacity
                      key={resenha.id}
                      activeOpacity={0.9}
                      onPress={() => alternarResenha(resenha)}
                      style={[
                        styles.cartaoResenha,
                        {
                          backgroundColor: cores.cartao,
                          borderColor: expandida
                            ? cores.primario
                            : cores.borda,
                        },
                      ]}
                    >

                      {/* CABEÇALHO DO CARD */}

                      <View style={styles.topoResenha}>

                        {/* CAPA DO CONTEÚDO */}

                        {detalhes?.posterPath ? (

                          <Image
                            source={{
                              uri: `${IMAGE_W200}${detalhes.posterPath}`,
                            }}
                            style={styles.iconeTipoResenha}
                            resizeMode="cover"
                          />

                        ) : (

                          <View
                            style={[
                              styles.iconeTipoResenha,
                              {
                                backgroundColor: cores.primarioClaro,
                              },
                            ]}
                          >

                            <FontAwesome
                              name={obterIconeTipo(resenha.tipo_conteudo)}
                              size={22}
                              color={cores.primario}
                            />

                          </View>

                        )}

                        {/* NOME E TIPO */}

                        <View style={styles.infoResenha}>

                          <Text
                            style={[
                              styles.tipoResenha,
                              { color: cores.texto },
                            ]}
                            numberOfLines={2}
                          >
                            {detalhes?.title ||
                              obterNomeTipo(resenha.tipo_conteudo)}
                          </Text>

                          <Text
                            style={[
                              styles.subtipoResenha,
                              { color: cores.textoSecundario },
                            ]}
                          >
                            {obterNomeTipo(resenha.tipo_conteudo)}
                          </Text>

                        </View>

                        {/* NOTA */}

                        <View style={styles.notaResenha}>

                          <FontAwesome
                            name="star"
                            size={13}
                            color="#F59E0B"
                          />

                          <Text
                            style={[
                              styles.valorNota,
                              { color: cores.texto },
                            ]}
                          >
                            {Number(resenha.nota)
                              .toFixed(1)
                              .replace('.', ',')}
                          </Text>

                        </View>

                        {/* EXPANDIR */}

                        <FontAwesome
                          name={
                            expandida
                              ? 'chevron-up'
                              : 'chevron-down'
                          }
                          size={13}
                          color={cores.textoSecundario}
                        />

                      </View>

                      {/* ESTRELAS */}

                      {renderizarEstrelas(resenha.nota)}

                      {/* CONTEÚDO EXPANDIDO */}

                      {expandida && (

                        <View style={styles.conteudoExpandido}>

                          <View
                            style={[
                              styles.divisorResenha,
                              { backgroundColor: cores.borda },
                            ]}
                          />

                          {/* CARREGANDO DETALHES */}

                          {carregandoDetalhesDaResenha ? (

                            <View style={styles.carregandoFilme}>

                              <ActivityIndicator
                                size="small"
                                color={cores.primario}
                              />

                              <Text
                                style={[
                                  styles.textoEstado,
                                  { color: cores.textoSecundario },
                                ]}
                              >
                                Buscando informações do conteúdo...
                              </Text>

                            </View>

                          ) : detalhes ? (

                            <>

                              {/* INFORMAÇÕES DO CONTEÚDO */}

                              <View style={styles.detalhesFilme}>

                                {detalhes.posterPath ? (

                                  <Image
                                    source={{
                                      uri: `${IMAGE_W200}${detalhes.posterPath}`,
                                    }}
                                    style={styles.posterResenha}
                                    resizeMode="cover"
                                  />

                                ) : (

                                  <View
                                    style={[
                                      styles.posterResenha,
                                      styles.posterSemImagem,
                                      {
                                        backgroundColor:
                                          cores.primarioClaro,
                                      },
                                    ]}
                                  >

                                    <FontAwesome
                                      name="film"
                                      size={30}
                                      color={cores.primario}
                                    />

                                  </View>

                                )}

                                <View style={styles.infoFilmeResenha}>

                                  <Text
                                    style={[
                                      styles.tituloFilmeResenha,
                                      { color: cores.texto },
                                    ]}
                                  >
                                    {detalhes.title}
                                  </Text>

                                  {detalhes.releaseDate ? (

                                    <Text
                                      style={[
                                        styles.anoFilmeResenha,
                                        {
                                          color: cores.textoSecundario,
                                        },
                                      ]}
                                    >
                                      {detalhes.releaseDate.substring(0, 4)}
                                    </Text>

                                  ) : null}

                                  {detalhes.voteAverage > 0 && (

                                    <View style={styles.notaTMDB}>

                                      <FontAwesome
                                        name="star"
                                        size={12}
                                        color="#F59E0B"
                                      />

                                      <Text
                                        style={[
                                          styles.textoNotaTMDB,
                                          { color: cores.texto },
                                        ]}
                                      >
                                        {detalhes.voteAverage.toFixed(1)}
                                        {' '}no TMDB
                                      </Text>

                                    </View>

                                  )}

                                </View>

                              </View>

                              {/* SINOPSE */}

                              {detalhes.overview ? (

                                <View style={styles.sinopseContainer}>

                                  <Text
                                    style={[
                                      styles.tituloSinopse,
                                      { color: cores.texto },
                                    ]}
                                  >
                                    Sobre o conteúdo
                                  </Text>

                                  <Text
                                    style={[
                                      styles.textoSinopse,
                                      {
                                        color: cores.textoSecundario,
                                      },
                                    ]}
                                  >
                                    {detalhes.overview}
                                  </Text>

                                </View>

                              ) : null}

                            </>

                          ) : erroDetalhesDaResenha ? (

                            <View style={styles.avisoDetalhes}>

                              <FontAwesome
                                name="exclamation-circle"
                                size={19}
                                color={cores.erro}
                              />

                              <Text
                                style={[
                                  styles.textoEstado,
                                  { color: cores.textoSecundario },
                                ]}
                              >
                                Não foi possível carregar os detalhes.
                                Toque novamente no card para tentar.
                              </Text>

                            </View>

                          ) : !tipoTMDB ? (

                            <View style={styles.avisoDetalhes}>

                              <FontAwesome
                                name="gamepad"
                                size={21}
                                color={cores.primario}
                              />

                              <Text
                                style={[
                                  styles.textoEstado,
                                  { color: cores.textoSecundario },
                                ]}
                              >
                                Os detalhes deste conteúdo não estão
                                disponíveis pelo TMDB.
                              </Text>

                            </View>

                          ) : null}

                          {/* RESENHA DO USUÁRIO */}

                          <View
                            style={[
                              styles.blocoComentario,
                              {
                                backgroundColor: cores.superficie,
                              },
                            ]}
                          >

                            <View style={styles.tituloComentario}>

                              <FontAwesome
                                name="comment"
                                size={15}
                                color={cores.primario}
                              />

                              <Text
                                style={[
                                  styles.tituloComentarioTexto,
                                  { color: cores.texto },
                                ]}
                              >
                                Minha resenha
                              </Text>

                            </View>

                            <Text
                              style={[
                                styles.textoComentario,
                                { color: cores.texto },
                              ]}
                            >
                              {resenha.comentario?.trim()
                                ? resenha.comentario
                                : 'Este usuário não escreveu um comentário.'}
                            </Text>

                          </View>

                          {/* DATA */}

                          <View style={styles.rodapeResenha}>

                            <FontAwesome
                              name="clock-o"
                              size={12}
                              color={cores.textoSecundario}
                            />

                            <Text
                              style={[
                                styles.dataResenha,
                                { color: cores.textoSecundario },
                              ]}
                            >
                              Avaliado em {formatarData(resenha.criado_em)}
                            </Text>

                          </View>

                          <Text
                            style={[
                              styles.textoRecolher,
                              { color: cores.primario },
                            ]}
                          >
                            Toque para recolher
                          </Text>

                        </View>

                      )}

                    </TouchableOpacity>

                  );

                })}

              </View>

            )}

            {/* LISTAS PÚBLICAS */}

            <View style={styles.tituloListaResenhas}>

              <Text
                style={[
                  styles.tituloSecao,
                  styles.tituloSemMargem,
                  { color: cores.texto },
                ]}
              >
                Listas públicas
              </Text>

              <Text
                style={[
                  styles.contadorResenhas,
                  { color: cores.textoSecundario },
                ]}
              >
                {listas.length} listas
              </Text>

            </View>

            {carregandoListas ? (

              <View style={styles.estadoResenhas}>

                <ActivityIndicator
                  size="small"
                  color={cores.primario}
                />

                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Carregando listas...
                </Text>

              </View>

            ) : erroListas ? (

              <View
                style={[
                  styles.cartaoEstado,
                  {
                    backgroundColor: cores.cartao,
                    borderColor: cores.borda,
                  },
                ]}
              >

                <FontAwesome
                  name="exclamation-circle"
                  size={25}
                  color={cores.erro}
                />

                <Text
                  style={[
                    styles.textoEstado,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {erroListas}
                </Text>

                <TouchableOpacity
                  onPress={carregarListas}
                  style={[
                    styles.botaoRecarregar,
                    { backgroundColor: cores.primario },
                  ]}
                >

                  <Text style={styles.textoBotaoPrincipal}>
                    Tentar novamente
                  </Text>

                </TouchableOpacity>

              </View>

            ) : listas.length === 0 ? (

              <View
                style={[
                  styles.cartaoEstado,
                  {
                    backgroundColor: cores.cartao,
                    borderColor: cores.borda,
                  },
                ]}
              >

                <View
                  style={[
                    styles.iconeAtividade,
                    { backgroundColor: cores.primarioClaro },
                  ]}
                >

                  <FontAwesome
                    name="list"
                    size={22}
                    color={cores.primario}
                  />

                </View>

                <Text
                  style={[
                    styles.tituloAtividades,
                    { color: cores.texto },
                  ]}
                >
                  Nenhuma lista pública
                </Text>

                <Text
                  style={[
                    styles.descricaoAtividades,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Este usuário ainda não possui listas públicas.
                </Text>

              </View>

            ) : (

              <View style={styles.listaResenhas}>

                {listas.map((lista) => (

                  <TouchableOpacity
                    key={lista.id}
                    activeOpacity={0.85}
                    style={[
                      styles.cartaoLista,
                      {
                        backgroundColor: cores.cartao,
                        borderColor: cores.borda,
                      },
                    ]}
                    onPress={() => {
                      router.push({
                        pathname: '/listas/[id]',
                        params: { id: String(lista.id) },
                      } as any);
                    }}
                  >

                    {/* CAPA */}

                    {lista.capa ? (

                      <Image
                        source={{ uri: lista.capa }}
                        style={styles.capaLista}
                        resizeMode="cover"
                      />

                    ) : (

                      <View
                        style={[
                          styles.capaLista,
                          styles.capaListaPadrao,
                          { backgroundColor: cores.primarioClaro },
                        ]}
                      >

                        <FontAwesome
                          name="film"
                          size={32}
                          color={cores.primario}
                        />

                      </View>

                    )}

                    {/* INFORMAÇÕES */}

                    <View style={styles.infoLista}>

                      <View style={styles.linhaTituloLista}>

                        <Text
                          style={[
                            styles.nomeLista,
                            { color: cores.texto },
                          ]}
                          numberOfLines={2}
                        >
                          {lista.nome}
                        </Text>

                        <FontAwesome
                          name="globe"
                          size={15}
                          color={cores.sucesso}
                        />

                      </View>

                      <Text
                        style={[
                          styles.descricaoLista,
                          { color: cores.textoSecundario },
                        ]}
                        numberOfLines={3}
                      >
                        {lista.descricao?.trim()
                          ? lista.descricao
                          : 'Esta lista não possui descrição.'}
                      </Text>

                      <View style={styles.rodapeLista}>

                        <View style={styles.itemInformacaoLista}>

                          <FontAwesome
                            name="film"
                            size={12}
                            color={cores.primario}
                          />

                          <Text
                            style={[
                              styles.textoInformacaoLista,
                              { color: cores.textoSecundario },
                            ]}
                          >
                            {Number(lista.total_itens) || 0} itens
                          </Text>

                        </View>

                        {lista.criado_em ? (

                          <Text
                            style={[
                              styles.dataResenha,
                              { color: cores.textoSecundario },
                            ]}
                          >
                            {formatarData(lista.criado_em)}
                          </Text>

                        ) : null}

                      </View>

                      <View style={styles.abrirLista}>

                        <Text
                          style={[
                            styles.textoAbrirLista,
                            { color: cores.primario },
                          ]}
                        >
                          Ver lista
                        </Text>

                        <FontAwesome
                          name="chevron-right"
                          size={10}
                          color={cores.primario}
                        />

                      </View>

                    </View>

                  </TouchableOpacity>

                ))}

              </View>

            )}

          </>

        )}

        {/* RODAPÉ */}

        <Text
          style={[
            styles.rodape,
            { color: cores.textoSecundario },
          ]}
        >
          PixelCritic • Assista. Avalie. Descubra.
        </Text>

      </ScrollView>

    </View>

  );

}

// ==========================================
// ESTILOS
// ==========================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
  },

  centralizado: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },

  carregando: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  textoCarregando: {
    fontSize: 13,
    marginTop: 12,
  },

  conteudo: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 40,
  },

  // CABEÇALHO

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
    gap: 12,
  },

  botaoVoltarIcone: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tituloCabecalho: {
    flex: 1,
  },

  titulo: {
    fontSize: 21,
    fontWeight: 'bold',
  },

  subtitulo: {
    fontSize: 12,
    marginTop: 3,
  },

  iconeCabecalho: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // PERFIL

  cartaoPerfil: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 25,
    alignItems: 'center',
  },

  avatarContainer: {
    width: 112,
    height: 112,
    borderRadius: 56,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#A78BFA',
    marginBottom: 16,
  },

  avatarImagem: {
    width: '100%',
    height: '100%',
  },

  avatarSemFoto: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  iniciais: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
  },

  nome: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },

  textoEtiqueta: {
    fontSize: 12,
    fontWeight: '600',
  },

  botaoEditar: {
    width: '100%',
    height: 48,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 22,
  },

  textoBotaoEditar: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // SEÇÕES

  tituloSecao: {
    fontSize: 17,
    fontWeight: 'bold',
    marginTop: 28,
    marginBottom: 13,
  },

  cartaoInformacao: {
    borderRadius: 17,
    borderWidth: 1,
    padding: 17,
  },

  linhaBiografia: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
  },

  iconeInformacao: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoTexto: {
    flex: 1,
  },

  label: {
    fontSize: 11,
    marginBottom: 7,
  },

  biografia: {
    fontSize: 14,
    lineHeight: 21,
  },

  // ESTATÍSTICAS

  cartaoEstatisticas: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },

  estatistica: {
    flex: 1,
    alignItems: 'center',
  },

  iconeEstatistica: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },

  valorEstatistica: {
    fontSize: 23,
    fontWeight: 'bold',
  },

  labelEstatistica: {
    fontSize: 11,
    marginTop: 4,
  },

  divisorEstatistica: {
    width: 1,
    height: 65,
    marginHorizontal: 10,
  },

  // TÍTULOS DAS LISTAGENS

  tituloListaResenhas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
    marginBottom: 13,
  },

  tituloSemMargem: {
    marginTop: 0,
    marginBottom: 0,
  },

  contadorResenhas: {
    fontSize: 11,
  },

  listaResenhas: {
    gap: 13,
  },

  // RESENHAS

  cartaoResenha: {
    borderRadius: 17,
    borderWidth: 1,
    padding: 16,
  },

  topoResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  // CAPA NO CABEÇALHO

  iconeTipoResenha: {
    width: 48,
    height: 65,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  infoResenha: {
    flex: 1,
    minWidth: 0,
  },

  tipoResenha: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  subtipoResenha: {
    fontSize: 11,
    marginTop: 5,
  },

  idConteudo: {
    fontSize: 11,
    marginTop: 4,
  },

  notaResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F59E0B18',
  },

  valorNota: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  estrelas: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 13,
    marginBottom: 12,
  },

  comentarioResenha: {
    borderRadius: 11,
    padding: 12,
  },

  textoComentario: {
    fontSize: 13,
    lineHeight: 20,
  },

  rodapeResenha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },

  dataResenha: {
    fontSize: 11,
  },

  // RESENHA EXPANDIDA

  conteudoExpandido: {
    marginTop: 5,
  },

  divisorResenha: {
    height: 1,
    marginBottom: 16,
  },

  carregandoFilme: {
    alignItems: 'center',
    paddingVertical: 20,
  },

  detalhesFilme: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },

  posterResenha: {
    width: 105,
    height: 155,
    borderRadius: 12,
  },

  posterSemImagem: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoFilmeResenha: {
    flex: 1,
    paddingTop: 5,
  },

  tituloFilmeResenha: {
    fontSize: 17,
    fontWeight: 'bold',
    lineHeight: 23,
  },

  anoFilmeResenha: {
    fontSize: 12,
    marginTop: 8,
  },

  notaTMDB: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },

  textoNotaTMDB: {
    fontSize: 12,
    fontWeight: '600',
  },

  sinopseContainer: {
    marginTop: 17,
  },

  tituloSinopse: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 7,
  },

  textoSinopse: {
    fontSize: 12,
    lineHeight: 19,
  },

  avisoDetalhes: {
    alignItems: 'center',
    paddingVertical: 17,
    paddingHorizontal: 10,
  },

  blocoComentario: {
    borderRadius: 12,
    padding: 14,
    marginTop: 17,
  },

  tituloComentario: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },

  tituloComentarioTexto: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  textoRecolher: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 14,
  },

  // LISTAS PÚBLICAS

  cartaoLista: {
    borderRadius: 17,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    gap: 13,
    overflow: 'hidden',
  },

  capaLista: {
    width: 105,
    height: 135,
    borderRadius: 12,
  },

  capaListaPadrao: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoLista: {
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
  },

  linhaTituloLista: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 7,
  },

  nomeLista: {
    flex: 1,
    fontSize: 14,
    fontWeight: 'bold',
  },

  descricaoLista: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 9,
  },

  rodapeLista: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 13,
  },

  itemInformacaoLista: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  textoInformacaoLista: {
    fontSize: 11,
    fontWeight: '600',
  },

  abrirLista: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 7,
    marginTop: 10,
  },

  textoAbrirLista: {
    fontSize: 11,
    fontWeight: 'bold',
  },

  // ESTADOS DE CARREGAMENTO

  estadoResenhas: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },

  textoEstado: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 9,
  },

  cartaoEstado: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 23,
    alignItems: 'center',
  },

  botaoRecarregar: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 15,
  },

  // PERFIL PRIVADO

  cartaoPrivado: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 25,
    alignItems: 'center',
    marginTop: 25,
  },

  iconePrivado: {
    width: 65,
    height: 65,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },

  tituloPrivado: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  descricaoPrivado: {
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 10,
  },

  // ATIVIDADES VAZIAS

  iconeAtividade: {
    width: 55,
    height: 55,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  tituloAtividades: {
    fontSize: 16,
    fontWeight: 'bold',
  },

  descricaoAtividades: {
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },

  // ERROS

  iconeErro: {
    width: 70,
    height: 70,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  tituloErro: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  descricaoErro: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },

  botaoPrincipal: {
    paddingHorizontal: 25,
    height: 47,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },

  textoBotaoPrincipal: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  botaoVoltar: {
    padding: 15,
    marginTop: 5,
  },

  // RODAPÉ

  rodape: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 35,
  },

});