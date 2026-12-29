/** Junta os cadastros do guia (oficiais e pagos) com o que vem das APIs. */
import { normalizar } from '@/lib/texto';
import type { Empresa } from '@/lib/tipos';

const GENERICAS = /\b(farmacia|drogaria|restaurante|supermercado|mercadinho|mercado|oficina|lanchonete|de|da|do|e)\b/g;
const chave = (nome: string) => normalizar(nome).replace(GENERICAS, ' ').replace(/[^a-z0-9]+/g, '');

function metros(a: Empresa, b: Empresa) {
  const x = (b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180), y = b.lat - a.lat;
  return Math.hypot(x, y) * 111_320;
}

export function mesmaEmpresa(a: Empresa, b: Empresa) {
  const x = chave(a.nome), y = chave(b.nome);
  return Boolean(x && y) && (x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x))))
    && metros(a, b) < 150;
}

export const ordenar = (lista: Empresa[]) => lista.sort((a, b) =>
  Number(b.isFeatured) - Number(a.isFeatured)
  || Number(b.fonte === 'guia') - Number(a.fonte === 'guia')
  || a.nome.localeCompare(b.nome, 'pt'));

/** Nos repetidos, o cadastro do guia manda; a API só preenche o que falta (e a foto). */
export function mesclar(doGuia: Empresa[], daApi: Empresa[]): Empresa[] {
  const restantes = [...daApi];
  const juntas = doGuia.map((g) => {
    const i = restantes.findIndex((e) => mesmaEmpresa(g, e));
    if (i < 0) return g;
    const [api] = restantes.splice(i, 1);
    const preenchidos = Object.fromEntries(Object.entries(g).filter(([, v]) => v !== undefined && v !== ''));
    return { ...api, ...preenchidos } as Empresa;
  });
  return ordenar([...juntas, ...restantes]);
}

/** Prioridade da foto: API de lugares, depois o nosso banco, depois a ilustração da categoria. */
const ILUSTRACOES: Record<string, string> = { Farmácia: 'farmacia', Restaurante: 'restaurante', Oficina: 'oficina', Mercado: 'mercado' };
export const ilustracao = (categoria: string) =>
  `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/fallbacks/${ILUSTRACOES[categoria] ?? 'geral'}.svg`;
export const imagensDaEmpresa = (e: Empresa) =>
  [e.fotoApi, e.imagem, ilustracao(e.categoria)].filter((v): v is string => Boolean(v));
