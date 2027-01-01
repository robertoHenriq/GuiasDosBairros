/** Empresas cadastradas no guia (Supabase). Roda no servidor. */
import { cache } from 'react';
import { SUPABASE_ATIVO } from '@/lib/supabase/config';
import { clientePublico } from '@/lib/supabase/publico';
import type { NormalizedCompany } from '@/lib/tipos';
import { linkSeguro } from './comum';
import { ordenar } from './mergeService';

export const lerParceiros = cache(async (cidade: string): Promise<NormalizedCompany[]> => {
  if (!SUPABASE_ATIVO) return [];
  const db = clientePublico();
  const [locais, planos] = await Promise.all([
    db.from('locais').select('*').eq('cidade', cidade).eq('status', 'aprovado').eq('tipo', 'comercio'),
    db.from('locais_planos').select('local_id, status, fim_em').in('plano_id', ['destaque', 'premium']),
  ]);
  if (locais.error) {
    console.warn('Não li as empresas do Supabase:', locais.error.message);
    return [];
  }
  const pagos = new Set((planos.data ?? [])
    .filter((p) => ['ativo', 'tolerancia'].includes(p.status) && (!p.fim_em || new Date(p.fim_em) > new Date()))
    .map((p) => p.local_id));
  return ordenar(locais.data.map((l): NormalizedCompany => ({
    id: `guia-${l.id}`, fonte: l.origem === 'importado' && !pagos.has(l.id) ? 'importado' : 'guia',
    placeId: l.place_id ?? undefined, facebook: linkSeguro(l.facebook),
    nota: l.nota == null ? undefined : Number(l.nota), avaliacoes: l.total_avaliacoes ?? undefined, nome: l.nome, categoria: l.categoria, descricao: l.descricao,
    bairro: l.bairro, endereco: l.endereco, lat: l.lat, lon: l.lon,
    isFeatured: Boolean(l.em_destaque) || pagos.has(l.id),
    featuredRank: l.ordem_destaque == null ? null : Number(l.ordem_destaque),
    featuredLabel: l.rotulo_destaque ?? undefined,
    destaque: Boolean(l.em_destaque) || pagos.has(l.id),
    plano: l.plano ?? (pagos.has(l.id) ? 'destaque' : 'basico'),
    ativo: l.ativo !== false,
    foto: linkSeguro(l.foto) ?? linkSeguro(l.imagem),
    imagem: linkSeguro(l.imagem), site: linkSeguro(l.site), instagram: linkSeguro(l.instagram),
    telefone: l.telefone ?? undefined,
    horario: l.aberto_24h ? 'Aberto 24 horas'
      : l.abre && l.fecha ? `${l.abre.slice(0, 5)} às ${l.fecha.slice(0, 5)}` : l.horario_texto ?? undefined,
  })));
});
