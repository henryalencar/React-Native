
import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Switch,
} from 'react-native';

import { FontAwesome } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTema } from '../src/contexts/temaContext';
import { useIdioma } from '../src/contexts/idiomaContext';

import useNotificacao from '../src/hooks/useNotificacao';

import {
  listarMinhasListas,
  listarListasPublicas,
  criarLista,
  excluirLista,
  type Lista,
} from '../src/services/api/listasService';

// ======================================
// CONSTANTES
// ======================================

const CHAVE_TOKEN = '@myEntertainment:token';

type AbaLista = 'minhas' | 'explorar';

const LIMITE_PUBLICAS = 10;

// ======================================
// TRADUÇÕES
// ======================================

const TEXTOS = {
  pt: {
    erro: 'Erro',
    atencao: 'Atenção',
    carregarMinhasErro: 'Não foi possível carregar suas listas.',
    carregarPublicasErro: 'Não foi possível carregar as listas públicas.',
    nomeObrigatorio: 'Informe um nome para sua lista.',
    nomeLimite: 'O nome deve ter no máximo 100 caracteres.',
    descricaoLimite: 'A descrição deve ter no máximo 500 caracteres.',
    sessao: 'Sessão não encontrada',
    sessaoDescricao: 'Entre novamente na sua conta para criar uma lista.',
    listaCriada: 'Lista criada!',
    listaCriadaDescricao: 'Sua nova lista foi criada com sucesso.',
    criarErro: 'Não foi possível criar sua lista.',
    listaExcluida: 'Lista excluída',
    listaExcluidaDescricao: 'A lista foi removida com sucesso.',
    excluirTitulo: 'Excluir lista?',
    excluirDescricao: 'Tem certeza de que deseja excluir esta lista? Todos os conteúdos associados também serão removidos. Esta ação não pode ser desfeita.',
    confirmarExclusao: 'Excluir lista',
    excluindo: 'Excluindo...',
    minhasListas: 'Minhas listas',
    descricaoCabecalho: 'Organize seus filmes, séries, animes e jogos.',
    resumo: 'Suas coleções personalizadas',
    listasCriadas: 'listas criadas',
    criarNova: 'Criar nova lista',
    explorar: 'Explorar',
    suasListas: 'Suas listas',
    listasComunidade: 'Listas da comunidade',
    encontradas: 'encontradas',
    carregando: 'Carregando listas...',
    privada: 'Privada',
    publica: 'Pública',
    usuario: 'Usuário',
    conteudos: 'conteúdos',
    vazioMinhas: 'Você ainda não tem listas',
    vazioMinhasDescricao: 'Crie sua primeira lista e organize seus conteúdos favoritos do seu jeito.',
    vazioPublicas: 'Nenhuma lista pública encontrada',
    vazioPublicasDescricao: 'Quando outros usuários criarem listas públicas, elas aparecerão aqui.',
    carregarMais: 'Carregar mais listas',
    novaLista: 'Nova lista',
    criarColecao: 'Crie uma coleção personalizada.',
    nomeLista: 'Nome da lista *',
    placeholderNome: 'Ex.: Meus filmes favoritos',
    descricao: 'Descrição',
    placeholderDescricao: 'Conte um pouco sobre sua lista...',
    imagemCapa: 'Imagem da capa (opcional)',
    placeholderCapa: 'Cole a URL de uma imagem',
    listaPublica: 'Lista pública',
    listaPrivada: 'Lista privada',
    descricaoPublica: 'Outras pessoas poderão encontrar e visualizar sua lista.',
    descricaoPrivada: 'Somente você poderá visualizar sua lista.',
    criarLista: 'Criar lista',
    cancelar: 'Cancelar',
  },

  en: {
    erro: 'Error',
    atencao: 'Attention',
    carregarMinhasErro: 'Could not load your lists.',
    carregarPublicasErro: 'Could not load public lists.',
    nomeObrigatorio: 'Enter a name for your list.',
    nomeLimite: 'The name must be no longer than 100 characters.',
    descricaoLimite: 'The description must be no longer than 500 characters.',
    sessao: 'Session not found',
    sessaoDescricao: 'Please sign in again to create a list.',
    listaCriada: 'List created!',
    listaCriadaDescricao: 'Your new list was successfully created.',
    criarErro: 'Could not create your list.',
    listaExcluida: 'List deleted',
    listaExcluidaDescricao: 'The list was successfully removed.',
    excluirTitulo: 'Delete list?',
    excluirDescricao: 'Are you sure you want to delete this list? All associated items will also be removed. This action cannot be undone.',
    confirmarExclusao: 'Delete list',
    excluindo: 'Deleting...',
    minhasListas: 'My lists',
    descricaoCabecalho: 'Organize your movies, TV shows, anime and games.',
    resumo: 'Your custom collections',
    listasCriadas: 'lists created',
    criarNova: 'Create new list',
    explorar: 'Explore',
    suasListas: 'Your lists',
    listasComunidade: 'Community lists',
    encontradas: 'found',
    carregando: 'Loading lists...',
    privada: 'Private',
    publica: 'Public',
    usuario: 'User',
    conteudos: 'items',
    vazioMinhas: 'You have no lists yet',
    vazioMinhasDescricao: 'Create your first list and organize your favorite content your way.',
    vazioPublicas: 'No public lists found',
    vazioPublicasDescricao: 'When other users create public lists, they will appear here.',
    carregarMais: 'Load more lists',
    novaLista: 'New list',
    criarColecao: 'Create a custom collection.',
    nomeLista: 'List name *',
    placeholderNome: 'E.g.: My favorite movies',
    descricao: 'Description',
    placeholderDescricao: 'Tell us a little about your list...',
    imagemCapa: 'Cover image (optional)',
    placeholderCapa: 'Paste an image URL',
    listaPublica: 'Public list',
    listaPrivada: 'Private list',
    descricaoPublica: 'Other people will be able to find and view your list.',
    descricaoPrivada: 'Only you will be able to view your list.',
    criarLista: 'Create list',
    cancelar: 'Cancel',
  },

  es: {
    erro: 'Error',
    atencao: 'Atención',
    carregarMinhasErro: 'No se pudieron cargar tus listas.',
    carregarPublicasErro: 'No se pudieron cargar las listas públicas.',
    nomeObrigatorio: 'Introduce un nombre para tu lista.',
    nomeLimite: 'El nombre debe tener un máximo de 100 caracteres.',
    descricaoLimite: 'La descripción debe tener un máximo de 500 caracteres.',
    sessao: 'Sesión no encontrada',
    sessaoDescricao: 'Inicia sesión nuevamente para crear una lista.',
    listaCriada: '¡Lista creada!',
    listaCriadaDescricao: 'Tu nueva lista se creó correctamente.',
    criarErro: 'No se pudo crear tu lista.',
    listaExcluida: 'Lista eliminada',
    listaExcluidaDescricao: 'La lista se eliminó correctamente.',
    excluirTitulo: '¿Eliminar lista?',
    excluirDescricao: '¿Seguro que deseas eliminar esta lista? También se eliminarán todos los contenidos asociados. Esta acción no se puede deshacer.',
    confirmarExclusao: 'Eliminar lista',
    excluindo: 'Eliminando...',
    minhasListas: 'Mis listas',
    descricaoCabecalho: 'Organiza tus películas, series, anime y juegos.',
    resumo: 'Tus colecciones personalizadas',
    listasCriadas: 'listas creadas',
    criarNova: 'Crear nueva lista',
    explorar: 'Explorar',
    suasListas: 'Tus listas',
    listasComunidade: 'Listas de la comunidad',
    encontradas: 'encontradas',
    carregando: 'Cargando listas...',
    privada: 'Privada',
    publica: 'Pública',
    usuario: 'Usuario',
    conteudos: 'contenidos',
    vazioMinhas: 'Todavía no tienes listas',
    vazioMinhasDescricao: 'Crea tu primera lista y organiza tus contenidos favoritos a tu manera.',
    vazioPublicas: 'No se encontraron listas públicas',
    vazioPublicasDescricao: 'Cuando otros usuarios creen listas públicas, aparecerán aquí.',
    carregarMais: 'Cargar más listas',
    novaLista: 'Nueva lista',
    criarColecao: 'Crea una colección personalizada.',
    nomeLista: 'Nombre de la lista *',
    placeholderNome: 'Ej.: Mis películas favoritas',
    descricao: 'Descripción',
    placeholderDescricao: 'Cuéntanos un poco sobre tu lista...',
    imagemCapa: 'Imagen de portada (opcional)',
    placeholderCapa: 'Pega la URL de una imagen',
    listaPublica: 'Lista pública',
    listaPrivada: 'Lista privada',
    descricaoPublica: 'Otras personas podrán encontrar y ver tu lista.',
    descricaoPrivada: 'Solo tú podrás ver tu lista.',
    criarLista: 'Crear lista',
    cancelar: 'Cancelar',
  },
};

