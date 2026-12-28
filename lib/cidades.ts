/** Para adicionar uma cidade: crie dados/cidades/<slug>/ e registre aqui. */
export interface Cidade {
  slug: string;
  nome: string;
  uf: string;
  corPrincipal: string; // personalização por cidade (RNF11)
}

export const CIDADES: Cidade[] = [
  { slug: 'joao-pessoa', nome: 'João Pessoa', uf: 'PB', corPrincipal: '#146c48' },
];

export const CIDADE_PADRAO = CIDADES[0];
export const buscarCidade = (slug: string) => CIDADES.find((c) => c.slug === slug);
