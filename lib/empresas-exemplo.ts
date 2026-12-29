/** Empresas FICTÍCIAS: aparecem só enquanto não há empresa aprovada no banco. */
import type { Empresa } from './tipos';

type Exemplo = Omit<Empresa, 'id' | 'exemplo' | 'descricao' | 'endereco' | 'imagem' | 'isFeatured'>
  & { isFeatured?: boolean };

const site = 'https://example.com';
const instagram = 'https://www.instagram.com/';

export const EXEMPLOS: Exemplo[] = [
  { nome: 'Farmácia Exemplo Orla', categoria: 'Farmácia', bairro: 'tambau', lat: 0, lon: 0, site, instagram, isFeatured: true, palavrasChave: ['remédio', 'medicamento', '24 horas'] },
  { nome: 'Cantina Exemplo', categoria: 'Restaurante', bairro: 'manaira', lat: 0, lon: 0, instagram, isFeatured: true, palavrasChave: ['almoço', 'jantar', 'massas'] },
  { nome: 'Oficina Exemplo', categoria: 'Oficina', bairro: 'torre', lat: 0, lon: 0, palavrasChave: ['carro', 'mecânico', 'pneu'] },
  { nome: 'Supermercado Exemplo', categoria: 'Mercado', bairro: 'bancarios', lat: 0, lon: 0, site, palavrasChave: ['feira', 'compras', 'açougue'] },
  { nome: 'Padaria Exemplo', categoria: 'Padaria', bairro: 'bessa', lat: 0, lon: 0, instagram, palavrasChave: ['pão', 'café'] },
  { nome: 'Sabores Exemplo', categoria: 'Restaurante', bairro: 'centro', lat: 0, lon: 0, site, palavrasChave: ['comida regional', 'self-service'] },
];

export const ARTE: Record<string, string> = {
  Farmácia: 'farmacia', Restaurante: 'restaurante', Oficina: 'oficina', Mercado: 'mercado', Padaria: 'padaria',
};
