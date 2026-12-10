
import React, { useEffect, useMemo, useState } from 'react';

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StatusBar,
  SafeAreaView,
} from 'react-native';

import { useLocalSearchParams, router } from 'expo-router';

import { FontAwesome } from '@expo/vector-icons';

import { useTema } from '../../src/contexts/temaContext';

import { filmesSeriesService } from '../../src/services/api/filmesSeriesService';

import {
  Pessoa,
  TrabalhoPessoa,
} from '../../src/types/pessoa';

// ==========================================
// TELA DE PERFIL DO ATOR
// ==========================================

export default function PerfilAtor() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const { cores, tema } = useTema();

  // ==========================================
  // ESTADOS
  // ==========================================

  const [pessoa, setPessoa] = useState<Pessoa | null>(null);

  const [filmografia, setFilmografia] = useState<TrabalhoPessoa[]>([]);

  const [carregando, setCarregando] = useState(true);

  const [erro, setErro] = useState('');

  const [biografiaExpandida, setBiografiaExpandida] = useState(false);

  const [filtro, setFiltro] = useState<'todos' | 'movie' | 'tv'>('todos');

  // Controla quantos trabalhos da filmografia serão exibidos
  const [limiteFilmografia, setLimiteFilmografia] = useState(10);

  const quantidadePorPagina = 10;

  // ==========================================
  // CARREGAR PERFIL E FILMOGRAFIA
  // ==========================================

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro('');

        if (!id) {
          throw new Error('ID do ator não informado.');
        }

        const [dadosPessoa, dadosFilmografia] = await Promise.all([
          filmesSeriesService.getPessoa(id),
          filmesSeriesService.getFilmografia(id),
        ]);

        setPessoa(dadosPessoa);
        setFilmografia(dadosFilmografia);
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);

        setErro(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar o perfil.'
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
  }, [id]);

  // ==========================================
  // FILTRAR FILMOGRAFIA
  // ==========================================

  const trabalhosFiltrados = useMemo(() => {
    if (filtro === 'todos') {
      return filmografia;
    }

    return filmografia.filter((item) => item.tipo === filtro);
  }, [filmografia, filtro]);

  // Exibe os trabalhos em grupos de 10 para deixar a tela mais leve
  const trabalhosVisiveis = trabalhosFiltrados.slice(0, limiteFilmografia);

  const existemMaisTrabalhos =
    trabalhosFiltrados.length > limiteFilmografia;

  const totalFilmes = filmografia.filter(
    (item) => item.tipo === 'movie'
  ).length;

  const totalSeries = filmografia.filter(
    (item) => item.tipo === 'tv'
  ).length;

  // ==========================================
  // FORMATAR DATA
  // ==========================================

  function formatarData(data: string | null) {
    if (!data) {
      return 'Não informado';
    }

    const partes = data.split('-');

    if (partes.length !== 3) {
      return data;
    }

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  // ==========================================
  // ABRIR DETALHES DO CONTEÚDO
  // ==========================================

  function abrirConteudo(item: TrabalhoPessoa) {
    router.push({
      pathname: '/detalhes/[id]',
      params: {
        id: String(item.id),
        tipo: item.tipo,
        categoria: item.tipo,
      },
    });
  }

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  if (carregando) {
    return (
      <SafeAreaView
        style={[
          styles.centralizado,
          { backgroundColor: cores.fundo },
        ]}
      >
<StatusBar
  barStyle={tema === 'escuro' ? 'light-content' : 'dark-content'}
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
          Carregando perfil do ator...
        </Text>
      </SafeAreaView>
    );
  }

  // ==========================================
  // ERRO
  // ==========================================

  if (erro || !pessoa) {
    return (
      <SafeAreaView
        style={[
          styles.centralizado,
          { backgroundColor: cores.fundo },
        ]}
      >
   <StatusBar
  barStyle={tema === 'escuro' ? 'light-content' : 'dark-content'}
/>

        <FontAwesome
          name="exclamation-circle"
          size={48}
          color={cores.textoSecundario}
        />

        <Text
          style={[
            styles.tituloErro,
            { color: cores.texto },
          ]}
        >
          Não foi possível carregar o perfil
        </Text>

        <Text
          style={[
            styles.textoErro,
            { color: cores.textoSecundario },
          ]}
        >
          {erro || 'Ator não encontrado.'}
        </Text>

        <TouchableOpacity
          style={[
            styles.botaoVoltarErro,
            { backgroundColor: cores.primario },
          ]}
          onPress={() => router.back()}
        >
          <Text style={styles.textoBotaoVoltar}>
            Voltar
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // ==========================================
  // INTERFACE
  // ==========================================

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: cores.fundo },
      ]}
    >
      <StatusBar
  barStyle={tema === 'escuro' ? 'light-content' : 'dark-content'}
