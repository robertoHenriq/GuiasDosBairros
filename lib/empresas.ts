/** Único ponto de leitura do guia comercial: para trocar de API, altere só aqui. */
import { cache } from 'react';
import { lerGeometrias, listarBairros } from './bairros';
import { ARTE, EXEMPLOS } from './empresas-exemplo';
import { miniMapa, centro, type MiniMapa } from './mini-mapa';
import { SUPABASE_ATIVO } from './supabase/config';
import { clientePublico } from './supabase/publico';
import { normalizar } from './texto';
import type { Empresa } from './tipos';

/** Empresa pronta para o card: com nome do bairro, texto de busca e desenho do mapa. */
export interface EmpresaCartao extends Empresa { bairroNome: string; busca: string; mapa?: MiniMapa; }

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
/** Só links https (bloqueia "javascript:" vindo do banco). */
const link = (v: unknown) => (typeof v === 'string' && v.startsWith('https://') ? v : undefined);

async function doBanco(cidade: string): Promise<Empresa[] | null> {
  if (!SUPABASE_ATIVO) return [];
  const db = clientePublico();
  const [locais, planos] = await Promise.all([
    db.from('locais').select('*').eq('cidade', cidade).eq('status', 'aprovado').eq('tipo', 'comercio').order('nome'),
    db.from('locais_planos').select('local_id, plano_id, status, fim_em').in('plano_id', ['destaque', 'premium']),
  ]);
  if (locais.error) {
    console.warn('Não li as empresas do Supabase:', locais.error.message);
    return null;
  }
  const pagos = new Set((planos.data ?? [])
    .filter((p) => ['ativo', 'tolerancia'].includes(p.status) && (!p.fim_em || new Date(p.fim_em) > new Date()))
    .map((p) => p.local_id));
  return locais.data.map((l) => ({
    id: String(l.id), nome: l.nome, categoria: l.categoria, descricao: l.descricao, bairro: l.bairro,
    endereco: l.endereco, lat: l.lat, lon: l.lon, isFeatured: pagos.has(l.id),
    imagem: link(l.imagem), site: link(l.site), instagram: link(l.instagram),
  }));
}

export const listarEmpresas = cache(async (cidade: string) => {
  const [banco, geo, bairros] = await Promise.all([doBanco(cidade), lerGeometrias(cidade), listarBairros(cidade)]);
  const areas = new Map(geo.features.map((f) => [f.properties.slug, f.geometry]));
  const nomes = new Map(bairros.map((b) => [b.slug, b.nome]));

  // erro de leitura não vira exemplo: melhor lista vazia que dado falso em site configurado
  const demonstracao = banco?.length === 0;
  const lista: Empresa[] = !demonstracao ? banco ?? [] : EXEMPLOS.flatMap((e, i) => {
    const area = areas.get(e.bairro);
    if (!area) return [];
    const [lon, lat] = centro(area).map((v) => +v.toFixed(5));
    return [{
      ...e, lat, lon, id: `exemplo-${i}`, exemplo: true, isFeatured: e.isFeatured ?? false,
      descricao: 'Cadastro fictício para demonstrar o guia.', endereco: `Endereço de exemplo, ${nomes.get(e.bairro)}`,
      imagem: `${BASE}/empresas/${ARTE[e.categoria]}.svg`,
    }];
  });

  const empresas: EmpresaCartao[] = lista.map((e) => {
    const bairroNome = nomes.get(e.bairro) ?? e.bairro;
    const area = areas.get(e.bairro);
    return {
      ...e, bairroNome, mapa: area && miniMapa(area, e.lon, e.lat),
      busca: normalizar([e.nome, e.categoria, e.descricao, bairroNome, ...(e.palavrasChave ?? [])].join(' ')),
    };
  }).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.nome.localeCompare(b.nome, 'pt'));

  return { empresas, demonstracao };
});
