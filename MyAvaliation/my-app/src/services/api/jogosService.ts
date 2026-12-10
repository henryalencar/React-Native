
import { API_URL } from './config';
import { Jogo } from '../../types/jogo';

// Lista todos os jogos
export async function listarJogos(): Promise<Jogo[]> {
  try {
    const resposta = await fetch(`${API_URL}/jogos/listar.php`);

    if (!resposta.ok) {
      throw new Error('Erro ao buscar jogos na API.');
    }

    const dados: Jogo[] = await resposta.json();

    return dados;
  } catch (erro) {
    console.error('Erro ao listar jogos:', erro);
    throw erro;
  }
}

// Pesquisa jogos pelo nome
export async function pesquisarJogos(nome: string): Promise<Jogo[]> {
  try {
    const nomePesquisa = encodeURIComponent(nome.trim());

    const resposta = await fetch(
      `${API_URL}/jogos/pesquisar.php?nome=${nomePesquisa}`
    );

    if (!resposta.ok) {
      throw new Error('Erro ao pesquisar jogos na API.');
    }

    const dados: Jogo[] = await resposta.json();

    return dados;
  } catch (erro) {
    console.error('Erro ao pesquisar jogos:', erro);
    throw erro;
  }
}
