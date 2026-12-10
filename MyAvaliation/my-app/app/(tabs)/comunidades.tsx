
import React, { useCallback, useMemo, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { File } from 'expo-file-system';
import { FontAwesome } from '@expo/vector-icons';
import { useFocusEffect, router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

import { useTema } from '../../src/contexts/temaContext';
import { API_URL } from '../../src/services/api/config';

// ======================================
// TIPOS
// ======================================

type Categoria =
  | 'filmes'
  | 'series'
  | 'animes'
  | 'jogos'
  | 'geral';

type Comunidade = {
  id: number;
  criador_id: number;
  nome: string;
  descricao: string | null;
  categoria: Categoria;
  imagem: string | null;
  privada: number;
  criado_em: string;
  criador_nome: string;
  criador_foto: string | null;
  total_membros: number;
  participando: boolean;
  solicitacao_pendente: boolean;
};

type MembroComunidade = {
  usuario_id: number;
  nome: string;
  foto: string | null;
  papel: string;
};

type RespostaAPI = {
  sucesso: boolean;
  mensagem?: string;
  total?: number;
  comunidades?: Comunidade[];
  comunidade?: any;
  membros?: MembroComunidade[];
};

type Feedback = {
  titulo: string;
  mensagem: string;
  tipo: 'sucesso' | 'erro';
};

// ======================================
// CONFIGURAÇÕES
// ======================================

const CATEGORIAS: {
  valor: Categoria | 'todas';
  titulo: string;
  icone: string;
}[] = [
  { valor: 'todas', titulo: 'Todas', icone: 'th-large' },
  { valor: 'filmes', titulo: 'Filmes', icone: 'film' },
  { valor: 'series', titulo: 'Séries', icone: 'television' },
  { valor: 'animes', titulo: 'Animes', icone: 'star' },
  { valor: 'jogos', titulo: 'Jogos', icone: 'gamepad' },
  { valor: 'geral', titulo: 'Geral', icone: 'users' },
];

const CORES_CATEGORIAS: Record<Categoria, string> = {
  filmes: '#B4535A',
  series: '#2878C8',
  animes: '#8054B8',
  jogos: '#269B65',
  geral: '#7C3AED',
};

const ICONES_CATEGORIAS: Record<Categoria, string> = {
  filmes: 'film',
  series: 'television',
  animes: 'star',
  jogos: 'gamepad',
  geral: 'users',
};

const NOMES_CATEGORIAS: Record<Categoria, string> = {
  filmes: 'Filmes',
  series: 'Séries',
  animes: 'Animes',
  jogos: 'Jogos',
  geral: 'Geral',
};

// ======================================
// COMUNICAÇÃO COM A API
// ======================================

async function obterToken() {
  const token = await AsyncStorage.getItem('@myEntertainment:token');

  if (!token) {
    throw new Error(
      'Sua sessão não foi encontrada. Entre novamente na sua conta.'
    );
  }

  return token;
}

async function interpretarResposta(
  resposta: Response
): Promise<RespostaAPI> {
  const texto = await resposta.text();

  let resultado: RespostaAPI;

  try {
    resultado = JSON.parse(texto);
  } catch {
    throw new Error(
      `A API retornou uma resposta inválida. Código HTTP: ${resposta.status}.`
    );
  }

  if (!resposta.ok || !resultado.sucesso) {
    throw new Error(
      resultado.mensagem || 'Não foi possível concluir a operação.'
    );
  }

  return resultado;
}

async function requisicaoAPI(
  endpoint: string,
  metodo: 'GET' | 'POST' = 'GET',
  dados?: Record<string, any>
): Promise<RespostaAPI> {
  const token = await obterToken();

  const resposta = await fetch(`${API_URL}${endpoint}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    ...(dados ? { body: JSON.stringify(dados) } : {}),
  });

  return interpretarResposta(resposta);
}

async function requisicaoMultipart(
  endpoint: string,
  formulario: FormData
): Promise<RespostaAPI> {
  const token = await obterToken();

  const resposta = await fetch(`${API_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formulario,
  });

  return interpretarResposta(resposta);
}

// ======================================
// TELA PRINCIPAL
// ======================================

export default function Comunidades() {
  const { cores } = useTema();

  const [comunidades, setComunidades] = useState<Comunidade[]>([]);
  const [usuarioId, setUsuarioId] = useState<number | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');

  const [categoriaSelecionada, setCategoriaSelecionada] =
    useState<Categoria | 'todas'>('todas');

  const [abaSelecionada, setAbaSelecionada] =
    useState<'descobrir' | 'minhas'>('descobrir');

  const [modalCriacao, setModalCriacao] = useState(false);
  const [modalSolicitacao, setModalSolicitacao] = useState(false);
  const [modalDetalhes, setModalDetalhes] = useState(false);
  const [modalEdicao, setModalEdicao] = useState(false);
  const [modalConfirmarSaida, setModalConfirmarSaida] = useState(false);
  const [modalGerenciarMembros, setModalGerenciarMembros] = useState(false);
  const [membros, setMembros] = useState<MembroComunidade[]>([]);
  const [carregandoMembros, setCarregandoMembros] = useState(false);
  const [expulsandoUsuarioId, setExpulsandoUsuarioId] = useState<number | null>(null);
  const [modalFeedback, setModalFeedback] = useState<Feedback | null>(null);
  const [modalConfirmacao, setModalConfirmacao] = useState<{
    titulo: string;
    mensagem: string;
    textoConfirmar: string;
    tipo: 'perigo' | 'normal';
    acao: () => void;
  } | null>(null);

  const [nomeNovaComunidade, setNomeNovaComunidade] = useState('');
  const [descricaoNovaComunidade, setDescricaoNovaComunidade] = useState('');
  const [categoriaNovaComunidade, setCategoriaNovaComunidade] =
    useState<Categoria>('filmes');
  const [privacidadeNovaComunidade, setPrivacidadeNovaComunidade] =
    useState(false);
  const [imagemNovaComunidade, setImagemNovaComunidade] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [mensagemSolicitacao, setMensagemSolicitacao] = useState('');

  const [comunidadeSelecionada, setComunidadeSelecionada] =
    useState<Comunidade | null>(null);

  const [nomeEdicao, setNomeEdicao] = useState('');
  const [descricaoEdicao, setDescricaoEdicao] = useState('');
  const [categoriaEdicao, setCategoriaEdicao] =
    useState<Categoria>('filmes');
  const [privacidadeEdicao, setPrivacidadeEdicao] = useState(false);
  const [imagemEdicao, setImagemEdicao] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [salvando, setSalvando] = useState(false);

  // ======================================
  // USUÁRIO E COMUNIDADES
  // ======================================

  const carregarUsuario = useCallback(async () => {
    try {
      const usuarioSalvo = await AsyncStorage.getItem(
        '@myEntertainment:usuario'
      );

      if (usuarioSalvo) {
        const usuario = JSON.parse(usuarioSalvo);
        setUsuarioId(Number(usuario.id));
      }
    } catch (erro) {
      console.error('Erro ao carregar usuário:', erro);
    }
  }, []);

  const carregarComunidades = useCallback(async (
    silencioso = false
  ) => {
    try {
      if (!silencioso) setCarregando(true);

      setErro('');

      const resultado = await requisicaoAPI('/comunidades/listar.php');
      const listaAtualizada = resultado.comunidades || [];

      setComunidades(listaAtualizada);

      setComunidadeSelecionada((anterior) => {
        if (!anterior) return null;

        return (
          listaAtualizada.find((item) => item.id === anterior.id) || anterior
        );
      });
    } catch (erro: any) {
      console.error('Erro ao carregar comunidades:', erro);
      setErro(
        erro.message || 'Não foi possível carregar as comunidades.'
      );
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregarUsuario();
      carregarComunidades();
    }, [carregarUsuario, carregarComunidades])
  );

  function atualizarLista() {
    setAtualizando(true);
    carregarComunidades(true);
  }

  // ======================================
  // FILTRAGEM
  // ======================================

  const comunidadesFiltradas = useMemo(() => {
    return comunidades.filter((comunidade) => {
      const textoBusca = busca.trim().toLowerCase();

      const correspondeBusca =
        comunidade.nome.toLowerCase().includes(textoBusca) ||
        (comunidade.descricao || '').toLowerCase().includes(textoBusca) ||
        (comunidade.criador_nome || '').toLowerCase().includes(textoBusca);

      const correspondeCategoria =
        categoriaSelecionada === 'todas' ||
        comunidade.categoria === categoriaSelecionada;

      const correspondeAba =
        abaSelecionada === 'descobrir' || comunidade.participando;

      return correspondeBusca && correspondeCategoria && correspondeAba;
    });
  }, [comunidades, busca, categoriaSelecionada, abaSelecionada]);

  const totalMinhas = comunidades.filter(
    (comunidade) => comunidade.participando
  ).length;

  // ======================================
  // SELEÇÃO DE IMAGENS
  // ======================================

  async function selecionarImagem(): Promise<ImagePicker.ImagePickerAsset | null> {
    try {
      const permissao =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissao.granted) {
        setModalFeedback({
          titulo: 'Acesso à galeria',
          mensagem: 'Precisamos de acesso à galeria para escolher a foto da comunidade.',
          tipo: 'erro',
        });
        return null;
      }

      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!resultado.canceled && resultado.assets.length > 0) {
        return resultado.assets[0];
      }

      return null;
    } catch (erro) {
      console.error('Erro ao selecionar imagem:', erro);

      setModalFeedback({
        titulo: 'Não foi possível abrir a galeria',
        mensagem: 'Verifique as permissões do dispositivo e tente novamente.',
        tipo: 'erro',
      });

      return null;
    }
  }

  async function escolherImagem() {
    const imagem = await selecionarImagem();

    if (imagem) setImagemNovaComunidade(imagem);
  }

  async function escolherImagemEdicao() {
    const imagem = await selecionarImagem();

    if (imagem) setImagemEdicao(imagem);
  }

  function removerImagemSelecionada() {
    setImagemNovaComunidade(null);
  }

  function removerImagemEdicao() {
    setImagemEdicao(null);
  }

  function criarArquivoImagem(
    imagem: ImagePicker.ImagePickerAsset
  ) {
    const arquivo = new File(imagem.uri);

    return {
      arquivo,
      nome:
        imagem.fileName ||
        `comunidade_${Date.now()}.jpg`,
    };
  }

  // ======================================
  // CRIAR COMUNIDADE
  // ======================================

  async function criarComunidade() {
    const nome = nomeNovaComunidade.trim();
    const descricao = descricaoNovaComunidade.trim();

    if (!nome) {
      setModalFeedback({
        titulo: 'Nome obrigatório',
        mensagem: 'Informe o nome da sua comunidade para continuar.',
        tipo: 'erro',
      });
      return;
    }

    if (nome.length > 100 || descricao.length > 500) {
      setModalFeedback({
        titulo: 'Confira os dados',
        mensagem: 'O nome deve ter até 100 caracteres e a descrição até 500.',
        tipo: 'erro',
      });
      return;
    }

    try {
      setSalvando(true);

      const formulario = new FormData();

      formulario.append('nome', nome);
      formulario.append('descricao', descricao);
      formulario.append('categoria', categoriaNovaComunidade);
      formulario.append(
        'privada',
        privacidadeNovaComunidade ? '1' : '0'
      );

      if (imagemNovaComunidade?.uri) {
        const { arquivo, nome: nomeArquivo } =
          criarArquivoImagem(imagemNovaComunidade);

        formulario.append('imagem', arquivo, nomeArquivo);
      }

      const resultado = await requisicaoMultipart(
        '/comunidades/criar.php',
        formulario
      );

      setNomeNovaComunidade('');
      setDescricaoNovaComunidade('');
      setCategoriaNovaComunidade('filmes');
      setPrivacidadeNovaComunidade(false);
      setImagemNovaComunidade(null);
      setModalCriacao(false);

      setAbaSelecionada('minhas');
      setCategoriaSelecionada('todas');
      setBusca('');

      await carregarComunidades(true);

      setModalFeedback({
        titulo: 'Comunidade criada!',
        mensagem: resultado.mensagem || 'Sua comunidade foi criada com sucesso.',
        tipo: 'sucesso',
      });
    } catch (erro: any) {
      setModalFeedback({
        titulo: 'Não foi possível criar',
        mensagem: erro.message || 'Tente novamente.',
        tipo: 'erro',
      });
    } finally {
      setSalvando(false);
    }
  }

  // ======================================
  // DETALHES E EDIÇÃO
  // ======================================

  function abrirDetalhes(comunidade: Comunidade) {
    setComunidadeSelecionada(comunidade);
    setModalDetalhes(true);
  }

  function abrirEdicao(comunidade: Comunidade) {
    setNomeEdicao(comunidade.nome);
    setDescricaoEdicao(comunidade.descricao || '');
    setCategoriaEdicao(comunidade.categoria);
    setPrivacidadeEdicao(comunidade.privada === 1);
    setImagemEdicao(null);

    setModalDetalhes(false);
    setModalEdicao(true);
  }

  function fecharEdicao() {
    if (salvando) return;

    setModalEdicao(false);
    setImagemEdicao(null);
  }

  // ======================================
  // SALVAR EDIÇÃO
  // ======================================

  async function salvarEdicao() {
    if (!comunidadeSelecionada || salvando) return;

    const nome = nomeEdicao.trim();
    const descricao = descricaoEdicao.trim();

    if (!nome) {
      setModalFeedback({
        titulo: 'Nome obrigatório',
        mensagem: 'Informe o nome da comunidade para continuar.',
        tipo: 'erro',
      });
      return;
    }

    if (nome.length > 100 || descricao.length > 500) {
      setModalFeedback({
        titulo: 'Confira os dados',
        mensagem: 'O nome deve ter até 100 caracteres e a descrição até 500.',
        tipo: 'erro',
      });
      return;
    }

    try {
      setSalvando(true);

      let resultado: RespostaAPI;

      if (imagemEdicao) {
        const formulario = new FormData();

        formulario.append(
          'comunidade_id',
          String(comunidadeSelecionada.id)
        );
        formulario.append('nome', nome);
        formulario.append('descricao', descricao);
        formulario.append('categoria', categoriaEdicao);
        formulario.append(
          'privada',
          privacidadeEdicao ? '1' : '0'
        );

        const { arquivo, nome: nomeArquivo } =
          criarArquivoImagem(imagemEdicao);

        formulario.append('imagem', arquivo, nomeArquivo);

        resultado = await requisicaoMultipart(
          '/comunidades/editar.php',
          formulario
        );
      } else {
        resultado = await requisicaoAPI(
          '/comunidades/editar.php',
          'POST',
          {
            comunidade_id: comunidadeSelecionada.id,
            nome,
            descricao,
            categoria: categoriaEdicao,
            privada: privacidadeEdicao ? 1 : 0,
          }
        );
      }

      setModalEdicao(false);
      setImagemEdicao(null);

      await carregarComunidades(true);

      setModalFeedback({
        titulo: 'Comunidade atualizada!',
        mensagem:
          resultado.mensagem ||
          'As informações da comunidade foram atualizadas com sucesso.',
        tipo: 'sucesso',
      });
    } catch (erro: any) {
      setModalFeedback({
        titulo: 'Não foi possível editar',
        mensagem: erro.message || 'Tente novamente.',
        tipo: 'erro',
      });
    } finally {
      setSalvando(false);
    }
  }

  // ======================================
  // EXCLUIR COMUNIDADE
  // ======================================

  async function excluirComunidade() {
    if (!comunidadeSelecionada || salvando) return;

    const comunidade = comunidadeSelecionada;

    try {
      setSalvando(true);

      const resultado = await requisicaoAPI(
        '/comunidades/excluir.php',
        'POST',
        { comunidade_id: comunidade.id }
      );

      setModalEdicao(false);
      setModalDetalhes(false);
      setComunidadeSelecionada(null);
      setImagemEdicao(null);

      await carregarComunidades(true);

      setModalFeedback({
        titulo: 'Comunidade excluída!',
        mensagem:
          resultado.mensagem ||
          `A comunidade "${comunidade.nome}" foi excluída com sucesso.`,
        tipo: 'sucesso',
      });
    } catch (erro: any) {
      setModalFeedback({
        titulo: 'Não foi possível excluir',
        mensagem: erro.message || 'Tente novamente.',
        tipo: 'erro',
      });
    } finally {
      setSalvando(false);
    }
  }

  function confirmarExclusaoComunidade() {
    if (!comunidadeSelecionada || salvando) return;

    setModalConfirmacao({
      titulo: 'Excluir comunidade?',
      mensagem: `Tem certeza de que deseja excluir "${comunidadeSelecionada.nome}"? Essa ação é permanente e removerá as publicações, mensagens e participações relacionadas.`,
      textoConfirmar: 'Excluir comunidade',
      tipo: 'perigo',
      acao: () => {
        setModalConfirmacao(null);
        excluirComunidade();
      },
    });
  }

  // ======================================
  // PARTICIPAÇÃO EM COMUNIDADES
  // ======================================

  async function entrarComunidade(comunidade: Comunidade) {
    if (salvando) return;

    if (comunidade.participando) {
      abrirDetalhes(comunidade);
      return;
    }

    if (comunidade.privada === 1) {
      abrirSolicitacao(comunidade);
      return;
    }

    try {
      setSalvando(true);

      await requisicaoAPI(
        '/comunidades/entrar.php',
        'POST',
        { comunidade_id: comunidade.id }
      );

      await carregarComunidades(true);
      setModalDetalhes(false);

      setModalFeedback({
        titulo: 'Você está participando!',
        mensagem:
          `Sua entrada em "${comunidade.nome}" foi confirmada. ` +
          'Agora você faz parte desta comunidade e pode começar a interagir!',
        tipo: 'sucesso',
      });
    } catch (erro: any) {
      setModalFeedback({
        titulo: 'Não foi possível entrar',
        mensagem: erro.message || 'Tente novamente.',
        tipo: 'erro',
      });
    } finally {
      setSalvando(false);
    }
  }

  async function sairComunidade() {
    if (!comunidadeSelecionada || salvando) return;

    const comunidade = comunidadeSelecionada;

    try {
      setSalvando(true);

      const resultado = await requisicaoAPI(
        '/comunidades/sair.php',
        'POST',
        { comunidade_id: comunidade.id }
      );

      setModalConfirmarSaida(false);
      setModalDetalhes(false);

      await carregarComunidades(true);

      setModalFeedback({
        titulo: 'Você saiu da comunidade',
        mensagem:
          resultado.mensagem ||
          `Sua saída de "${comunidade.nome}" foi concluída.`,
        tipo: 'sucesso',
      });
    } catch (erro: any) {
      setModalConfirmarSaida(false);

      setModalFeedback({
        titulo: 'Não foi possível sair',
        mensagem: erro.message || 'Tente novamente.',
        tipo: 'erro',
      });
    } finally {
      setSalvando(false);
    }
  }

  // ======================================
  // GERENCIAMENTO DE MEMBROS
  // ======================================

  async function carregarMembros(comunidadeId: number) {
    try {
      setCarregandoMembros(true);
      const resultado = await requisicaoAPI(
        `/comunidades/membros.php?comunidade_id=${comunidadeId}`
      );
      setMembros(resultado.membros || []);
    } catch (erro: any) {
      setMembros([]);
      setModalFeedback({
        titulo: 'Não foi possível carregar os membros',
        mensagem: erro.message || 'Verifique sua conexão e tente novamente.',
        tipo: 'erro',
      });
    } finally {
      setCarregandoMembros(false);
    }
  }

  async function abrirGerenciamentoMembros() {
    if (!comunidadeSelecionada || comunidadeSelecionada.criador_id !== usuarioId) {
      return;
    }
    setModalDetalhes(false);
    setModalGerenciarMembros(true);
    await carregarMembros(comunidadeSelecionada.id);
  }

  function confirmarExpulsao(membro: MembroComunidade) {
    if (!comunidadeSelecionada || membro.usuario_id === comunidadeSelecionada.criador_id) return;
    if (membro.papel === 'administrador') {
      setModalFeedback({
        titulo: 'Ação não permitida',
        mensagem: 'Administradores não podem ser removidos por esta opção.',
        tipo: 'erro',
      });
      return;
    }

    setModalConfirmacao({
      titulo: 'Remover membro?',
      mensagem: `Deseja realmente remover ${membro.nome} da comunidade "${comunidadeSelecionada.nome}"? Essa pessoa poderá tentar entrar novamente, conforme as regras do grupo.`,
      textoConfirmar: 'Remover membro',
      tipo: 'perigo',
      acao: () => {
        setModalConfirmacao(null);
        expulsarMembro(membro);
      },
    });
  }

  async function expulsarMembro(membro: MembroComunidade) {
    if (!comunidadeSelecionada || expulsandoUsuarioId !== null) return;
    try {
      setExpulsandoUsuarioId(membro.usuario_id);
      const resultado = await requisicaoAPI(
        '/comunidades/expulsar.php',
        'POST',
        {
          comunidade_id: comunidadeSelecionada.id,
          usuario_id: membro.usuario_id,
        }
      );
      setMembros((atuais) => atuais.filter((item) => item.usuario_id !== membro.usuario_id));
      setComunidadeSelecionada((atual) => atual ? {
        ...atual,
        total_membros: Math.max(0, atual.total_membros - 1),
      } : atual);
      setComunidades((atuais) => atuais.map((item) => item.id === comunidadeSelecionada.id
        ? { ...item, total_membros: Math.max(0, item.total_membros - 1) }
        : item));
      setModalFeedback({
        titulo: 'Membro removido',
        mensagem: resultado.mensagem || `${membro.nome} foi removido da comunidade.`,
        tipo: 'sucesso',
      });
    } catch (erro: any) {
      setModalFeedback({
        titulo: 'Não foi possível remover o membro',
        mensagem: erro.message || 'Tente novamente.',
        tipo: 'erro',
      });
    } finally {
      setExpulsandoUsuarioId(null);
    }
  }

  // ======================================
  // SOLICITAÇÕES
  // ======================================

  function abrirSolicitacao(comunidade: Comunidade) {
    if (comunidade.solicitacao_pendente) {
      setModalFeedback({
        titulo: 'Solicitação em análise',
        mensagem: 'Sua solicitação já foi enviada. Aguarde a resposta dos administradores.',
        tipo: 'sucesso',
      });
      return;
    }

    setComunidadeSelecionada(comunidade);
    setMensagemSolicitacao('');
    setModalSolicitacao(true);
  }

  async function enviarSolicitacao() {
    if (!comunidadeSelecionada || salvando) return;

    if (mensagemSolicitacao.trim().length > 300) {
      setModalFeedback({
        titulo: 'Mensagem muito longa',
        mensagem: 'A mensagem deve ter no máximo 300 caracteres.',
        tipo: 'erro',
      });
      return;
    }

    try {
      setSalvando(true);

      const resultado = await requisicaoAPI(
        '/comunidades/solicitar.php',
        'POST',
        {
          comunidade_id: comunidadeSelecionada.id,
          mensagem: mensagemSolicitacao.trim(),
        }
      );

      setModalSolicitacao(false);
      setMensagemSolicitacao('');
      setComunidadeSelecionada(null);

      await carregarComunidades(true);

      setModalFeedback({
        titulo: 'Solicitação enviada!',
        mensagem: resultado.mensagem || 'Sua solicitação foi enviada aos administradores.',
        tipo: 'sucesso',
      });
    } catch (erro: any) {
      setModalFeedback({
        titulo: 'Não foi possível solicitar entrada',
        mensagem: erro.message || 'Tente novamente.',
        tipo: 'erro',
      });
    } finally {
      setSalvando(false);
    }
  }

  // ======================================
  // FORMATAÇÃO
  // ======================================

  function formatarMembros(total: number) {
    if (total >= 1000000) {
      return `${(total / 1000000).toFixed(1)} mi membros`;
    }

    if (total >= 1000) {
      return `${(total / 1000).toFixed(1).replace('.0', '')} mil membros`;
    }

    return `${total} membros`;
  }

  function obterNomeCategoria(categoria: Categoria) {
    return NOMES_CATEGORIAS[categoria] || 'Geral';
  }

  function obterCorCategoria(categoria: Categoria) {
    return CORES_CATEGORIAS[categoria] || CORES_CATEGORIAS.geral;
  }

  function obterIconeCategoria(categoria: Categoria) {
    return ICONES_CATEGORIAS[categoria] || 'users';
  }

  // ======================================
  // CARD DA COMUNIDADE
  // ======================================

  function renderizarComunidade(comunidade: Comunidade) {
    const corCategoria = obterCorCategoria(comunidade.categoria);

    return (
      <TouchableOpacity
        key={comunidade.id}
        activeOpacity={0.85}
        onPress={() => abrirDetalhes(comunidade)}
        style={[
          styles.card,
          {
            backgroundColor: cores.cartao,
            borderColor: cores.borda,
          },
        ]}
      >
        <View
          style={[
            styles.cardImagemContainer,
            { backgroundColor: corCategoria },
          ]}
        >
          {comunidade.imagem ? (
            <Image
              source={{ uri: comunidade.imagem }}
              style={styles.cardImagem}
              resizeMode="cover"
            />
          ) : (
            <FontAwesome
              name={obterIconeCategoria(comunidade.categoria) as any}
              size={30}
              color="#FFFFFF"
            />
          )}

          {comunidade.privada === 1 && (
            <View style={styles.iconePrivado}>
              <FontAwesome name="lock" size={11} color="#FFFFFF" />
            </View>
          )}
        </View>

        <View style={styles.cardConteudo}>
          <View style={styles.cardTituloLinha}>
            <Text
              style={[styles.nomeComunidade, { color: cores.texto }]}
              numberOfLines={1}
            >
              {comunidade.nome}
            </Text>

            {comunidade.privada === 1 && (
              <FontAwesome
                name="lock"
                size={13}
                color={cores.textoSecundario}
              />
            )}
          </View>

          <Text
            style={[
              styles.descricaoComunidade,
              { color: cores.textoSecundario },
            ]}
            numberOfLines={2}
          >
            {comunidade.descricao || 'Uma comunidade do PixelCritic.'}
          </Text>

          <View style={styles.criadorLinha}>
            {comunidade.criador_foto ? (
              <Image
                source={{ uri: comunidade.criador_foto }}
                style={styles.avatarCriador}
              />
            ) : (
              <View
                style={[
                  styles.avatarCriador,
                  styles.avatarSemFoto,
                  { backgroundColor: cores.superficie },
                ]}
              >
                <FontAwesome
                  name="user"
                  size={10}
                  color={cores.textoSecundario}
                />
              </View>
            )}

            <Text
              style={[
                styles.nomeCriador,
                { color: cores.textoSecundario },
              ]}
              numberOfLines={1}
            >
              Por {comunidade.criador_nome}
            </Text>
          </View>

          <View style={styles.informacoes}>
            <View
              style={[
                styles.tagCategoria,
                { backgroundColor: corCategoria + '20' },
              ]}
            >
              <Text
                style={[
                  styles.textoCategoriaCard,
                  { color: corCategoria },
                ]}
              >
                {obterNomeCategoria(comunidade.categoria)}
              </Text>
            </View>

            <Text
              style={[
                styles.membros,
                { color: cores.textoSecundario },
              ]}
            >
              <FontAwesome name="users" size={11} />{' '}
              {formatarMembros(comunidade.total_membros)}
            </Text>
          </View>

          {comunidade.participando ? (
            <View
              style={[
                styles.botaoParticipando,
                {
                  backgroundColor: cores.superficie,
                  borderColor: cores.borda,
                },
              ]}
            >
              <FontAwesome
                name="check-circle"
                size={13}
                color={cores.primario}
              />
              <Text
                style={[
                  styles.textoParticipando,
                  { color: cores.primario },
                ]}
              >
                Participando
              </Text>
            </View>
          ) : comunidade.solicitacao_pendente ? (
            <View style={styles.botaoPendente}>
              <FontAwesome name="clock-o" size={13} color="#D97715" />
              <Text style={styles.textoPendente}>
                Solicitação pendente
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.botaoParticipar,
                { backgroundColor: cores.primario },
              ]}
              onPress={() => entrarComunidade(comunidade)}
              activeOpacity={0.8}
              disabled={salvando}
            >
              <FontAwesome
                name={comunidade.privada === 1 ? 'lock' : 'plus'}
                size={12}
                color="#FFFFFF"
              />
              <Text style={styles.textoParticipar}>
                {comunidade.privada === 1
                  ? 'Solicitar entrada'
                  : 'Participar'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  // ======================================
  // INTERFACE
  // ======================================

  return (
    <View style={[styles.container, { backgroundColor: cores.fundo }]}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={atualizarLista}
            tintColor={cores.primario}
            colors={[cores.primario]}
          />
        }
        contentContainerStyle={styles.conteudo}
      >
        <View style={styles.cabecalho}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.titulo, { color: cores.texto }]}>
              Comunidades
            </Text>
            <Text
              style={[
                styles.subtitulo,
                { color: cores.textoSecundario },
              ]}
            >
              Conecte-se com quem compartilha seus interesses.
            </Text>
          </View>
        </View>

        <View style={styles.banner}>
          <View style={styles.bannerTexto}>
            <Text style={styles.bannerTitulo}>
              Seu universo. Sua comunidade.
            </Text>
            <Text style={styles.bannerDescricao}>
              Compartilhe opiniões, descubra pessoas e converse sobre
              seus filmes, séries, animes e jogos favoritos.
            </Text>
            <View style={styles.bannerIndicador}>
              <FontAwesome name="users" size={12} color="#FFFFFF" />
              <Text style={styles.bannerIndicadorTexto}>
                {comunidades.length} comunidades disponíveis
              </Text>
            </View>
          </View>
          <View style={styles.bannerIcone}>
            <FontAwesome name="users" size={38} color="#FFFFFF" />
          </View>
        </View>

        <View
          style={[
            styles.buscaContainer,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
        >
          <FontAwesome
            name="search"
            size={16}
            color={cores.textoSecundario}
          />
          <TextInput
            style={[styles.inputBusca, { color: cores.texto }]}
            placeholder="Buscar comunidades..."
            placeholderTextColor={cores.textoSecundario}
            value={busca}
            onChangeText={setBusca}
            returnKeyType="search"
          />
          {busca.length > 0 && (
            <TouchableOpacity onPress={() => setBusca('')}>
              <FontAwesome
                name="times-circle"
                size={17}
                color={cores.textoSecundario}
              />
            </TouchableOpacity>
          )}
        </View>

        <View
          style={[
            styles.abasContainer,
            { backgroundColor: cores.superficie },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.aba,
              abaSelecionada === 'descobrir' && {
                backgroundColor: cores.primario,
              },
            ]}
            onPress={() => setAbaSelecionada('descobrir')}
          >
            <FontAwesome
              name="compass"
              size={13}
              color={
                abaSelecionada === 'descobrir'
                  ? '#FFFFFF'
                  : cores.textoSecundario
              }
            />
            <Text
              style={[
                styles.textoAba,
                {
                  color:
                    abaSelecionada === 'descobrir'
                      ? '#FFFFFF'
                      : cores.textoSecundario,
                },
              ]}
            >
              Descobrir
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.aba,
              abaSelecionada === 'minhas' && {
                backgroundColor: cores.primario,
              },
            ]}
            onPress={() => setAbaSelecionada('minhas')}
          >
            <FontAwesome
              name="users"
              size={13}
              color={
                abaSelecionada === 'minhas'
                  ? '#FFFFFF'
                  : cores.textoSecundario
              }
            />
            <Text
              style={[
                styles.textoAba,
                {
                  color:
                    abaSelecionada === 'minhas'
                      ? '#FFFFFF'
                      : cores.textoSecundario,
                },
              ]}
            >
              Minhas comunidades
            </Text>
            {totalMinhas > 0 && (
              <View style={styles.contadorMinhas}>
                <Text style={styles.contadorMinhasTexto}>
                  {totalMinhas}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <Text style={[styles.tituloSecao, { color: cores.texto }]}>
          Explore por categoria
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categorias}
        >
          {CATEGORIAS.map((categoria) => {
            const selecionada =
              categoriaSelecionada === categoria.valor;

            const cor =
              categoria.valor === 'todas'
                ? cores.primario
                : obterCorCategoria(categoria.valor);

            return (
              <TouchableOpacity
                key={categoria.valor}
                style={[
                  styles.categoria,
                  {
                    backgroundColor: selecionada
                      ? cor
                      : cores.superficie,
                    borderColor: selecionada ? cor : cores.borda,
                  },
                ]}
                onPress={() =>
                  setCategoriaSelecionada(categoria.valor)
                }
              >
                <FontAwesome
                  name={categoria.icone as any}
                  size={12}
                  color={selecionada ? '#FFFFFF' : cores.textoSecundario}
                />
                <Text
                  style={[
                    styles.textoCategoria,
                    {
                      color: selecionada
                        ? '#FFFFFF'
                        : cores.textoSecundario,
                    },
                  ]}
                >
                  {categoria.titulo}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.tituloLista}>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.tituloSecao,
                { color: cores.texto, marginBottom: 3 },
              ]}
            >
              {abaSelecionada === 'descobrir'
                ? 'Comunidades'
                : 'Minhas comunidades'}
            </Text>
            <Text
              style={[
                styles.quantidade,
                { color: cores.textoSecundario },
              ]}
            >
              {comunidadesFiltradas.length}{' '}
              {comunidadesFiltradas.length === 1
                ? 'resultado encontrado'
                : 'resultados encontrados'}
            </Text>
          </View>

          <TouchableOpacity
            onPress={atualizarLista}
            style={[
              styles.botaoAtualizar,
              { backgroundColor: cores.superficie },
            ]}
          >
            <FontAwesome
              name="refresh"
              size={14}
              color={cores.primario}
            />
          </TouchableOpacity>
        </View>

        {carregando ? (
          <View style={styles.estadoCarregando}>
            <ActivityIndicator size="large" color={cores.primario} />
            <Text
              style={[
                styles.estadoTexto,
                { color: cores.textoSecundario },
              ]}
            >
              Carregando comunidades...
            </Text>
          </View>
        ) : erro ? (
          <View style={styles.estadoVazio}>
            <FontAwesome
              name="exclamation-circle"
              size={42}
              color="#DC5555"
            />
            <Text style={[styles.vazioTitulo, { color: cores.texto }]}>
              Não foi possível carregar
            </Text>
            <Text
              style={[
                styles.vazioDescricao,
                { color: cores.textoSecundario },
              ]}
            >
              {erro}
            </Text>
            <TouchableOpacity
              style={[
                styles.botaoTentarNovamente,
                { backgroundColor: cores.primario },
              ]}
              onPress={() => carregarComunidades()}
            >
              <FontAwesome name="refresh" size={13} color="#FFFFFF" />
              <Text style={styles.textoTentarNovamente}>
                Tentar novamente
              </Text>
            </TouchableOpacity>
          </View>
        ) : comunidadesFiltradas.length > 0 ? (
          <View>
            {comunidadesFiltradas.map(renderizarComunidade)}
          </View>
        ) : (
          <View style={styles.estadoVazio}>
            <View
              style={[
                styles.iconeVazio,
                { backgroundColor: cores.superficie },
              ]}
            >
              <FontAwesome
                name="users"
                size={34}
                color={cores.textoSecundario}
              />
            </View>
            <Text style={[styles.vazioTitulo, { color: cores.texto }]}>
              {abaSelecionada === 'minhas'
                ? 'Você ainda não participa de comunidades'
                : 'Nenhuma comunidade encontrada'}
            </Text>
            <Text
              style={[
                styles.vazioDescricao,
                { color: cores.textoSecundario },
              ]}
            >
              {abaSelecionada === 'minhas'
                ? 'Explore as comunidades disponíveis e encontre seu próximo grupo favorito.'
                : 'Tente outra busca ou selecione uma categoria diferente.'}
            </Text>
            {abaSelecionada === 'minhas' && (
              <TouchableOpacity
                style={[
                  styles.botaoTentarNovamente,
                  { backgroundColor: cores.primario },
                ]}
                onPress={() => setAbaSelecionada('descobrir')}
              >
                <Text style={styles.textoTentarNovamente}>
                  Explorar comunidades
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.rodape}>
          <Text
            style={[
              styles.rodapeTexto,
              { color: cores.textoSecundario },
            ]}
          >
            PIXELCRITIC • Conecte-se ao seu universo
          </Text>
        </View>
      </ScrollView>

      {/* BOTÃO FIXO DE CRIAÇÃO */}

      <View
        style={[
          styles.rodapeCriarFixo,
          {
            backgroundColor: cores.fundo,
            borderTopColor: cores.borda,
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.botaoCriarFixo,
            { backgroundColor: cores.primario },
          ]}
          onPress={() => setModalCriacao(true)}
          activeOpacity={0.85}
        >
          <FontAwesome name="plus-circle" size={18} color="#FFFFFF" />
          <Text style={styles.textoBotaoCriarFixo}>
            Criar comunidade
          </Text>
        </TouchableOpacity>
      </View>


{/* ======================================
    MODAL DE CRIAÇÃO
====================================== */}

<Modal
  visible={modalCriacao}
  transparent
  animationType="fade"
  statusBarTranslucent
  onRequestClose={() => {
    if (!salvando) setModalCriacao(false);
  }}
>
  <View style={styles.modalFundo}>
    <View
      style={[
        styles.modalConteudo,
        { backgroundColor: cores.cartao },
      ]}
    >
      <View style={styles.modalCabecalho}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.modalTitulo, { color: cores.texto }]}>
            Criar comunidade
          </Text>
          <Text
            style={[
              styles.modalSubtitulo,
              { color: cores.textoSecundario },
            ]}
          >
            Crie um espaço para compartilhar seus interesses.
          </Text>
        </View>

        <TouchableOpacity
          disabled={salvando}
          onPress={() => setModalCriacao(false)}
        >
          <FontAwesome
            name="times"
            size={21}
            color={cores.textoSecundario}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.modalScroll}
        contentContainerStyle={styles.modalScrollConteudo}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets={false}
      >
        <Text style={[styles.label, { color: cores.texto }]}>
          Foto da comunidade
        </Text>

        <View style={styles.areaImagem}>
          {imagemNovaComunidade ? (
            <Image
              source={{ uri: imagemNovaComunidade.uri }}
              style={styles.previaImagem}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.imagemVazia,
                { backgroundColor: cores.superficie },
              ]}
            >
              <FontAwesome
                name="camera"
                size={28}
                color={cores.textoSecundario}
              />
              <Text
                style={[
                  styles.textoImagemVazia,
                  { color: cores.textoSecundario },
                ]}
              >
                Nenhuma foto selecionada
              </Text>
            </View>
          )}
        </View>

        <View style={styles.acoesImagem}>
          <TouchableOpacity
            style={[
              styles.botaoEscolherImagem,
              { backgroundColor: cores.primario },
            ]}
            onPress={escolherImagem}
            disabled={salvando}
          >
            <FontAwesome name="image" size={13} color="#FFFFFF" />
            <Text style={styles.textoBotaoImagem}>
              {imagemNovaComunidade ? 'Trocar foto' : 'Escolher foto'}
            </Text>
          </TouchableOpacity>

          {imagemNovaComunidade && (
            <TouchableOpacity
              style={styles.botaoRemoverImagem}
              onPress={removerImagemSelecionada}
              disabled={salvando}
            >
              <FontAwesome name="trash" size={13} color="#DC5555" />
              <Text style={styles.textoRemoverImagem}>Remover</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={[styles.label, { color: cores.texto }]}>
          Nome da comunidade *
        </Text>

        <TextInput
          style={[
            styles.inputModal,
            {
              color: cores.texto,
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
          placeholder="Ex: Fãs de ficção científica"
          placeholderTextColor={cores.textoSecundario}
          value={nomeNovaComunidade}
          onChangeText={setNomeNovaComunidade}
          maxLength={100}
        />

        <Text style={styles.contadorCaracteres}>
          {nomeNovaComunidade.length}/100
        </Text>

        <Text style={[styles.label, { color: cores.texto }]}>
          Descrição
        </Text>

        <TextInput
          style={[
            styles.inputModal,
            styles.inputDescricao,
            {
              color: cores.texto,
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
          placeholder="Conte sobre sua comunidade..."
          placeholderTextColor={cores.textoSecundario}
          value={descricaoNovaComunidade}
          onChangeText={setDescricaoNovaComunidade}
          multiline
          maxLength={500}
        />

        <Text style={styles.contadorCaracteres}>
          {descricaoNovaComunidade.length}/500
        </Text>

        <Text style={[styles.label, { color: cores.texto }]}>
          Categoria
        </Text>

        <View style={styles.categoriasModal}>
          {CATEGORIAS.filter(
            (categoria) => categoria.valor !== 'todas'
          ).map((categoria) => {
            const valor = categoria.valor as Categoria;
            const selecionada = categoriaNovaComunidade === valor;
            const cor = obterCorCategoria(valor);

            return (
              <TouchableOpacity
                key={valor}
                style={[
                  styles.categoriaModal,
                  {
                    backgroundColor: selecionada
                      ? cor
                      : cores.superficie,
                    borderColor: selecionada ? cor : cores.borda,
                  },
                ]}
                onPress={() => setCategoriaNovaComunidade(valor)}
              >
                <FontAwesome
                  name={categoria.icone as any}
                  size={12}
                  color={selecionada ? '#FFFFFF' : cores.textoSecundario}
                />
                <Text
                  style={{
                    color: selecionada
                      ? '#FFFFFF'
                      : cores.textoSecundario,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {categoria.titulo}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.label, { color: cores.texto }]}>
          Privacidade
        </Text>

        <TouchableOpacity
          style={[
            styles.privacidade,
            {
              backgroundColor: cores.superficie,
              borderColor: cores.borda,
            },
          ]}
          onPress={() =>
            setPrivacidadeNovaComunidade(!privacidadeNovaComunidade)
          }
        >
          <View
            style={[
              styles.privacidadeIcone,
              { backgroundColor: cores.primario + '20' },
            ]}
          >
            <FontAwesome
              name={privacidadeNovaComunidade ? 'lock' : 'globe'}
              size={19}
              color={cores.primario}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.privacidadeTitulo,
                { color: cores.texto },
              ]}
            >
              {privacidadeNovaComunidade
                ? 'Comunidade privada'
                : 'Comunidade pública'}
            </Text>

            <Text
              style={[
                styles.privacidadeDescricao,
                { color: cores.textoSecundario },
              ]}
            >
              {privacidadeNovaComunidade
                ? 'Os usuários precisarão solicitar entrada.'
                : 'Qualquer usuário poderá participar.'}
            </Text>
          </View>

          <FontAwesome
            name={privacidadeNovaComunidade ? 'toggle-on' : 'toggle-off'}
            size={27}
            color={cores.primario}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.botaoSalvar,
            {
              backgroundColor: cores.primario,
              opacity: salvando ? 0.7 : 1,
            },
          ]}
          onPress={criarComunidade}
          disabled={salvando}
        >
          {salvando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <FontAwesome name="plus" size={13} color="#FFFFFF" />
              <Text style={styles.textoSalvar}>
                Criar comunidade
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  </View>
</Modal>

      {/* ======================================
          MODAL DE DETALHES
      ====================================== */}

      <Modal
        visible={modalDetalhes}
        transparent
        animationType="slide"
        onRequestClose={() => setModalDetalhes(false)}
      >
        <View style={styles.modalDetalhesFundo}>
          <View
            style={[
              styles.modalDetalhesCard,
              { backgroundColor: cores.cartao },
            ]}
          >
            <View style={[styles.modalDetalhesCabecalho, { borderBottomColor: cores.borda }]}>
              <Text style={[styles.modalTitulo, { color: cores.texto }]}>
                Comunidade
              </Text>
              <TouchableOpacity onPress={() => setModalDetalhes(false)}>
                <FontAwesome
                  name="times"
                  size={21}
                  color={cores.textoSecundario}
                />
              </TouchableOpacity>
            </View>

            {comunidadeSelecionada && (
              <ScrollView
                style={styles.modalDetalhesScroll}
                contentContainerStyle={styles.modalDetalhesScrollConteudo}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {comunidadeSelecionada.imagem ? (
                  <Image
                    source={{ uri: comunidadeSelecionada.imagem }}
                    style={styles.imagemDetalhes}
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    style={[
                      styles.imagemDetalhes,
                      styles.imagemDetalhesVazia,
                      {
                        backgroundColor: obterCorCategoria(
                          comunidadeSelecionada.categoria
                        ),
                      },
                    ]}
                  >
                    <FontAwesome
                      name={obterIconeCategoria(
                        comunidadeSelecionada.categoria
                      ) as any}
                      size={45}
                      color="#FFFFFF"
                    />
                  </View>
                )}

                <Text
                  style={[
                    styles.nomeDetalhes,
                    { color: cores.texto },
                  ]}
                >
                  {comunidadeSelecionada.nome}
                </Text>

                <View style={styles.linhaDetalhes}>
                  <View
                    style={[
                      styles.tagCategoria,
                      {
                        backgroundColor:
                          obterCorCategoria(comunidadeSelecionada.categoria) +
                          '20',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.textoCategoriaCard,
                        {
                          color: obterCorCategoria(
                            comunidadeSelecionada.categoria
                          ),
                        },
                      ]}
                    >
                      {obterNomeCategoria(comunidadeSelecionada.categoria)}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.textoDetalhesSecundario,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    <FontAwesome name="users" size={11} />{' '}
                    {formatarMembros(comunidadeSelecionada.total_membros)}
                  </Text>
                </View>

                <View style={styles.linhaPrivacidadeDetalhes}>
                  <FontAwesome
                    name={
                      comunidadeSelecionada.privada === 1 ? 'lock' : 'globe'
                    }
                    size={14}
                    color={cores.primario}
                  />
                  <Text
                    style={[
                      styles.textoDetalhesSecundario,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {comunidadeSelecionada.privada === 1
                      ? 'Comunidade privada'
                      : 'Comunidade pública'}
                  </Text>
                </View>

                {comunidadeSelecionada.participando && (
                  <View
                    style={[
                      styles.confirmacaoParticipacao,
                      {
                        backgroundColor: '#22C55E15',
                        borderColor: '#22C55E45',
                      },
                    ]}
                  >
                    <View style={styles.confirmacaoParticipacaoIcone}>
                      <FontAwesome
                        name="check"
                        size={15}
                        color="#22C55E"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.confirmacaoParticipacaoTitulo}>
                        Você está participando!
                      </Text>
                      <Text
                        style={[
                          styles.confirmacaoParticipacaoDescricao,
                          { color: cores.textoSecundario },
                        ]}
                      >
                        Você já faz parte desta comunidade.
                      </Text>
                    </View>
                  </View>
                )}

                {comunidadeSelecionada.participando && (
                  <TouchableOpacity
                    style={[
                      styles.botaoSalvar,
                      {
                        backgroundColor: cores.primario,
                        marginTop: 15,
                      },
                    ]}
                    activeOpacity={0.85}
                    onPress={() => {
                      const comunidade = comunidadeSelecionada;
                      setModalDetalhes(false);

                      router.push({
                        pathname: '/comunidades/chat/[id]',
                        params: {
                          id: String(comunidade.id),
                          nome: comunidade.nome,
                        },
                      } as any);
                    }}
                  >
                    <FontAwesome
                      name="comments"
                      size={16}
                      color="#FFFFFF"
                    />
                    <Text style={styles.textoSalvar}>
                      Abrir chat da comunidade
                    </Text>
                    <FontAwesome
                      name="arrow-right"
                      size={13}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>
                )}

                <Text
                  style={[
                    styles.labelDetalhes,
                    { color: cores.texto },
                  ]}
                >
                  Sobre a comunidade
                </Text>
                <Text
                  style={[
                    styles.descricaoDetalhes,
                    { color: cores.textoSecundario },
                  ]}
                >
                  {comunidadeSelecionada.descricao ||
                    'Esta comunidade ainda não possui uma descrição.'}
                </Text>

                <View style={styles.criadorDetalhes}>
                  {comunidadeSelecionada.criador_foto ? (
                    <Image
                      source={{ uri: comunidadeSelecionada.criador_foto }}
                      style={styles.avatarCriadorDetalhes}
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatarCriadorDetalhes,
                        styles.avatarSemFoto,
                        { backgroundColor: cores.superficie },
                      ]}
                    >
                      <FontAwesome
                        name="user"
                        size={14}
                        color={cores.textoSecundario}
                      />
                    </View>
                  )}

                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.textoDetalhesSecundario,
                        { color: cores.textoSecundario },
                      ]}
                    >
                      Criada por
                    </Text>
                    <Text
                      style={[
                        styles.nomeCriadorDetalhes,
                        { color: cores.texto },
                      ]}
                    >
                      {comunidadeSelecionada.criador_nome}
                    </Text>
                  </View>
                </View>

                {comunidadeSelecionada.criador_id === usuarioId && (
                  <TouchableOpacity
                    style={[styles.botaoGerenciarMembros, { borderColor: cores.borda, backgroundColor: cores.superficie }]}
                    activeOpacity={0.85}
                    onPress={abrirGerenciamentoMembros}
                  >
                    <FontAwesome name="users" size={15} color={cores.primario} />
                    <Text style={[styles.textoGerenciarMembros, { color: cores.texto }]}>Gerenciar membros</Text>
                    <FontAwesome name="chevron-right" size={11} color={cores.textoSecundario} />
                  </TouchableOpacity>
                )}

                {comunidadeSelecionada.criador_id === usuarioId && (
                  <TouchableOpacity
                    style={[
                      styles.botaoSalvar,
                      { backgroundColor: cores.primario },
                    ]}
                    onPress={() => abrirEdicao(comunidadeSelecionada)}
                  >
                    <FontAwesome
                      name="pencil"
                      size={13}
                      color="#FFFFFF"
                    />
                    <Text style={styles.textoSalvar}>
                      Editar comunidade
                    </Text>
                  </TouchableOpacity>
                )}

                {comunidadeSelecionada.participando &&
                  comunidadeSelecionada.criador_id !== usuarioId && (
                    <TouchableOpacity
                      style={styles.botaoSairComunidade}
                      activeOpacity={0.8}
                      disabled={salvando}
                      onPress={() => setModalConfirmarSaida(true)}
                    >
                      <FontAwesome
                        name="sign-out"
                        size={15}
                        color="#DC5555"
                      />
                      <Text style={styles.textoBotaoSairComunidade}>
                        Sair da comunidade
                      </Text>
                    </TouchableOpacity>
                  )}

                {!comunidadeSelecionada.participando && (
                  <TouchableOpacity
                    style={[
                      styles.botaoSalvar,
                      {
                        backgroundColor: cores.primario,
                        marginTop: 10,
                        opacity: salvando ? 0.7 : 1,
                      },
                    ]}
                    disabled={salvando}
                    onPress={() => {
                      if (comunidadeSelecionada.privada === 1) {
                        setModalDetalhes(false);
                        abrirSolicitacao(comunidadeSelecionada);
                      } else {
                        entrarComunidade(comunidadeSelecionada);
                      }
                    }}
                  >
                    {salvando ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <FontAwesome
                          name={
                            comunidadeSelecionada.privada === 1
                              ? 'lock'
                              : 'plus'
                          }
                          size={13}
                          color="#FFFFFF"
                        />
                        <Text style={styles.textoSalvar}>
                          {comunidadeSelecionada.privada === 1
                            ? 'Solicitar entrada'
                            : 'Participar da comunidade'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ======================================
          MODAL DE GERENCIAMENTO DE MEMBROS
      ====================================== */}
      <Modal
        visible={modalGerenciarMembros}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setModalGerenciarMembros(false)}
      >
        <View style={styles.modalFundo}>
          <View
            style={[
              styles.modalMembrosCard,
              { backgroundColor: cores.cartao },
            ]}
          >
            <View style={styles.modalMembrosIndicador} />

            <View style={styles.modalMembrosCabecalho}>
              <View style={styles.modalMembrosIcone}>
                <FontAwesome name="users" size={20} color={cores.primario} />
              </View>

              <View style={styles.modalMembrosTituloArea}>
                <Text style={[styles.modalMembrosTitulo, { color: cores.texto }]}>
                  Membros
                </Text>
                <Text
                  style={[styles.modalMembrosSubtitulo, { color: cores.textoSecundario }]}
                  numberOfLines={1}
                >
                  {comunidadeSelecionada?.nome || 'Comunidade'}
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.botaoFecharModalMembros, { backgroundColor: cores.superficie }]}
                onPress={() => setModalGerenciarMembros(false)}
                activeOpacity={0.75}
                accessibilityLabel="Fechar gerenciamento de membros"
              >
                <FontAwesome name="times" size={16} color={cores.textoSecundario} />
              </TouchableOpacity>
            </View>

            <View style={[styles.resumoMembrosCard, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
              <View style={styles.resumoMembrosInfo}>
                <Text style={[styles.resumoMembrosLegenda, { color: cores.textoSecundario }]}>
                  PARTICIPANTES
                </Text>
                <Text style={[styles.resumoMembrosNumero, { color: cores.texto }]}>
                  {membros.length}
                </Text>
              </View>

              <View style={styles.resumoMembrosSeparador} />

              <View style={styles.resumoMembrosInfo}>
                <View style={styles.resumoMembrosAdminLinha}>
                  <FontAwesome name="shield" size={12} color={cores.primario} />
                  <Text style={[styles.resumoMembrosLegenda, { color: cores.textoSecundario }]}>
                    ADMINISTRADORES
                  </Text>
                </View>
                <Text style={[styles.resumoMembrosNumeroSecundario, { color: cores.texto }]}>
                  {membros.filter((membro) => membro.papel === 'administrador').length +
                    (membros.some((membro) => membro.usuario_id === comunidadeSelecionada?.criador_id) ? 1 : 0)}
                </Text>
              </View>
            </View>

            <View style={styles.listaMembrosTituloLinha}>
              <Text style={[styles.listaMembrosTitulo, { color: cores.texto }]}>
                Todos os participantes
              </Text>
              <Text style={[styles.listaMembrosContagem, { color: cores.textoSecundario }]}>
                {membros.length} {membros.length === 1 ? 'pessoa' : 'pessoas'}
              </Text>
            </View>

            {carregandoMembros ? (
              <View style={styles.estadoMembrosNovo}>
                <ActivityIndicator size="large" color={cores.primario} />
                <Text style={[styles.estadoMembrosTexto, { color: cores.textoSecundario }]}>
                  Carregando participantes...
                </Text>
              </View>
            ) : membros.length === 0 ? (
              <View style={styles.estadoMembrosNovo}>
                <View style={[styles.estadoMembrosIcone, { backgroundColor: cores.superficie }]}>
                  <FontAwesome name="users" size={27} color={cores.textoSecundario} />
                </View>
                <Text style={[styles.estadoMembrosTitulo, { color: cores.texto }]}>
                  Nenhum membro encontrado
                </Text>
                <Text style={[styles.estadoMembrosDescricao, { color: cores.textoSecundario }]}>
                  Os participantes aparecerão aqui quando entrarem na comunidade.
                </Text>
              </View>
            ) : (
              <ScrollView
                style={styles.listaMembrosScroll}
                contentContainerStyle={styles.listaMembrosConteudo}
                showsVerticalScrollIndicator={false}
              >
                {membros.map((membro) => {
                  const administrador = membro.papel === 'administrador';
                  const criador = membro.usuario_id === comunidadeSelecionada?.criador_id;
                  const corPapel = criador
                    ? '#F59E0B'
                    : administrador
                      ? cores.primario
                      : cores.textoSecundario;
                  const iconePapel = criador
                    ? 'star'
                    : administrador
                      ? 'shield'
                      : 'user';
                  const nomePapel = criador
                    ? 'Criador'
                    : administrador
                      ? 'Administrador'
                      : 'Membro';

                  return (
                    <View
                      key={membro.usuario_id}
                      style={[
                        styles.itemMembroNovo,
                        { backgroundColor: cores.superficie, borderColor: cores.borda },
                      ]}
                    >
                      <View style={styles.avatarMembroArea}>
                        {membro.foto ? (
                          <Image
                            source={{ uri: membro.foto }}
                            style={styles.avatarMembroNovo}
                          />
                        ) : (
                          <View
                            style={[
                              styles.avatarMembroNovo,
                              styles.avatarMembroVazioNovo,
                              { backgroundColor: cores.cartao },
                            ]}
                          >
                            <FontAwesome name="user" size={19} color={cores.textoSecundario} />
                          </View>
                        )}
                        <View style={[styles.avatarMembroPonto, { backgroundColor: corPapel, borderColor: cores.superficie }]} />
                      </View>

                      <View style={styles.dadosMembroNovo}>
                        <Text
                          style={[styles.nomeMembroNovo, { color: cores.texto }]}
                          numberOfLines={1}
                        >
                          {membro.nome}
                        </Text>
                        <View style={[styles.seloPapelNovo, { backgroundColor: `${corPapel}18` }]}>
                          <FontAwesome name={iconePapel as any} size={9} color={corPapel} />
                          <Text style={[styles.textoPapelNovo, { color: corPapel }]}>
                            {nomePapel}
                          </Text>
                        </View>
                      </View>

                      {!administrador && !criador && (
                        <TouchableOpacity
                          style={[
                            styles.botaoExpulsarNovo,
                            { backgroundColor: '#DC555512', borderColor: '#DC555540' },
                          ]}
                          disabled={expulsandoUsuarioId !== null}
                          onPress={() => confirmarExpulsao(membro)}
                          activeOpacity={0.75}
                        >
                          {expulsandoUsuarioId === membro.usuario_id ? (
                            <ActivityIndicator size="small" color="#DC5555" />
                          ) : (
                            <>
                              <FontAwesome name="user-times" size={12} color="#DC5555" />
                              <Text style={styles.textoExpulsarNovo}>Remover</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })}
              </ScrollView>
            )}

            <View style={[styles.rodapeMembros, { borderTopColor: cores.borda }]}>
              <Text style={[styles.rodapeMembrosTexto, { color: cores.textoSecundario }]}>
                <FontAwesome name="info-circle" size={11} /> Somente membros comuns podem ser removidos.
              </Text>
              <TouchableOpacity
                style={[styles.botaoConcluirMembros, { backgroundColor: cores.primario }]}
                onPress={() => setModalGerenciarMembros(false)}
                activeOpacity={0.85}
              >
                <Text style={styles.textoConcluirMembros}>Concluir</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ======================================
          MODAL DE EDIÇÃO - ESTABILIZADO
      ====================================== */}

      <Modal
        visible={modalEdicao}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={fecharEdicao}
      >
        <View style={styles.modalEdicaoFundo}>
          <View
            style={[
              styles.modalEdicaoCard,
              { backgroundColor: cores.cartao },
            ]}
          >
            {/* CABEÇALHO FIXO */}

            <View
              style={[
                styles.modalEdicaoCabecalho,
                { borderBottomColor: cores.borda },
              ]}
            >
              <View style={styles.modalEdicaoIndicador} />

              <View style={styles.modalEdicaoTituloLinha}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.modalTitulo,
                      { color: cores.texto },
                    ]}
                  >
                    Editar comunidade
                  </Text>

                  <Text
                    style={[
                      styles.modalSubtitulo,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    Personalize as informações do seu grupo.
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.modalEdicaoFechar,
                    { backgroundColor: cores.superficie },
                  ]}
                  onPress={fecharEdicao}
                  disabled={salvando}
                  activeOpacity={0.7}
                >
                  <FontAwesome
                    name="times"
                    size={17}
                    color={cores.textoSecundario}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* CONTEÚDO ROLÁVEL */}

            <ScrollView
              style={styles.modalEdicaoScroll}
              contentContainerStyle={styles.modalEdicaoScrollConteudo}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="none"
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
              automaticallyAdjustKeyboardInsets={false}
            >
              {/* FOTO */}

              <View style={styles.secaoFotoEdicao}>
                <Text
                  style={[
                    styles.label,
                    styles.labelPrimeiraEdicao,
                    { color: cores.texto },
                  ]}
                >
                  Foto da comunidade
                </Text>

                <View style={styles.areaImagem}>
                  {imagemEdicao ? (
                    <Image
                      source={{ uri: imagemEdicao.uri }}
                      style={styles.previaImagem}
                      resizeMode="cover"
                    />
                  ) : comunidadeSelecionada?.imagem ? (
                    <Image
                      source={{ uri: comunidadeSelecionada.imagem }}
                      style={styles.previaImagem}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.imagemVazia,
                        { backgroundColor: cores.superficie },
                      ]}
                    >
                      <FontAwesome
                        name="camera"
                        size={28}
                        color={cores.textoSecundario}
                      />
                      <Text
                        style={[
                          styles.textoImagemVazia,
                          { color: cores.textoSecundario },
                        ]}
                      >
                        Nenhuma foto cadastrada
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.acoesImagem}>
                  <TouchableOpacity
                    style={[
                      styles.botaoEscolherImagem,
                      { backgroundColor: cores.primario },
                    ]}
                    onPress={escolherImagemEdicao}
                    disabled={salvando}
                    activeOpacity={0.8}
                  >
                    <FontAwesome
                      name="image"
                      size={13}
                      color="#FFFFFF"
                    />
                    <Text style={styles.textoBotaoImagem}>
                      {imagemEdicao ? 'Trocar foto' : 'Escolher nova foto'}
                    </Text>
                  </TouchableOpacity>

                  {imagemEdicao && (
                    <TouchableOpacity
                      style={styles.botaoRemoverImagem}
                      onPress={removerImagemEdicao}
                      disabled={salvando}
                    >
                      <FontAwesome
                        name="undo"
                        size={13}
                        color="#DC5555"
                      />
                      <Text style={styles.textoRemoverImagem}>
                        Desfazer seleção
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={styles.divisorEdicao} />

              {/* NOME */}

              <Text style={[styles.label, { color: cores.texto }]}>
                Nome da comunidade
              </Text>

              <TextInput
                style={[
                  styles.inputModal,
                  {
                    color: cores.texto,
                    backgroundColor: cores.superficie,
                    borderColor: cores.borda,
                  },
                ]}
                value={nomeEdicao}
                onChangeText={setNomeEdicao}
                maxLength={100}
                placeholder="Nome da comunidade"
                placeholderTextColor={cores.textoSecundario}
                editable={!salvando}
              />

              <Text style={styles.contadorCaracteres}>
                {nomeEdicao.length}/100
              </Text>

              {/* DESCRIÇÃO */}

              <Text style={[styles.label, { color: cores.texto }]}>
                Descrição
              </Text>

              <TextInput
                style={[
                  styles.inputModal,
                  styles.inputDescricao,
                  {
                    color: cores.texto,
                    backgroundColor: cores.superficie,
                    borderColor: cores.borda,
                  },
                ]}
                value={descricaoEdicao}
                onChangeText={setDescricaoEdicao}
                multiline
                maxLength={500}
                placeholder="Descrição da comunidade"
                placeholderTextColor={cores.textoSecundario}
                editable={!salvando}
              />

              <Text style={styles.contadorCaracteres}>
                {descricaoEdicao.length}/500
              </Text>

              {/* CATEGORIA */}

              <Text style={[styles.label, { color: cores.texto }]}>
                Categoria
              </Text>

              <View style={styles.categoriasModal}>
                {CATEGORIAS.filter(
                  (categoria) => categoria.valor !== 'todas'
                ).map((categoria) => {
                  const valor = categoria.valor as Categoria;
                  const selecionada = categoriaEdicao === valor;
                  const cor = obterCorCategoria(valor);

                  return (
                    <TouchableOpacity
                      key={valor}
                      style={[
                        styles.categoriaModal,
                        {
                          backgroundColor: selecionada
                            ? cor
                            : cores.superficie,
                          borderColor: selecionada ? cor : cores.borda,
                        },
                      ]}
                      onPress={() => setCategoriaEdicao(valor)}
                      disabled={salvando}
                    >
                      <FontAwesome
                        name={categoria.icone as any}
                        size={12}
                        color={selecionada ? '#FFFFFF' : cores.textoSecundario}
                      />
                      <Text
                        style={{
                          color: selecionada
                            ? '#FFFFFF'
                            : cores.textoSecundario,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        {categoria.titulo}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* PRIVACIDADE */}

              <Text style={[styles.label, { color: cores.texto }]}>
                Privacidade
              </Text>

              <TouchableOpacity
                style={[
                  styles.privacidade,
                  {
                    backgroundColor: cores.superficie,
                    borderColor: cores.borda,
                  },
                ]}
                onPress={() => setPrivacidadeEdicao(!privacidadeEdicao)}
                disabled={salvando}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.privacidadeIcone,
                    { backgroundColor: cores.primario + '20' },
                  ]}
                >
                  <FontAwesome
                    name={privacidadeEdicao ? 'lock' : 'globe'}
                    size={19}
                    color={cores.primario}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.privacidadeTitulo,
                      { color: cores.texto },
                    ]}
                  >
                    {privacidadeEdicao
                      ? 'Comunidade privada'
                      : 'Comunidade pública'}
                  </Text>

                  <Text
                    style={[
                      styles.privacidadeDescricao,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    {privacidadeEdicao
                      ? 'Os usuários precisarão solicitar entrada.'
                      : 'Qualquer usuário poderá participar.'}
                  </Text>
                </View>

                <FontAwesome
                  name={privacidadeEdicao ? 'toggle-on' : 'toggle-off'}
                  size={27}
                  color={cores.primario}
                />
              </TouchableOpacity>

              <View style={styles.divisorEdicao} />

              {/* ZONA DE EXCLUSÃO */}

              <View style={styles.areaExclusao}>
                <View style={styles.cabecalhoExclusao}>
                  <FontAwesome
                    name="exclamation-triangle"
                    size={16}
                    color="#DC5555"
                  />
                  <Text style={styles.tituloExclusao}>
                    Zona de perigo
                  </Text>
                </View>

                <Text
                  style={[
                    styles.descricaoExclusao,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Excluir esta comunidade é permanente. As publicações,
                  mensagens e participações relacionadas também serão
                  removidas.
                </Text>

                <TouchableOpacity
                  style={[
                    styles.botaoExcluirComunidade,
                    { opacity: salvando ? 0.6 : 1 },
                  ]}
                  onPress={confirmarExclusaoComunidade}
                  disabled={salvando}
                  activeOpacity={0.8}
                >
                  <FontAwesome
                    name="trash"
                    size={14}
                    color="#FFFFFF"
                  />
                  <Text style={styles.textoBotaoExcluir}>
                    Excluir comunidade
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ height: 15 }} />
            </ScrollView>

            {/* RODAPÉ FIXO */}

            <View
              style={[
                styles.modalEdicaoRodape,
                { borderTopColor: cores.borda },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.botaoSalvarEdicaoFixo,
                  {
                    backgroundColor: cores.primario,
                    opacity: salvando ? 0.7 : 1,
                  },
                ]}
                onPress={salvarEdicao}
                disabled={salvando}
                activeOpacity={0.85}
              >
                {salvando ? (
                  <>
                    <ActivityIndicator color="#FFFFFF" />
                    <Text style={styles.textoSalvar}>
                      Salvando alterações...
                    </Text>
                  </>
                ) : (
                  <>
                    <FontAwesome
                      name="save"
                      size={15}
                      color="#FFFFFF"
                    />
                    <Text style={styles.textoSalvar}>
                      Salvar alterações
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ======================================
          MODAL DE CONFIRMAÇÃO DE SAÍDA
      ====================================== */}

      <Modal
        visible={modalConfirmarSaida}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!salvando) setModalConfirmarSaida(false);
        }}
      >
        <View style={styles.feedbackFundo}>
          <View
            style={[
              styles.confirmacaoSaidaConteudo,
              { backgroundColor: cores.cartao },
            ]}
          >
            <View style={styles.confirmacaoSaidaIcone}>
              <FontAwesome name="sign-out" size={30} color="#DC5555" />
            </View>

            <Text
              style={[
                styles.confirmacaoSaidaTitulo,
                { color: cores.texto },
              ]}
            >
              Sair da comunidade?
            </Text>

            <Text
              style={[
                styles.confirmacaoSaidaMensagem,
                { color: cores.textoSecundario },
              ]}
            >
              Tem certeza de que deseja sair de{' '}
              <Text style={{ color: cores.texto, fontWeight: '700' }}>
                {comunidadeSelecionada?.nome}
              </Text>
              ? Você deixará de fazer parte deste grupo.
            </Text>

            <TouchableOpacity
              style={[
                styles.botaoConfirmarSaida,
                { opacity: salvando ? 0.7 : 1 },
              ]}
              onPress={sairComunidade}
              disabled={salvando}
              activeOpacity={0.85}
            >
              {salvando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <FontAwesome
                    name="sign-out"
                    size={15}
                    color="#FFFFFF"
                  />
                  <Text style={styles.textoConfirmarSaida}>
                    Sim, sair da comunidade
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botaoCancelarSaida}
              onPress={() => setModalConfirmarSaida(false)}
              disabled={salvando}
            >
              <Text
                style={[
                  styles.textoCancelarSaida,
                  { color: cores.textoSecundario },
                ]}
              >
                Cancelar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ======================================
          MODAL DE SOLICITAÇÃO
      ====================================== */}

      <Modal
        visible={modalSolicitacao}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!salvando) setModalSolicitacao(false);
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalFundo}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              styles.modalConteudo,
              { backgroundColor: cores.cartao },
            ]}
          >
            <View style={styles.modalCabecalho}>
              <View style={styles.solicitacaoTituloLinha}>
                <View
                  style={[
                    styles.privacidadeIcone,
                    { backgroundColor: cores.primario + '20' },
                  ]}
                >
                  <FontAwesome
                    name="lock"
                    size={19}
                    color={cores.primario}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.modalTitulo,
                      { color: cores.texto },
                    ]}
                  >
                    Solicitar entrada
                  </Text>
                  <Text
                    style={[
                      styles.modalSubtitulo,
                      { color: cores.textoSecundario },
                    ]}
                  >
                    Comunidade privada
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                disabled={salvando}
                onPress={() => setModalSolicitacao(false)}
              >
                <FontAwesome
                  name="times"
                  size={20}
                  color={cores.textoSecundario}
                />
              </TouchableOpacity>
            </View>

            <Text
              style={[
                styles.nomeSolicitacao,
                { color: cores.texto },
              ]}
            >
              {comunidadeSelecionada?.nome}
            </Text>

            <Text
              style={[
                styles.textoExplicativo,
                { color: cores.textoSecundario },
              ]}
            >
              Sua solicitação será enviada aos administradores. Se desejar,
              escreva uma mensagem de apresentação.
            </Text>

            <TextInput
              style={[
                styles.inputModal,
                styles.inputDescricao,
                {
                  color: cores.texto,
                  backgroundColor: cores.superficie,
                  borderColor: cores.borda,
                },
              ]}
              placeholder="Escreva uma mensagem (opcional)..."
              placeholderTextColor={cores.textoSecundario}
              value={mensagemSolicitacao}
              onChangeText={setMensagemSolicitacao}
              multiline
              maxLength={300}
            />

            <Text style={styles.contadorCaracteres}>
              {mensagemSolicitacao.length}/300
            </Text>

            <TouchableOpacity
              style={[
                styles.botaoSalvar,
                {
                  backgroundColor: cores.primario,
                  opacity: salvando ? 0.7 : 1,
                },
              ]}
              onPress={enviarSolicitacao}
              disabled={salvando}
            >
              {salvando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <FontAwesome
                    name="paper-plane"
                    size={13}
                    color="#FFFFFF"
                  />
                  <Text style={styles.textoSalvar}>
                    Enviar solicitação
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ======================================
          MODAL DE FEEDBACK
      ====================================== */}

      <Modal
        visible={modalFeedback !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setModalFeedback(null)}
      >
        <View style={styles.feedbackFundo}>
          <View
            style={[
              styles.feedbackConteudo,
              { backgroundColor: cores.cartao },
            ]}
          >
            <View
              style={[
                styles.feedbackIcone,
                {
                  backgroundColor:
                    modalFeedback?.tipo === 'sucesso'
                      ? '#22C55E18'
                      : '#DC555518',
                },
              ]}
            >
              <FontAwesome
                name={
                  modalFeedback?.tipo === 'sucesso'
                    ? 'check'
                    : 'exclamation'
                }
                size={30}
                color={
                  modalFeedback?.tipo === 'sucesso'
                    ? '#22C55E'
                    : '#DC5555'
                }
              />
            </View>

            <Text
              style={[
                styles.feedbackTitulo,
                { color: cores.texto },
              ]}
            >
              {modalFeedback?.titulo}
            </Text>

            <Text
              style={[
                styles.feedbackMensagem,
                { color: cores.textoSecundario },
              ]}
            >
              {modalFeedback?.mensagem}
            </Text>

            {modalFeedback?.tipo === 'sucesso' && (
              <View style={styles.feedbackSelo}>
                <FontAwesome
                  name="users"
                  size={13}
                  color="#22C55E"
                />
                <Text style={styles.feedbackSeloTexto}>
                  {modalFeedback?.titulo === 'Você saiu da comunidade'
                    ? 'Saída concluída'
                    : 'Operação concluída'}
                </Text>
              </View>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.feedbackBotao,
                {
                  backgroundColor:
                    modalFeedback?.tipo === 'sucesso'
                      ? cores.primario
                      : '#DC5555',
                },
              ]}
              onPress={() => setModalFeedback(null)}
            >
              <Text style={styles.feedbackBotaoTexto}>
                {modalFeedback?.tipo === 'sucesso'
                  ? 'Continuar'
                  : 'Entendi'}
              </Text>
              <FontAwesome
                name="arrow-right"
                size={13}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL PADRONIZADO DE CONFIRMAÇÃO */}
      <Modal
        visible={modalConfirmacao !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setModalConfirmacao(null)}
      >
        <View style={styles.feedbackFundo}>
          <View style={[styles.confirmacaoAcaoCard, { backgroundColor: cores.cartao }]}>
            <View
              style={[
                styles.confirmacaoAcaoIcone,
                {
                  backgroundColor:
                    modalConfirmacao?.tipo === 'perigo' ? '#DC555518' : cores.primario + '20',
                },
              ]}
            >
              <FontAwesome
                name={modalConfirmacao?.tipo === 'perigo' ? 'exclamation-triangle' : 'question'}
                size={28}
                color={modalConfirmacao?.tipo === 'perigo' ? '#DC5555' : cores.primario}
              />
            </View>

            <Text style={[styles.confirmacaoAcaoTitulo, { color: cores.texto }]}>
              {modalConfirmacao?.titulo}
            </Text>
            <Text style={[styles.confirmacaoAcaoMensagem, { color: cores.textoSecundario }]}>
              {modalConfirmacao?.mensagem}
            </Text>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.confirmacaoAcaoBotao,
                {
                  backgroundColor: modalConfirmacao?.tipo === 'perigo' ? '#DC5555' : cores.primario,
                },
              ]}
              onPress={() => modalConfirmacao?.acao()}
              disabled={salvando}
            >
              <Text style={styles.confirmacaoAcaoBotaoTexto}>
                {modalConfirmacao?.textoConfirmar || 'Confirmar'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmacaoAcaoCancelar}
              onPress={() => setModalConfirmacao(null)}
              disabled={salvando}
            >
              <Text style={[styles.confirmacaoAcaoCancelarTexto, { color: cores.textoSecundario }]}>
                Cancelar
              </Text>
            </TouchableOpacity>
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
  container: { flex: 1 },
  conteudo: { padding: 18, paddingBottom: 25 },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  titulo: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitulo: { fontSize: 12, marginTop: 5, lineHeight: 18 },
  banner: {
    backgroundColor: '#7046A8',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    overflow: 'hidden',
  },
  bannerTexto: { flex: 1, paddingRight: 8 },
  bannerTitulo: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  bannerDescricao: {
    color: '#F0EAF8',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 8,
  },
  bannerIndicador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 13,
  },
  bannerIndicadorTexto: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  bannerIcone: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: '#FFFFFF22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buscaContainer: {
    height: 49,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 17,
  },
  inputBusca: { flex: 1, fontSize: 13, paddingVertical: 0 },
  abasContainer: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    marginBottom: 22,
  },
  aba: {
    flex: 1,
    minHeight: 42,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 6,
  },
  textoAba: { fontSize: 11, fontWeight: '700' },
  contadorMinhas: {
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: '#FFFFFF30',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  contadorMinhasTexto: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  tituloSecao: { fontSize: 15, fontWeight: '800', marginBottom: 12 },
  categorias: { flexDirection: 'row', gap: 8, paddingBottom: 18 },
  categoria: {
    height: 36,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  textoCategoria: { fontSize: 11, fontWeight: '700' },
  tituloLista: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  quantidade: { fontSize: 11 },
  botaoAtualizar: {
    width: 39,
    height: 39,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },

  // ======================================
  // CARDS DAS COMUNIDADES
  // ======================================

  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 11,
    marginBottom: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 116,
  },
  cardImagemContainer: {
    width: 82,
    height: 94,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  cardImagem: {
    width: '100%',
    height: '100%',
  },
  iconePrivado: {
    position: 'absolute',
    right: 5,
    top: 5,
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: '#00000099',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardConteudo: {
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
  },
  cardTituloLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nomeComunidade: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
  },
  descricaoComunidade: {
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  criadorLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 7,
  },
  avatarCriador: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  avatarSemFoto: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  nomeCriador: {
    fontSize: 9,
    flex: 1,
  },
  informacoes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 6,
    flexWrap: 'wrap',
  },
  tagCategoria: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  textoCategoriaCard: {
    fontSize: 9,
    fontWeight: '800',
  },
  membros: {
    fontSize: 9,
  },
  botaoParticipar: {
    minHeight: 33,
    borderRadius: 9,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  textoParticipar: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  botaoParticipando: {
    minHeight: 33,
    borderWidth: 1,
    borderRadius: 9,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  textoParticipando: {
    fontSize: 10,
    fontWeight: '800',
  },
  botaoPendente: {
    minHeight: 33,
    borderWidth: 1,
    borderColor: '#D97715',
    backgroundColor: '#D9771518',
    borderRadius: 9,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  textoPendente: {
    color: '#D97715',
    fontSize: 10,
    fontWeight: '700',
  },

  estadoCarregando: {
    alignItems: 'center',
    paddingVertical: 45,
    gap: 12,
  },
  estadoTexto: { fontSize: 12 },
  estadoVazio: {
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 35,
  },
  iconeVazio: {
    width: 75,
    height: 75,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  vazioTitulo: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  vazioDescricao: {
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
  },
  botaoTentarNovamente: {
    minHeight: 42,
    borderRadius: 11,
    paddingHorizontal: 17,
    marginTop: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textoTentarNovamente: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  rodape: { alignItems: 'center', paddingVertical: 22 },
  rodapeTexto: { fontSize: 9, letterSpacing: 1, fontWeight: '700' },
  rodapeCriarFixo: {
    paddingHorizontal: 18,
    paddingTop: 11,
    paddingBottom: Platform.OS === 'ios' ? 12 : 14,
    borderTopWidth: 1,
  },
  botaoCriarFixo: {
    height: 53,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    elevation: 5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  textoBotaoCriarFixo: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  // ======================================
  // MODAL DE CRIAÇÃO
  // ======================================

  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollConteudo: {
    padding: 20,
    paddingBottom: 25,
  },
  modalConteudo: {
    width: '100%',
    maxWidth: 500,
    height: '92%',
    borderRadius: 22,
    overflow: 'hidden',
    alignSelf: 'center',
    padding: 0,
  },
  modalCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 12,
  },
  modalTitulo: { fontSize: 19, fontWeight: '800' },
  modalSubtitulo: { fontSize: 11, lineHeight: 17, marginTop: 4 },
  label: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 15,
    marginBottom: 8,
  },
  inputModal: {
    minHeight: 47,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    fontSize: 12,
  },
  inputDescricao: {
    minHeight: 95,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  contadorCaracteres: {
    color: '#8D879A',
    fontSize: 9,
    textAlign: 'right',
    marginTop: 5,
  },
  categoriasModal: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoriaModal: {
    minHeight: 36,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  privacidade: {
    minHeight: 70,
    borderWidth: 1,
    borderRadius: 13,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  privacidadeIcone: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacidadeTitulo: { fontSize: 12, fontWeight: '800' },
  privacidadeDescricao: { fontSize: 10, lineHeight: 15, marginTop: 3 },
  botaoSalvar: {
    minHeight: 49,
    borderRadius: 12,
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  textoSalvar: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },

  // IMAGENS

  areaImagem: { alignItems: 'center', marginTop: 4 },
  previaImagem: { width: 125, height: 125, borderRadius: 18 },
  imagemVazia: {
    width: 125,
    height: 125,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textoImagemVazia: { fontSize: 9 },
  acoesImagem: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  botaoEscolherImagem: {
    minHeight: 37,
    borderRadius: 9,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  textoBotaoImagem: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  botaoRemoverImagem: {
    minHeight: 37,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  textoRemoverImagem: {
    color: '#DC5555',
    fontSize: 10,
    fontWeight: '700',
  },

  // ======================================
  // EDIÇÃO
  // ======================================

  secaoFotoEdicao: {
    alignItems: 'center',
    paddingBottom: 5,
  },
  labelPrimeiraEdicao: {
    marginTop: 2,
  },
  divisorEdicao: {
    height: 1,
    backgroundColor: '#8D879A35',
    marginTop: 20,
    marginBottom: 5,
  },
  areaExclusao: {
    marginTop: 22,
    padding: 15,
    borderWidth: 1,
    borderColor: '#DC555555',
    borderRadius: 14,
    backgroundColor: '#DC555508',
  },
  cabecalhoExclusao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tituloExclusao: {
    color: '#DC5555',
    fontSize: 12,
    fontWeight: '900',
  },
  descricaoExclusao: {
    fontSize: 10,
    lineHeight: 17,
    marginTop: 8,
  },
  botaoExcluirComunidade: {
    minHeight: 43,
    borderRadius: 10,
    backgroundColor: '#DC5555',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 13,
  },
  textoBotaoExcluir: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },

  // ======================================
  // MODAL DE EDIÇÃO COM RODAPÉ FIXO
  // ======================================

  modalEdicaoFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  modalEdicaoCard: {
    width: '100%',
    maxWidth: 500,
    height: '88%',
    borderRadius: 22,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  modalEdicaoCabecalho: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 17,
    borderBottomWidth: 1,
    flexShrink: 0,
  },
  modalEdicaoIndicador: {
    width: 38,
    height: 4,
    borderRadius: 5,
    backgroundColor: '#8D879A70',
    alignSelf: 'center',
    marginBottom: 17,
  },
  modalEdicaoTituloLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalEdicaoFechar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalEdicaoScroll: {
    flex: 1,
  },
  modalEdicaoScrollConteudo: {
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 30,
  },
  modalEdicaoRodape: {
    paddingHorizontal: 20,
    paddingTop: 13,
    paddingBottom: Platform.OS === 'ios' ? 20 : 15,
    borderTopWidth: 1,
    flexShrink: 0,
  },
  botaoSalvarEdicaoFixo: {
    width: '100%',
    minHeight: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
  },

  // ======================================
  // DETALHES DA COMUNIDADE
  // ======================================

  modalDetalhesFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.76)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingTop: 35,
    paddingBottom: Platform.OS === 'ios' ? 12 : 8,
  },
  modalDetalhesCard: {
    width: '100%',
    maxWidth: 520,
    height: '91%',
    borderRadius: 25,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  modalDetalhesCabecalho: {
    minHeight: 58,
    paddingHorizontal: 19,
    paddingVertical: 13,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalDetalhesScroll: {
    flex: 1,
  },
  modalDetalhesScrollConteudo: {
    paddingHorizontal: 19,
    paddingTop: 17,
    paddingBottom: 25,
  },
  imagemDetalhes: {
    width: '100%',
    height: 168,
    borderRadius: 17,
    marginBottom: 17,
  },
  imagemDetalhesVazia: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  nomeDetalhes: {
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginTop: 1,
  },
  linhaDetalhes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 11,
  },
  textoDetalhesSecundario: { fontSize: 10 },
  linhaPrivacidadeDetalhes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  labelDetalhes: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 22,
    marginBottom: 7,
  },
  descricaoDetalhes: { fontSize: 11, lineHeight: 18 },
  criadorDetalhes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 15,
    marginTop: 10,
  },
  avatarCriadorDetalhes: { width: 43, height: 43, borderRadius: 22 },
  nomeCriadorDetalhes: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 3,
  },
  solicitacaoTituloLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  nomeSolicitacao: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 10,
  },
  textoExplicativo: {
    fontSize: 11,
    lineHeight: 18,
    marginTop: 8,
    marginBottom: 8,
  },

  // ======================================
  // PARTICIPAÇÃO
  // ======================================

  confirmacaoParticipacao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderWidth: 1,
    borderRadius: 13,
    padding: 12,
    marginTop: 17,
  },
  confirmacaoParticipacaoIcone: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#22C55E20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmacaoParticipacaoTitulo: {
    color: '#22C55E',
    fontSize: 11,
    fontWeight: '800',
  },
  confirmacaoParticipacaoDescricao: { fontSize: 10, marginTop: 3 },

  // ======================================
  // FEEDBACK
  // ======================================

  feedbackFundo: {
    flex: 1,
    backgroundColor: '#000000A8',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  feedbackConteudo: {
    width: '100%',
    maxWidth: 370,
    borderRadius: 23,
    padding: 25,
    alignItems: 'center',
  },
  feedbackIcone: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  feedbackTitulo: {
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
  },
  feedbackMensagem: {
    fontSize: 11,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 10,
  },
  feedbackSelo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#22C55E15',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 17,
  },
  feedbackSeloTexto: {
    color: '#22C55E',
    fontSize: 10,
    fontWeight: '800',
  },
  feedbackBotao: {
    width: '100%',
    height: 47,
    borderRadius: 12,
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  feedbackBotaoTexto: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  confirmacaoAcaoCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 27,
    alignItems: 'center',
  },
  confirmacaoAcaoIcone: {
    width: 72,
    height: 72,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  confirmacaoAcaoTitulo: {
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
  },
  confirmacaoAcaoMensagem: {
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 10,
  },
  confirmacaoAcaoBotao: {
    width: '100%',
    minHeight: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    paddingHorizontal: 12,
  },
  confirmacaoAcaoBotaoTexto: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  confirmacaoAcaoCancelar: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    marginTop: 3,
  },
  confirmacaoAcaoCancelarTexto: {
    fontSize: 12,
    fontWeight: '700',
  },

  // ======================================
  // SAIR DA COMUNIDADE
  // ======================================

  botaoSairComunidade: {
    minHeight: 47,
    borderWidth: 1,
    borderColor: '#DC5555',
    backgroundColor: '#DC555510',
    borderRadius: 12,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  textoBotaoSairComunidade: {
    color: '#DC5555',
    fontSize: 12,
    fontWeight: '800',
  },
  confirmacaoSaidaConteudo: {
    width: '100%',
    maxWidth: 370,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
  },
  confirmacaoSaidaIcone: {
    width: 76,
    height: 76,
    borderRadius: 26,
    backgroundColor: '#DC555518',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  confirmacaoSaidaTitulo: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  confirmacaoSaidaMensagem: {
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 12,
  },
  botaoConfirmarSaida: {
    width: '100%',
    height: 49,
    borderRadius: 13,
    backgroundColor: '#DC5555',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 24,
  },
  textoConfirmarSaida: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  botaoCancelarSaida: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginTop: 5,
  },
  textoCancelarSaida: { fontSize: 12, fontWeight: '700' },

  // GERENCIAMENTO DE MEMBROS
  botaoGerenciarMembros: {
    minHeight: 47,
    borderWidth: 1,
    borderRadius: 12,
    marginTop: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textoGerenciarMembros: { flex: 1, fontSize: 12, fontWeight: '800' },
  modalMembrosCard: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '88%',
    minHeight: '68%',
    borderRadius: 25,
    paddingHorizontal: 19,
    paddingTop: 11,
    paddingBottom: 15,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  modalMembrosIndicador: {
    width: 38,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#8B8498',
    opacity: 0.45,
    alignSelf: 'center',
    marginBottom: 19,
  },
  modalMembrosCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 19,
  },
  modalMembrosIcone: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: '#7C3AED18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalMembrosTituloArea: { flex: 1 },
  modalMembrosTitulo: { fontSize: 20, fontWeight: '900', letterSpacing: -0.4 },
  modalMembrosSubtitulo: { fontSize: 11, fontWeight: '500', marginTop: 4 },
  botaoFecharModalMembros: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumoMembrosCard: {
    minHeight: 78,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  resumoMembrosInfo: { flex: 1, justifyContent: 'center' },
  resumoMembrosLegenda: { fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  resumoMembrosNumero: { fontSize: 23, fontWeight: '900', marginTop: 3 },
  resumoMembrosNumeroSecundario: { fontSize: 19, fontWeight: '900', marginTop: 5 },
  resumoMembrosSeparador: {
    width: 1,
    height: 38,
    backgroundColor: '#8B849833',
    marginHorizontal: 16,
  },
  resumoMembrosAdminLinha: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  listaMembrosTituloLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 11,
  },
  listaMembrosTitulo: { fontSize: 13, fontWeight: '800' },
  listaMembrosContagem: { fontSize: 10, fontWeight: '600' },
  listaMembrosScroll: { flex: 1, minHeight: 100 },
  listaMembrosConteudo: { paddingBottom: 12, gap: 9 },
  estadoMembrosNovo: {
    flex: 1,
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  estadoMembrosTexto: { fontSize: 12, fontWeight: '600', marginTop: 12 },
  estadoMembrosIcone: {
    width: 65,
    height: 65,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  estadoMembrosTitulo: { fontSize: 14, fontWeight: '800', textAlign: 'center' },
  estadoMembrosDescricao: { fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 7 },
  itemMembroNovo: {
    minHeight: 76,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatarMembroArea: { position: 'relative' },
  avatarMembroNovo: { width: 46, height: 46, borderRadius: 16 },
  avatarMembroVazioNovo: { alignItems: 'center', justifyContent: 'center' },
  avatarMembroPonto: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: 6,
    right: -2,
    bottom: -2,
    borderWidth: 2,
  },
  dadosMembroNovo: { flex: 1, minWidth: 0 },
  nomeMembroNovo: { fontSize: 12, fontWeight: '800' },
  seloPapelNovo: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 6,
  },
  textoPapelNovo: { fontSize: 9, fontWeight: '800' },
  botaoExpulsarNovo: {
    minHeight: 34,
    paddingHorizontal: 9,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  textoExpulsarNovo: { color: '#DC5555', fontSize: 9, fontWeight: '800' },
  rodapeMembros: {
    borderTopWidth: 1,
    paddingTop: 13,
    marginTop: 9,
    gap: 12,
  },
  rodapeMembrosTexto: { fontSize: 10, lineHeight: 15, textAlign: 'center' },
  botaoConcluirMembros: {
    minHeight: 45,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoConcluirMembros: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});
