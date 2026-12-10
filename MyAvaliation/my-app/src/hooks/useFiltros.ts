import { useMemo, useState } from 'react';

type Ordenacao = 'nenhuma' | 'az' | 'za';

export default function useFiltros<T>(
  dados: T[],
  campoTexto: (item: T) => string = (item) => String(item),
  campoCategoria?: (item: T) => string
) {
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('todos');
  const [ordenacao, setOrdenacao] = useState<Ordenacao>('nenhuma');

  const dadosFiltrados = useMemo(() => {
    let resultado = [...dados];

    // Filtro por texto
    if (busca.trim()) {
      const termo = busca.toLowerCase().trim();

      resultado = resultado.filter((item) =>
        campoTexto(item).toLowerCase().includes(termo)
      );
    }

    // Filtro por categoria
    if (categoria !== 'todos' && campoCategoria) {
      resultado = resultado.filter(
        (item) => campoCategoria(item) === categoria
      );
    }

    // Ordenação alfabética
    if (ordenacao === 'az') {
      resultado.sort((a, b) =>
        campoTexto(a).localeCompare(campoTexto(b))
      );
    }

    if (ordenacao === 'za') {
      resultado.sort((a, b) =>
        campoTexto(b).localeCompare(campoTexto(a))
      );
    }

    return resultado;
  }, [dados, busca, categoria, ordenacao, campoTexto, campoCategoria]);

  const limparFiltros = () => {
    setBusca('');
    setCategoria('todos');
    setOrdenacao('nenhuma');
  };

  return {
    busca,
    setBusca,
    categoria,
    setCategoria,
    ordenacao,
    setOrdenacao,
    dadosFiltrados,
    quantidade: dadosFiltrados.length,
    limparFiltros,
  };
}