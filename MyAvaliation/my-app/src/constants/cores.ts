
export interface Cores {
  fundo: string;
  superficie: string;
  cartao: string;
  texto: string;
  textoSecundario: string;
  borda: string;
  primario: string;
  primarioClaro: string;
  sucesso: string;
  erro: string;
}

export const coresClaro: Cores = {
  fundo: '#F8F7FC',
  superficie: '#FFFFFF',
  cartao: '#FFFFFF',
  texto: '#191624',
  textoSecundario: '#777387',
  borda: '#E8E5EF',
  primario: '#8B5CF6',
  primarioClaro: '#EDE5FF',
  sucesso: '#22C55E',
  erro: '#EF4444',
};

export const coresEscuro: Cores = {
  fundo: '#100E17',
  superficie: '#1A1724',
  cartao: '#211D2D',
  texto: '#FFFFFF',
  textoSecundario: '#AAA4B8',
  borda: '#302B3D',
  primario: '#A78BFA',
  primarioClaro: '#33264F',
  sucesso: '#4ADE80',
  erro: '#F87171',
};

export const paletaCores = [
  {
    id: 'roxo',
    nome: 'Roxo',
    cor: '#8B5CF6',
    corEscura: '#A78BFA',
  },
  {
    id: 'azul',
    nome: 'Azul',
    cor: '#2563EB',
    corEscura: '#60A5FA',
  },
  {
    id: 'vermelho',
    nome: 'Vermelho',
    cor: '#DC2626',
    corEscura: '#F87171',
  },
  {
    id: 'verde',
    nome: 'Verde',
    cor: '#16A34A',
    corEscura: '#4ADE80',
  },
  {
    id: 'rosa',
    nome: 'Rosa',
    cor: '#DB2777',
    corEscura: '#F472B6',
  },
  {
    id: 'laranja',
    nome: 'Laranja',
    cor: '#EA580C',
    corEscura: '#FB923C',
  },
] as const;

export type CorTema = (typeof paletaCores)[number]['id'];
