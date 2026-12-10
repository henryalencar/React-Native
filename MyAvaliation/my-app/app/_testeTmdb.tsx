
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';

import { router } from 'expo-router';

import { filmesSeriesService } from '../src/services/api/filmesSeriesService';

import { MediaItem } from '../src/types/filmesSeries';

const IMAGE_W200 = 'https://image.tmdb.org/t/p/w200';

export default function TesteTmdb() {
  const [filmes, setFilmes] = useState<MediaItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // CARREGAR FILMES

  useEffect(() => {
    async function testarAPI() {
      try {
        const dados = await filmesSeriesService.getConteudos('movie');

        setFilmes(dados.resultados);

        console.log('API PHP funcionando!');
        console.log('Total de filmes:', dados.total_resultados);

      } catch (error) {
        console.log('Erro na API PHP:', error);

        setErro(
          error instanceof Error
            ? error.message
            : 'Não foi possível conectar à API.'
        );
      } finally {
        setCarregando(false);
      }
    }

    testarAPI();
  }, []);

  // ABRIR DETALHES

  function abrirDetalhes(item: MediaItem) {
    const categoria =
      item.mediaType === 'movie'
        ? 'Filme'
        : item.mediaType === 'anime'
        ? 'Anime'
        : 'Série';

    router.push({
      pathname: '/detalhes/[id]',
      params: {
        id: String(item.id),
        titulo: item.title,
        categoria,
        tipoConteudo: item.mediaType,
        nota: item.voteAverage.toFixed(1),
        descricao: item.overview || 'Sinopse não disponível.',
        imagem: item.posterPath
          ? `${IMAGE_W200.replace('/w200', '/w500')}${item.posterPath}`
          : '',
        dataLancamento: item.releaseDate || '',
        emoji: '🎬',
        cor: '#30204F',
      },
    });
  }

  // CARREGANDO

  if (carregando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color="#A78BFA" />

        <Text style={styles.texto}>
          Carregando filmes...
        </Text>
      </View>
    );
  }

  // ERRO

  if (erro) {
    return (
      <View style={styles.centro}>
        <Text style={styles.erro}>
          Erro na conexão!
        </Text>

        <Text style={styles.texto}>
          {erro}
        </Text>
      </View>
    );
  }

  // TELA PRINCIPAL

  return (
    <View style={styles.container}>

      <Text style={styles.titulo}>
        Filmes disponíveis
      </Text>

      <Text style={styles.subtitulo}>
        {filmes.length} filmes carregados pela API
      </Text>

      <FlatList
        data={filmes}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        contentContainerStyle={styles.lista}
        columnWrapperStyle={styles.linha}
        showsVerticalScrollIndicator={false}

        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.8}
            onPress={() => abrirDetalhes(item)}
          >

            {item.posterPath ? (
              <Image
                source={{
                  uri: `${IMAGE_W200}${item.posterPath}`,
                }}
                style={styles.imagem}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.semImagem}>
                <Text style={styles.texto}>
                  Sem imagem
                </Text>
              </View>
            )}

            <View style={styles.conteudo}>

              <Text style={styles.nome} numberOfLines={2}>
                {item.title}
              </Text>

              <Text style={styles.categoria}>
                🎬 Filme
              </Text>

              <Text style={styles.nota}>
                ⭐ {item.voteAverage.toFixed(1)} / 10
              </Text>

              <Text style={styles.data}>
                Lançamento
              </Text>

              <Text style={styles.valorData}>
                {item.releaseDate || 'Não informado'}
              </Text>

              <Text style={styles.tituloSinopse}>
                Sinopse
              </Text>

              <Text style={styles.sinopse} numberOfLines={4}>
                {item.overview || 'Sinopse não disponível.'}
              </Text>

              <View style={styles.verDetalhes}>
                <Text style={styles.textoDetalhes}>
                  Ver detalhes
                </Text>

                <Text style={styles.seta}>
                  →
                </Text>
              </View>

            </View>
          </TouchableOpacity>
        )}
      />

    </View>
  );
}

// ESTILOS

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
    paddingHorizontal: 12,
    paddingTop: 55,
  },

  centro: {
    flex: 1,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  texto: {
    color: '#FFFFFF',
    marginTop: 12,
    textAlign: 'center',
  },

  titulo: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: 'bold',
  },

  subtitulo: {
    color: '#9CA3AF',
    marginTop: 8,
    marginBottom: 20,
  },

  lista: {
    paddingBottom: 30,
  },

  linha: {
    justifyContent: 'space-between',
  },

  card: {
    flex: 1,
    backgroundColor: '#1F2937',
    marginBottom: 14,
    marginHorizontal: 5,
    borderRadius: 14,
    overflow: 'hidden',
  },

  imagem: {
    width: '100%',
    height: 210,
    backgroundColor: '#374151',
  },

  semImagem: {
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#374151',
  },

  conteudo: {
    padding: 10,
  },

  nome: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
    minHeight: 38,
  },

  categoria: {
    color: '#A78BFA',
    fontSize: 12,
    marginTop: 7,
  },

  nota: {
    color: '#FACC15',
    fontSize: 13,
    fontWeight: 'bold',
    marginTop: 8,
  },

  data: {
    color: '#9CA3AF',
    fontSize: 11,
    marginTop: 12,
    fontWeight: 'bold',
  },

  valorData: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 3,
  },

  tituloSinopse: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 12,
  },

  sinopse: {
    color: '#D1D5DB',
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },

  verDetalhes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },

  textoDetalhes: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: 'bold',
  },

  seta: {
    color: '#A78BFA',
    fontSize: 20,
  },

  erro: {
    color: '#EF4444',
    fontSize: 22,
    fontWeight: 'bold',
  },
});
