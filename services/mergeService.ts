/** Junta os cadastros do guia (oficiais e pagos) com o que vem das APIs. */
import { normalizar } from '../lib/texto.ts';
import type { NormalizedCompany } from '../lib/tipos';
import { compararDestaques } from '../lib/destaques';

const GENERICAS = /\b(farmacia|drogaria|restaurante|supermercado|mercadinho|mercado|oficina|lanchonete|de|da|do|e)\b/g;
const chave = (nome: string) => normalizar(nome).replace(GENERICAS, ' ').replace(/[^a-z0-9]+/g, '');

function metros(a: NormalizedCompany, b: NormalizedCompany) {
  const x = (b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180), y = b.lat - a.lat;
  return Math.hypot(x, y) * 111_320;
}

export function mesmaEmpresa(a: NormalizedCompany, b: NormalizedCompany) {
  if (a.placeId && b.placeId) return a.placeId === b.placeId;
  const x = chave(a.nome), y = chave(b.nome);
  return Boolean(x && y) && (x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x))))
    && metros(a, b) < 150;
}

export const ordenar = (lista: NormalizedCompany[]) => lista.sort((a, b) =>
  compararDestaques(a, b)
  || Number(b.fonte === 'guia') - Number(a.fonte === 'guia')
  || a.nome.localeCompare(b.nome, 'pt'));

export const preenchidos = (e: NormalizedCompany) =>
  Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined && v !== '')) as Partial<NormalizedCompany>;

/**
 * Nos repetidos: cadastro manual ou pago manda, e a API só preenche o que falta.
 * Registro importado em lote (mais antigo) é atualizado pela API.
 */
export function mesclar(doGuia: NormalizedCompany[], daApi: NormalizedCompany[]): NormalizedCompany[] {
  const restantes = [...daApi];
  const juntas = doGuia.map((g) => {
    const i = restantes.findIndex((e) => mesmaEmpresa(g, e));
    if (i < 0) return g;
    const [api] = restantes.splice(i, 1);
    return (g.fonte === 'importado' && !g.isFeatured
      ? { ...g, ...preenchidos(api), id: g.id, isFeatured: false }
      : { ...api, ...preenchidos(g) }) as NormalizedCompany;
  });
  return ordenar([...juntas, ...restantes]);
}

/** Prioridade da foto: API de lugares, depois o nosso banco, depois a ilustração da categoria. */
const ILUSTRACOES: Record<string, string> = { Farmácia: 'farmacia', Restaurante: 'restaurante', Oficina: 'oficina', Mercado: 'mercado' };
export const ilustracao = (categoria: string) =>
  `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/fallbacks/${ILUSTRACOES[categoria] ?? 'geral'}.svg`;
export const imagensDaEmpresa = (e: NormalizedCompany) =>
  [e.fotoApi, e.imagem, ilustracao(e.categoria)].filter((v): v is string => Boolean(v));