/>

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
        >
          <FontAwesome
            name="arrow-left"
            size={18}
            color={cores.texto}
          />
        </TouchableOpacity>

        <Text
          style={[
            styles.tituloCabecalho,
            { color: cores.texto },
          ]}
        >
          Perfil do ator
        </Text>

        <View style={{ width: 42 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.conteudo}
      >

        {/* PERFIL PRINCIPAL */}

        <View style={styles.perfilPrincipal}>
          {pessoa.foto ? (
            <Image
              source={{ uri: pessoa.foto }}
              style={styles.fotoAtor}
            />
          ) : (
            <View
              style={[
                styles.fotoSemImagem,
                { backgroundColor: cores.cartao },
              ]}
            >
              <FontAwesome
                name="user"
                size={65}
                color={cores.textoSecundario}
              />
            </View>
          )}

          <Text
            style={[
              styles.nomeAtor,
              { color: cores.texto },
            ]}
          >
            {pessoa.nome}
          </Text>

          <Text
            style={[
              styles.departamento,
              { color: cores.primario },
            ]}
          >
            {pessoa.departamento || 'Artista'}
          </Text>

          <View style={styles.estatisticasPerfil}>
            <View
              style={[
                styles.estatistica,
                { backgroundColor: cores.cartao },
              ]}
            >
              <FontAwesome
                name="film"
                size={19}
                color={cores.primario}
              />

              <Text
                style={[
                  styles.numeroEstatistica,
                  { color: cores.texto },
                ]}
              >
                {totalFilmes}
              </Text>

              <Text
                style={[
                  styles.nomeEstatistica,
                  { color: cores.textoSecundario },
                ]}
              >
                Filmes
              </Text>
            </View>

            <View
              style={[
                styles.estatistica,
                { backgroundColor: cores.cartao },
              ]}
            >
              <FontAwesome
                name="tv"
                size={19}
                color={cores.primario}
              />

              <Text
                style={[
                  styles.numeroEstatistica,
                  { color: cores.texto },
                ]}
              >
                {totalSeries}
              </Text>

              <Text
                style={[
                  styles.nomeEstatistica,
                  { color: cores.textoSecundario },
                ]}
              >
                Séries
              </Text>
            </View>

            <View
              style={[
                styles.estatistica,
                { backgroundColor: cores.cartao },
              ]}
            >
              <FontAwesome
                name="star"
                size={19}
                color="#F5B942"
              />

              <Text
                style={[
                  styles.numeroEstatistica,
                  { color: cores.texto },
                ]}
              >
                {Number(pessoa.popularidade || 0).toFixed(1)}
              </Text>

              <Text
                style={[
                  styles.nomeEstatistica,
                  { color: cores.textoSecundario },
                ]}
              >
                Popularidade
              </Text>
            </View>
          </View>
        </View>

        {/* INFORMAÇÕES PESSOAIS */}

        <View style={styles.secao}>
          <Text
            style={[
              styles.tituloSecao,
              { color: cores.texto },
            ]}
          >
            Informações pessoais
          </Text>

          <View
            style={[
              styles.cartaoInformacoes,
              {
                backgroundColor: cores.cartao,
                borderColor: cores.borda,
              },
            ]}
          >
            <View style={styles.linhaInformacao}>
              <FontAwesome
                name="calendar"
                size={18}
                color={cores.primario}
              />

              <View style={styles.conteudoInformacao}>
                <Text
                  style={[
                    styles.rotuloInformacao,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Data de nascimento
                </Text>

                <Text
                  style={[
                    styles.valorInformacao,
                    { color: cores.texto },
                  ]}
                >
                  {formatarData(pessoa.data_nascimento)}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.divisor,
                { backgroundColor: cores.borda },
              ]}
            />

            <View style={styles.linhaInformacao}>
              <FontAwesome
                name="map-marker"
                size={20}
                color={cores.primario}
              />

              <View style={styles.conteudoInformacao}>
                <Text
                  style={[
                    styles.rotuloInformacao,
                    { color: cores.textoSecundario },
                  ]}
                >
                  Local de nascimento
                </Text>

                <Text
                  style={[
                    styles.valorInformacao,
                    { color: cores.texto },
                  ]}
                >
                  {pessoa.local_nascimento || 'Não informado'}
                </Text>
              </View>
            </View>

            {pessoa.data_falecimento && (
              <>
                <View
                  style={[
                    styles.divisor,
                    { backgroundColor: cores.borda },
                  ]}
                />

                <View style={styles.linhaInformacao}>
                  <FontAwesome
                    name="calendar-times-o"
                    size={18}
                    color={cores.primario}
                  />

                  <View style={styles.conteudoInformacao}>
                    <Text
                      style={[
                        styles.rotuloInformacao,
                        { color: cores.textoSecundario },
                      ]}
                    >
                      Data de falecimento
                    </Text>

                    <Text
                      style={[
                        styles.valorInformacao,
                        { color: cores.texto },
                      ]}
                    >
                      {formatarData(pessoa.data_falecimento)}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </View>
        </View>

        {/* BIOGRAFIA */}

        <View style={styles.secao}>
          <Text
            style={[
              styles.tituloSecao,
              { color: cores.texto },
            ]}
          >
            Biografia
          </Text>

          <View
            style={[
              styles.cartaoBiografia,
              {
                backgroundColor: cores.cartao,
                borderColor: cores.borda,
              },
            ]}
          >
            <Text
              style={[
                styles.textoBiografia,
                { color: cores.textoSecundario },
              ]}
              numberOfLines={biografiaExpandida ? undefined : 5}
            >
              {pessoa.biografia || 'Biografia não disponível.'}
            </Text>

            {pessoa.biografia.length > 180 && (
              <TouchableOpacity
                onPress={() =>
                  setBiografiaExpandida(!biografiaExpandida)
                }
                style={styles.botaoBiografia}
              >
                <Text
                  style={[
                    styles.textoVerMais,
                    { color: cores.primario },
                  ]}
                >
                  {biografiaExpandida ? 'Ver menos' : 'Ver mais'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* FILMOGRAFIA */}

        <View style={styles.secao}>
          <View style={styles.cabecalhoFilmografia}>
            <View>
              <Text
                style={[
                  styles.tituloSecao,
                  { color: cores.texto },
                ]}
              >
                Filmografia
              </Text>

              <Text
                style={[
                  styles.subtituloFilmografia,
                  { color: cores.textoSecundario },
                ]}
              >
                {trabalhosFiltrados.length} trabalhos encontrados
              </Text>
            </View>
          </View>

          {/* FILTROS */}

          <View style={styles.filtros}>
            {[
              { valor: 'todos', titulo: 'Todos' },
              { valor: 'movie', titulo: 'Filmes' },
              { valor: 'tv', titulo: 'Séries' },
            ].map((opcao) => {
              const selecionado = filtro === opcao.valor;

              return (
                <TouchableOpacity
                  key={opcao.valor}
                  style={[
                    styles.botaoFiltro,
                    {
                      backgroundColor: selecionado
                        ? cores.primario
                        : cores.cartao,
                      borderColor: selecionado
                        ? cores.primario
                        : cores.borda,
                    },
                  ]}
                  onPress={() => {
                    setFiltro(opcao.valor as 'todos' | 'movie' | 'tv');
                    setLimiteFilmografia(10);
                  }}
                >
                  <Text
                    style={[
                      styles.textoFiltro,
                      {
                        color: selecionado
                          ? '#FFFFFF'
                          : cores.texto,
                      },
                    ]}
                  >
                    {opcao.titulo}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* LISTA DE TRABALHOS */}

          {trabalhosFiltrados.length === 0 ? (
            <View style={styles.semResultados}>
              <FontAwesome
                name="film"
                size={35}
                color={cores.textoSecundario}
              />

              <Text
                style={[
                  styles.textoSemResultados,
                  { color: cores.textoSecundario },
                ]}
              >
                Nenhum trabalho encontrado nesta categoria.
              </Text>
            </View>
          ) : (
            <View style={styles.listaFilmografia}>
              {trabalhosVisiveis.map((item, index) => (
                <TouchableOpacity
                  key={`${item.tipo}-${item.id}-${index}`}
                  activeOpacity={0.75}
                  style={[
                    styles.cartaoTrabalho,
                    {
                      backgroundColor: cores.cartao,
                      borderColor: cores.borda,
                    },
                  ]}
                  onPress={() => abrirConteudo(item)}
                >
                  {item.poster ? (
                    <Image
                      source={{ uri: item.poster }}
                      style={styles.poster}
                    />
                  ) : (
                    <View
                      style={[
                        styles.posterSemImagem,
                        { backgroundColor: cores.fundo },
                      ]}
                    >
                      <FontAwesome
                        name="image"
                        size={25}
                        color={cores.textoSecundario}
                      />
                    </View>
                  )}

                  <View style={styles.informacoesTrabalho}>
                    <Text
                      style={[
                        styles.tituloTrabalho,
                        { color: cores.texto },
                      ]}
                      numberOfLines={2}
                    >
                      {item.titulo}
                    </Text>

                    <Text
                      style={[
                        styles.tipoTrabalho,
                        { color: cores.primario },
                      ]}
                    >
                      {item.tipo === 'movie' ? 'Filme' : 'Série'}
                    </Text>

                    <Text
                      style={[
                        styles.personagem,
                        { color: cores.textoSecundario },
                      ]}
                      numberOfLines={2}
                    >
                      {item.personagem
                        ? `Personagem: ${item.personagem}`
                        : item.funcao
                          ? `Função: ${item.funcao}`
                          : 'Participação não informada'}
                    </Text>

                    <View style={styles.detalhesTrabalho}>
                      <Text
                        style={[
                          styles.anoTrabalho,
                          { color: cores.textoSecundario },
                        ]}
                      >
                        {item.data_lancamento
                          ? item.data_lancamento.substring(0, 4)
                          : 'Ano desconhecido'}
                      </Text>

                      {item.nota > 0 && (
                        <View style={styles.notaTrabalho}>
                          <FontAwesome
                            name="star"
                            size={12}
                            color="#F5B942"
                          />

                          <Text
                            style={[
                              styles.textoNota,
                              { color: cores.texto },
                            ]}
                          >
                            {Number(item.nota).toFixed(1)}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <FontAwesome
                    name="chevron-right"
                    size={14}
                    color={cores.textoSecundario}
                  />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* BOTÃO PARA CARREGAR MAIS TRABALHOS */}
          {existemMaisTrabalhos && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                setLimiteFilmografia((limiteAtual) =>
                  limiteAtual + quantidadePorPagina
                )
              }
              style={[
                styles.botaoCarregarMais,
                {
                  backgroundColor: cores.cartao,
                  borderColor: cores.borda,
                },
              ]}
            >
              <Text
                style={[
                  styles.textoCarregarMais,
                  { color: cores.primario },
                ]}
              >
                Carregar mais {Math.min(
                  quantidadePorPagina,
                  trabalhosFiltrados.length - trabalhosVisiveis.length
                )}
              </Text>

              <Text
                style={[
                  styles.contadorFilmografia,
                  { color: cores.textoSecundario },
                ]}
              >
                Mostrando {trabalhosVisiveis.length} de {trabalhosFiltrados.length} trabalhos
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.rodape}>
          <Text
            style={[
              styles.textoRodape,
              { color: cores.textoSecundario },
            ]}
          >
            Informações fornecidas pelo TMDB
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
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
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  textoCarregando: {
    fontSize: 14,
    marginTop: 15,
  },

  cabecalho: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },

  botaoVoltar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  tituloCabecalho: {
    fontSize: 17,
    fontWeight: '700',
  },

  conteudo: {
    paddingHorizontal: 18,
    paddingBottom: 40,
  },

  perfilPrincipal: {
    alignItems: 'center',
    paddingTop: 15,
    paddingBottom: 25,
  },

  fotoAtor: {
    width: 155,
    height: 190,
    borderRadius: 22,
    backgroundColor: '#E5E7EB',
  },

  fotoSemImagem: {
    width: 155,
    height: 190,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },

  nomeAtor: {
    fontSize: 25,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 17,
  },

  departamento: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
  },

  estatisticasPerfil: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 22,
  },

  estatistica: {
    flex: 1,
    minHeight: 95,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },

  numeroEstatistica: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 7,
  },

  nomeEstatistica: {
    fontSize: 11,
    marginTop: 3,
    textAlign: 'center',
  },

  secao: {
    marginTop: 22,
  },

  tituloSecao: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 13,
  },

  cartaoInformacoes: {
    borderRadius: 17,
    borderWidth: 1,
    padding: 17,
  },

  linhaInformacao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    paddingVertical: 9,
  },

  conteudoInformacao: {
    flex: 1,
  },

  rotuloInformacao: {
    fontSize: 12,
    marginBottom: 4,
  },

  valorInformacao: {
    fontSize: 14,
    fontWeight: '600',
  },

  divisor: {
    height: 1,
    marginVertical: 8,
  },

  cartaoBiografia: {
    borderRadius: 17,
    borderWidth: 1,
    padding: 17,
  },

  textoBiografia: {
    fontSize: 14,
    lineHeight: 23,
  },

  botaoBiografia: {
    marginTop: 12,
    alignSelf: 'flex-start',
  },

  textoVerMais: {
    fontSize: 14,
    fontWeight: '800',
  },

  cabecalhoFilmografia: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  subtituloFilmografia: {
    fontSize: 12,
    marginTop: -7,
    marginBottom: 14,
  },

  filtros: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 17,
  },

  botaoFiltro: {
    paddingHorizontal: 19,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },

  textoFiltro: {
    fontSize: 13,
    fontWeight: '700',
  },

  listaFilmografia: {
    gap: 12,
  },

  botaoCarregarMais: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 15,
    marginTop: 15,
    alignItems: 'center',
  },

  textoCarregarMais: {
    fontSize: 14,
    fontWeight: '800',
  },

  contadorFilmografia: {
    fontSize: 11,
    marginTop: 4,
  },

  cartaoTrabalho: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    borderWidth: 1,
    padding: 10,
    gap: 12,
  },

  poster: {
    width: 85,
    height: 125,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
  },

  posterSemImagem: {
    width: 85,
    height: 125,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  informacoesTrabalho: {
    flex: 1,
    justifyContent: 'center',
  },

  tituloTrabalho: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
  },

  tipoTrabalho: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 5,
  },

  personagem: {
    fontSize: 11,
    marginTop: 8,
    lineHeight: 16,
  },

  detalhesTrabalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
  },

  anoTrabalho: {
    fontSize: 11,
  },

  notaTrabalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  textoNota: {
    fontSize: 11,
    fontWeight: '700',
  },

  semResultados: {
    alignItems: 'center',
    paddingVertical: 35,
    gap: 12,
  },

  textoSemResultados: {
    fontSize: 13,
    textAlign: 'center',
  },

  tituloErro: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 18,
  },

  textoErro: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 10,
  },

  botaoVoltarErro: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 22,
  },

  textoBotaoVoltar: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  rodape: {
    alignItems: 'center',
    marginTop: 30,
  },

  textoRodape: {
    fontSize: 11,
  },
});