// ======================================
// TELA PRINCIPAL
// ======================================

export default function Listas() {
  const { cores } = useTema();
  const { idioma } = useIdioma();

  const t = TEXTOS[idioma] || TEXTOS.pt;

  // HOOK DE NOTIFICAÇÕES

  const {
    notificacao,
    visivel,
    sucesso,
    erro: notificarErro,
    aviso,
    fechar,
  } = useNotificacao();

  // LISTAS

  const [minhasListas, setMinhasListas] = useState<Lista[]>([]);
  const [listasPublicas, setListasPublicas] = useState<Lista[]>([]);

  // NAVEGAÇÃO

  const [aba, setAba] = useState<AbaLista>('minhas');

  // CARREGAMENTO

  const [carregandoMinhas, setCarregandoMinhas] = useState(true);
  const [carregandoPublicas, setCarregandoPublicas] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [carregandoMais, setCarregandoMais] = useState(false);

  // PAGINAÇÃO

  const [paginaPublica, setPaginaPublica] = useState(1);
  const [temMaisPublicas, setTemMaisPublicas] = useState(false);

  // CRIAÇÃO

  const [modalCriar, setModalCriar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [listaParaExcluir, setListaParaExcluir] = useState<Lista | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [capa, setCapa] = useState('');
  const [publica, setPublica] = useState(false);

  // ======================================
  // BUSCAR MINHAS LISTAS
  // ======================================
const carregarMinhasListas = useCallback(async () => {

  try {
    setCarregandoMinhas(true);

    const token = await AsyncStorage.getItem(CHAVE_TOKEN);


    if (!token) {
      setMinhasListas([]);
      return;
    }

    const resposta = await listarMinhasListas(token);


    setMinhasListas(resposta.listas || []);
  } catch (erro) {
    console.error('Erro ao carregar minhas listas:', erro);

    notificarErro(
      erro instanceof Error ? erro.message : t.carregarMinhasErro
    );
  } finally {
    setCarregandoMinhas(false);
  }
}, [notificarErro, t]);

  // ======================================
  // BUSCAR LISTAS PÚBLICAS
  // ======================================

  const carregarListasPublicas = useCallback(
    async (pagina: number = 1, adicionar: boolean = false) => {
      try {
        if (adicionar) {
          setCarregandoMais(true);
        } else {
          setCarregandoPublicas(true);
        }

        const resposta = await listarListasPublicas(
          pagina,
          LIMITE_PUBLICAS
        );

        setListasPublicas((anteriores) =>
          adicionar
            ? [...anteriores, ...resposta.listas]
            : resposta.listas
        );

        setPaginaPublica(resposta.pagina);
        setTemMaisPublicas(resposta.temMais);
      } catch (erro) {
        console.error('Erro ao carregar listas públicas:', erro);

        notificarErro(
          erro instanceof Error
            ? erro.message
            : t.carregarPublicasErro
        );
      } finally {
        setCarregandoPublicas(false);
        setCarregandoMais(false);
      }
    },
    [notificarErro, t]
  );

  // ======================================
  // CARREGAR AO ABRIR A TELA
  // ======================================

  useFocusEffect(
    useCallback(() => {
      carregarMinhasListas();
      carregarListasPublicas(1, false);
    }, [carregarMinhasListas, carregarListasPublicas])
  );

  // ======================================
  // ATUALIZAR
  // ======================================

  async function atualizar() {
    try {
      setAtualizando(true);

      if (aba === 'minhas') {
        await carregarMinhasListas();
      } else {
        await carregarListasPublicas(1, false);
      }
    } finally {
      setAtualizando(false);
    }
  }

  // ======================================
  // CARREGAR MAIS LISTAS PÚBLICAS
  // ======================================

  async function carregarMais() {
    if (carregandoMais || !temMaisPublicas) {
      return;
    }

    await carregarListasPublicas(
      paginaPublica + 1,
      true
    );
  }

  // ======================================
  // LIMPAR FORMULÁRIO
  // ======================================

  function limparFormulario() {
    setNome('');
    setDescricao('');
    setCapa('');
    setPublica(false);
  }

  // ======================================
  // ABRIR MODAL
  // ======================================

  function abrirCriacao() {
    limparFormulario();
    setModalCriar(true);
  }

  // ======================================
  // CRIAR LISTA
  // ======================================

  async function salvarLista() {
    if (!nome.trim()) {
      aviso(t.nomeObrigatorio);
      return;
    }

    if (nome.trim().length > 100) {
      aviso(t.nomeLimite);
      return;
    }

    if (descricao.trim().length > 500) {
      aviso(t.descricaoLimite);
      return;
    }

    try {
      setSalvando(true);

      const token = await AsyncStorage.getItem(CHAVE_TOKEN);

      if (!token) {
        aviso(t.sessaoDescricao);
        return;
      }

      await criarLista(
        {
          nome: nome.trim(),
          descricao: descricao.trim(),
          privacidade: publica ? 'publica' : 'privada',
          capa: capa.trim() || null,
        },
        token
      );

      setModalCriar(false);
      limparFormulario();

      await carregarMinhasListas();

      setAba('minhas');

      sucesso(t.listaCriadaDescricao);
    } catch (erro) {
      notificarErro(
        erro instanceof Error
          ? erro.message
          : t.criarErro
      );
    } finally {
      setSalvando(false);
    }
  }

  // ======================================
  // EXCLUIR LISTA
  // ======================================

  async function confirmarExclusaoLista() {
    if (!listaParaExcluir || excluindo) return;

    try {
      setExcluindo(true);
      const token = await AsyncStorage.getItem(CHAVE_TOKEN);

      if (!token) {
        aviso(t.sessaoDescricao);
        return;
      }

      await excluirLista(listaParaExcluir.id, token);

      setMinhasListas((anteriores) =>
        anteriores.filter((item) => item.id !== listaParaExcluir.id)
      );
      setListaParaExcluir(null);
      sucesso(t.listaExcluidaDescricao);
    } catch (erro) {
      notificarErro(
        erro instanceof Error ? erro.message : t.carregarMinhasErro
      );
    } finally {
      setExcluindo(false);
    }
  }

  // ======================================
  // ABRIR DETALHES DA LISTA
  // ======================================

  function abrirLista(lista: Lista) {
    router.push({
      pathname: '/listas/[id]',
      params: {
        id: String(lista.id),
      },
    });
  }

  // ======================================
  // ABAS
  // ======================================

  function renderAba(
    tipo: AbaLista,
    titulo: string,
    icone: string
  ) {
    const selecionada = aba === tipo;

    return (
      <TouchableOpacity
        key={tipo}
        style={[
          styles.botaoAba,
          {
            backgroundColor: selecionada
              ? '#7C3AED'
              : cores.superficie,
            borderColor: selecionada
              ? '#7C3AED'
              : cores.borda,
          },
        ]}
        onPress={() => setAba(tipo)}
        activeOpacity={0.8}
      >
        <FontAwesome
          name={icone as any}
          size={15}
          color={selecionada ? '#FFFFFF' : cores.textoSecundario}
        />

        <Text
          style={[
            styles.textoAba,
            {
              color: selecionada
                ? '#FFFFFF'
                : cores.texto,
            },
          ]}
        >
          {titulo}
        </Text>
      </TouchableOpacity>
    );
  }

  // ======================================
  // CARD DE LISTA
  // ======================================

  function renderLista(lista: Lista, ehPublica: boolean) {
    const privada = lista.privacidade === 'privada';

    return (
      <TouchableOpacity
        key={lista.id}
        style={[
          styles.cardLista,
          {
            backgroundColor: cores.superficie,
            borderColor: cores.borda,
          },
        ]}
        onPress={() => abrirLista(lista)}
        activeOpacity={0.85}
      >
        <View style={styles.areaCapa}>
          {lista.capa ? (
            <Image
              source={{ uri: lista.capa }}
              style={styles.imagemCapa}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.capaVazia}>
              <FontAwesome
                name="list-alt"
                size={35}
                color="#FFFFFF"
              />
            </View>
          )}
        </View>

        <View style={styles.informacoesLista}>
          <View style={styles.linhaPrivacidade}>
            <View
              style={[
                styles.seloPrivacidade,
                {
                  backgroundColor: privada
                    ? 'rgba(245,158,11,0.15)'
                    : 'rgba(16,185,129,0.15)',
                },
              ]}
            >
              <FontAwesome
                name={privada ? 'lock' : 'globe'}
                size={10}
                color={privada ? '#F59E0B' : '#10B981'}
              />

              <Text
                style={[
                  styles.textoPrivacidade,
                  {
                    color: privada ? '#F59E0B' : '#10B981',
                  },
                ]}
              >
                {privada ? t.privada : t.publica}
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.nomeLista,
              { color: cores.texto },
            ]}
            numberOfLines={2}
          >
            {lista.nome}
          </Text>

          {!!lista.descricao && (
            <Text
              style={[
                styles.descricaoLista,
                { color: cores.textoSecundario },
              ]}
              numberOfLines={2}
            >
              {lista.descricao}
            </Text>
          )}

          {ehPublica && (
            <View style={styles.criador}>
              <FontAwesome
                name="user-circle"
                size={12}
                color={cores.textoSecundario}
              />

              <Text
                style={[
                  styles.textoCriador,
                  { color: cores.textoSecundario },
                ]}
                numberOfLines={1}
              >
                {lista.usuario_nome || t.usuario}
              </Text>
            </View>
          )}

          <View style={styles.rodapeCard}>
            <View style={styles.quantidadeItens}>
              <FontAwesome
                name="film"
                size={12}
                color="#A78BFA"
              />

              <Text
                style={[
                  styles.textoQuantidade,
                  { color: cores.textoSecundario },
                ]}
              >
                {lista.total_itens ?? 0} {t.conteudos}
              </Text>
            </View>

            <View style={styles.acoesCard}>
              {!ehPublica && (
                <TouchableOpacity
                  style={styles.botaoExcluirCard}
                  activeOpacity={0.75}
                  onPress={(evento) => {
                    evento.stopPropagation();
                    setListaParaExcluir(lista);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Excluir lista ${lista.nome}`}
                >
                  <FontAwesome name="trash" size={14} color="#F87171" />
                </TouchableOpacity>
              )}
              <FontAwesome name="chevron-right" size={13} color="#A78BFA" />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  // ======================================
  // ESTADO VAZIO
  // ======================================

  function renderVazio(
    titulo: string,
    descricao: string,
    icone: string
  ) {
    return (
      <View
        style={[
          styles.estadoVazio,
          {
            backgroundColor: cores.superficie,
            borderColor: cores.borda,
          },
        ]}
      >
        <View style={styles.iconeVazio}>
          <FontAwesome
            name={icone as any}
            size={34}
            color="#A78BFA"
          />
        </View>

        <Text
          style={[
            styles.tituloVazio,
            { color: cores.texto },
          ]}
        >
          {titulo}
        </Text>

        <Text
          style={[
            styles.descricaoVazio,
            { color: cores.textoSecundario },
          ]}
        >
          {descricao}
        </Text>
      </View>
    );
  }

  // ======================================
  // CONTEÚDO PRINCIPAL
  // ======================================

  const listasAtuais =
    aba === 'minhas' ? minhasListas : listasPublicas;

  const carregando =
    aba === 'minhas' ? carregandoMinhas : carregandoPublicas;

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
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={atualizar}
            tintColor="#7C3AED"
          />
        }
      >
        {/* CABEÇALHO */}

        <View style={styles.cabecalho}>
          <View style={{ flex: 1 }}>
            <Text style={styles.subtitulo}>
              MY ENTERTAINMENT
            </Text>

            <Text
              style={[
                styles.titulo,
                { color: cores.texto },
              ]}
            >
              {t.minhasListas}
            </Text>

            <Text
              style={[
                styles.descricao,
                { color: cores.textoSecundario },
              ]}
            >
              {t.descricaoCabecalho}
            </Text>
          </View>

          <View style={styles.iconeCabecalho}>
            <FontAwesome
              name="list-alt"
              size={25}
              color="#FFFFFF"
            />
          </View>
        </View>

        {/* RESUMO */}

        <View style={styles.cartaoResumo}>
          <View>
            <Text style={styles.textoResumo}>
              {t.resumo}
            </Text>

            <Text style={styles.numeroResumo}>
              {minhasListas.length}
            </Text>

            <Text style={styles.legendaResumo}>
              {t.listasCriadas}
            </Text>
          </View>

          <FontAwesome
            name="folder-open"
            size={48}
            color="rgba(255,255,255,0.25)"
          />
        </View>

        {/* CRIAR LISTA */}

        <TouchableOpacity
          style={styles.botaoCriar}
          onPress={abrirCriacao}
          activeOpacity={0.85}
        >
          <FontAwesome
            name="plus-circle"
            size={19}
            color="#FFFFFF"
          />

          <Text style={styles.textoBotaoCriar}>
            {t.criarNova}
          </Text>
        </TouchableOpacity>

        {/* ABAS */}

        <View style={styles.abas}>
          {renderAba('minhas', t.minhasListas, 'folder')}
          {renderAba('explorar', t.explorar, 'globe')}
        </View>

        {/* CABEÇALHO DA LISTAGEM */}

        <View style={styles.cabecalhoListas}>
          <Text
            style={[
              styles.tituloSecao,
              { color: cores.texto },
            ]}
          >
            {aba === 'minhas'
              ? t.suasListas
              : t.listasComunidade}
          </Text>

          <Text
            style={[
              styles.contador,
              { color: cores.textoSecundario },
            ]}
          >
            {listasAtuais.length} {t.encontradas}
          </Text>
        </View>

        {/* LISTAGEM */}

        {carregando ? (
          <View style={styles.carregando}>
            <ActivityIndicator
              size="large"
              color="#7C3AED"
            />

            <Text
              style={[
                styles.textoCarregando,
                { color: cores.textoSecundario },
              ]}
            >
              {t.carregando}
            </Text>
          </View>
        ) : listasAtuais.length > 0 ? (
          <View style={styles.lista}>
            {listasAtuais.map((lista) =>
              renderLista(lista, aba === 'explorar')
            )}
          </View>
        ) : (
          aba === 'minhas'
            ? renderVazio(
                t.vazioMinhas,
                t.vazioMinhasDescricao,
                'folder-open-o'
              )
            : renderVazio(
                t.vazioPublicas,
                t.vazioPublicasDescricao,
                'globe'
              )
        )}

        {/* CARREGAR MAIS */}

        {aba === 'explorar' && temMaisPublicas && (
          <TouchableOpacity
            style={styles.botaoCarregarMais}
            onPress={carregarMais}
            disabled={carregandoMais}
            activeOpacity={0.8}
          >
            {carregandoMais ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.textoCarregarMais}>
                  {t.carregarMais}
                </Text>

                <FontAwesome
                  name="plus"
                  size={13}
                  color="#FFFFFF"
                />
              </>
            )}
          </TouchableOpacity>
        )}

        {/* RODAPÉ */}

        <View style={styles.rodape}>
          <Text style={{ color: cores.textoSecundario }}>
            MY ENTERTAINMENT © 2026
          </Text>
        </View>
      </ScrollView>

      {/* ======================================
          MODAL DE CRIAÇÃO
      ====================================== */}

      <Modal
        visible={modalCriar}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!salvando) {
            setModalCriar(false);
          }
        }}
      >
        <View style={styles.fundoModal}>
          <View
            style={[
              styles.conteudoModal,
              { backgroundColor: cores.superficie },
            ]}
          >
            <View style={styles.cabecalhoModal}>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.tituloModal,
                    { color: cores.texto },
                  ]}
                >
                  {t.novaLista}
                </Text>

                <Text
                  style={[
                    styles.subtituloModal,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {t.criarColecao}
                </Text>
              </View>

              <TouchableOpacity
                disabled={salvando}
                onPress={() => setModalCriar(false)}
              >
                <FontAwesome
                  name="times"
                  size={21}
                  color={cores.textoSecundario}
                />
              </TouchableOpacity>
            </View>

            {/* NOME */}

            <Text
              style={[
                styles.label,
                { color: cores.texto },
              ]}
            >
              {t.nomeLista}
            </Text>

            <TextInput
              style={[
                styles.input,
                {
                  color: cores.texto,
                  backgroundColor: cores.fundo,
                  borderColor: cores.borda,
                },
              ]}
              placeholder={t.placeholderNome}
              placeholderTextColor={cores.textoSecundario}
              value={nome}
              onChangeText={setNome}
              maxLength={100}
              editable={!salvando}
            />

            {/* DESCRIÇÃO */}

            <Text
              style={[
                styles.label,
                { color: cores.texto },
              ]}
            >
              {t.descricao}
            </Text>

            <TextInput
              style={[
                styles.input,
                styles.inputDescricao,
                {
                  color: cores.texto,
                  backgroundColor: cores.fundo,
                  borderColor: cores.borda,
                },
              ]}
              placeholder={t.placeholderDescricao}
              placeholderTextColor={cores.textoSecundario}
              value={descricao}
              onChangeText={setDescricao}
              maxLength={500}
              multiline
              textAlignVertical="top"
              editable={!salvando}
            />

            {/* CAPA */}

            <Text
              style={[
                styles.label,
                { color: cores.texto },
              ]}
            >
              {t.imagemCapa}
            </Text>

            <TextInput
              style={[
                styles.input,
                {
                  color: cores.texto,
                  backgroundColor: cores.fundo,
                  borderColor: cores.borda,
                },
              ]}
              placeholder={t.placeholderCapa}
              placeholderTextColor={cores.textoSecundario}
              value={capa}
              onChangeText={setCapa}
              autoCapitalize="none"
              editable={!salvando}
            />

            {/* PRIVACIDADE */}

            <View
              style={[
                styles.areaPrivacidade,
                { borderColor: cores.borda },
              ]}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.linhaPrivacidadeModal}>
                  <FontAwesome
                    name={publica ? 'globe' : 'lock'}
                    size={17}
                    color={publica ? '#10B981' : '#F59E0B'}
                  />

                  <Text
                    style={[
                      styles.tituloPrivacidade,
                      { color: cores.texto },
                    ]}
                  >
                    {publica ? t.listaPublica : t.listaPrivada}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.descricaoPrivacidade,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {publica
                    ? t.descricaoPublica
                    : t.descricaoPrivada}
                </Text>
              </View>

              <Switch
                value={publica}
                onValueChange={setPublica}
                disabled={salvando}
                trackColor={{
                  false: '#64748B',
                  true: '#10B981',
                }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* BOTÕES */}

            <TouchableOpacity
              style={[
                styles.botaoSalvar,
                salvando && { opacity: 0.7 },
              ]}
              onPress={salvarLista}
              disabled={salvando}
              activeOpacity={0.8}
            >
              {salvando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <FontAwesome
                    name="check"
                    size={15}
                    color="#FFFFFF"
                  />

                  <Text style={styles.textoBotaoSalvar}>
                    {t.criarLista}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botaoCancelar}
              disabled={salvando}
              onPress={() => setModalCriar(false)}
            >
              <Text
                style={[
                  styles.textoCancelar,
                  { color: cores.textoSecundario },
                ]}
              >
                {t.cancelar}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ======================================
          CONFIRMAÇÃO DE EXCLUSÃO
      ====================================== */}

      <Modal
        visible={!!listaParaExcluir}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!excluindo) setListaParaExcluir(null);
        }}
      >
        <View style={styles.fundoModal}>
          <View style={[styles.modalExclusao, { backgroundColor: cores.superficie }]}>
            <View style={styles.iconeExclusao}>
              <FontAwesome name="trash" size={25} color="#F87171" />
            </View>

            <Text style={[styles.tituloExclusao, { color: cores.texto }]}>
              {t.excluirTitulo}
            </Text>

            <Text style={[styles.nomeExclusao, { color: '#A78BFA' }]} numberOfLines={2}>
              {listaParaExcluir?.nome}
            </Text>

            <Text style={[styles.descricaoExclusao, { color: cores.textoSecundario }]}>
              {t.excluirDescricao}
            </Text>

            <TouchableOpacity
              style={[styles.botaoConfirmarExclusao, excluindo && { opacity: 0.7 }]}
              onPress={confirmarExclusaoLista}
              disabled={excluindo}
              activeOpacity={0.85}
            >
              {excluindo ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <FontAwesome name="trash" size={15} color="#FFFFFF" />
                  <Text style={styles.textoConfirmarExclusao}>{t.confirmarExclusao}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botaoCancelarExclusao}
              onPress={() => setListaParaExcluir(null)}
              disabled={excluindo}
            >
              <Text style={[styles.textoCancelar, { color: cores.textoSecundario }]}>{t.cancelar}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ======================================
          NOTIFICAÇÃO
      ====================================== */}

      {visivel && notificacao && (
        <View
          pointerEvents="box-none"
          style={styles.containerNotificacao}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={fechar}
            style={[
              styles.notificacao,
              {
                backgroundColor: cores.superficie,
                borderColor:
                  notificacao.tipo === 'sucesso'
                    ? '#10B981'
                    : notificacao.tipo === 'erro'
                      ? '#EF4444'
                      : notificacao.tipo === 'aviso'
                        ? '#F59E0B'
                        : '#3B82F6',
              },
            ]}
          >
            <FontAwesome
              name={
                notificacao.tipo === 'sucesso'
                  ? 'check-circle'
                  : notificacao.tipo === 'erro'
                    ? 'times-circle'
                    : notificacao.tipo === 'aviso'
                      ? 'exclamation-triangle'
                      : 'info-circle'
              }
              size={21}
              color={
                notificacao.tipo === 'sucesso'
                  ? '#10B981'
                  : notificacao.tipo === 'erro'
                    ? '#EF4444'
                    : notificacao.tipo === 'aviso'
                      ? '#F59E0B'
                      : '#3B82F6'
              }
            />

            <Text
              style={[
                styles.textoNotificacao,
                { color: cores.texto },
              ]}
            >
              {notificacao.mensagem}
            </Text>

            <FontAwesome
              name="times"
              size={14}
              color={cores.textoSecundario}
            />
          </TouchableOpacity>
        </View>
      )}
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
    paddingHorizontal: 20,
    paddingTop: 25,
    paddingBottom: 35,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },

  subtitulo: {
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 7,
    color: '#A78BFA',
  },

  titulo: {
    fontSize: 29,
    fontWeight: '900',
  },

  descricao: {
    fontSize: 13,
    marginTop: 7,
  },

  iconeCabecalho: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
  },

  cartaoResumo: {
    borderRadius: 20,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    backgroundColor: '#7C3AED',
  },

  textoResumo: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  numeroResumo: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
    marginTop: 5,
  },

  legendaResumo: {
    color: '#E9D5FF',
    fontSize: 12,
    marginTop: 2,
  },

  botaoCriar: {
    height: 53,
    borderRadius: 13,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 25,
  },

  textoBotaoCriar: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  abas: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 27,
  },

  botaoAba: {
    flex: 1,
    height: 47,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  textoAba: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  cabecalhoListas: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  tituloSecao: {
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  contador: {
    fontSize: 11,
    marginBottom: 15,
  },

  lista: {
    gap: 13,
  },

  cardLista: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    minHeight: 145,
  },

  areaCapa: {
    width: 105,
    height: 125,
    borderRadius: 11,
    overflow: 'hidden',
  },

  imagemCapa: {
    width: '100%',
    height: '100%',
  },

  capaVazia: {
    flex: 1,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },

  informacoesLista: {
    flex: 1,
    marginLeft: 13,
    justifyContent: 'center',
  },

  linhaPrivacidade: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  seloPrivacidade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },

  textoPrivacidade: {
    fontSize: 10,
    fontWeight: 'bold',
  },

  nomeLista: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 8,
  },

  descricaoLista: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },

  criador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 7,
  },

  textoCriador: {
    fontSize: 10,
    flex: 1,
  },

  rodapeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },

  acoesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },

  botaoExcluirCard: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.25)',
  },

  quantidadeItens: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  textoQuantidade: {
    fontSize: 11,
  },

  carregando: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoCarregando: {
    fontSize: 13,
    marginTop: 12,
  },

  estadoVazio: {
    minHeight: 220,
    borderRadius: 18,
    borderWidth: 1,
    padding: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconeVazio: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: 'rgba(124,58,237,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 17,
  },

  tituloVazio: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 9,
  },

  descricaoVazio: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },

  botaoCarregarMais: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 20,
  },

  textoCarregarMais: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  rodape: {
    alignItems: 'center',
    marginTop: 35,
  },

  // MODAL

  fundoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  conteudoModal: {
    width: '100%',
    maxWidth: 430,
    borderRadius: 22,
    padding: 22,
    maxHeight: '90%',
  },

  cabecalhoModal: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },

  tituloModal: {
    fontSize: 22,
    fontWeight: '900',
  },

  subtituloModal: {
    fontSize: 12,
    marginTop: 5,
  },

  label: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 13,
  },

  input: {
    height: 49,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    fontSize: 13,
  },

  inputDescricao: {
    height: 90,
    paddingTop: 12,
  },

  areaPrivacidade: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 15,
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  linhaPrivacidadeModal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  tituloPrivacidade: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  descricaoPrivacidade: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },

  botaoSalvar: {
    height: 51,
    borderRadius: 12,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    marginTop: 22,
  },

  textoBotaoSalvar: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  botaoCancelar: {
    alignItems: 'center',
    paddingVertical: 14,
  },

  textoCancelar: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  modalExclusao: {
    width: '100%',
    maxWidth: 390,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.2)',
  },

  iconeExclusao: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: 'rgba(239,68,68,0.13)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },

  tituloExclusao: {
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
  },

  nomeExclusao: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 9,
  },

  descricaoExclusao: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 13,
    marginBottom: 8,
  },

  botaoConfirmarExclusao: {
    width: '100%',
    height: 50,
    borderRadius: 13,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 18,
  },

  textoConfirmarExclusao: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  botaoCancelarExclusao: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 14,
  },

  // NOTIFICAÇÃO

  containerNotificacao: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 25,
    zIndex: 999,
  },

  notificacao: {
    minHeight: 58,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },

  textoNotificacao: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
});
