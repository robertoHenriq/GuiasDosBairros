/**
 * Ponto de entrada no navegador: busca nas APIs, guarda por 24 h e desiste após 5 s.
 * Quem chama nunca recebe erro: no pior caso, a lista vem vazia e o guia mostra os cadastros.
 */
import type { ColecaoBairros, NormalizedCompany } from '@/lib/tipos';
import { UM_DIA } from './comum';
import { buscarNoOsm } from './osmService';

const PRAZO_MS = 5000;
const ESTATICO = process.env.NEXT_PUBLIC_ESTATICO === 'true'; // GitHub Pages: não há servidor

function ler(chave: string): NormalizedCompany[] | undefined {
  try {
    const salvo = JSON.parse(localStorage.getItem(chave) ?? 'null');
    if (salvo && Date.now() - salvo.em < UM_DIA * 1000) return salvo.empresas;
  } catch { /* armazenamento bloqueado ou corrompido */ }
}

async function doOpenStreetMap(cidade: string, geo: ColecaoBairros) {
  const chave = `empresas:v1:${cidade}`;
  const salvas = ler(chave);
  if (salvas) return salvas;
  let empresas: NormalizedCompany[];
  if (ESTATICO) empresas = await buscarNoOsm(geo, PRAZO_MS);
  else {
    const resposta = await fetch(`/api/empresas/${cidade}`, { signal: AbortSignal.timeout(PRAZO_MS) });
    if (!resposta.ok) throw new Error(String(resposta.status));
    empresas = await resposta.json();
  }
  try { localStorage.setItem(chave, JSON.stringify({ em: Date.now(), empresas })); } catch { /* sem espaço */ }
  return empresas;
}

/** Só a página sem mapa pede o Google; o navegador não guarda o conteúdo dele. */
async function doGoogle(cidade: string): Promise<NormalizedCompany[]> {
  if (ESTATICO || process.env.NEXT_PUBLIC_GOOGLE_PLACES !== '1') return [];
  const resposta = await fetch(`/api/google/${cidade}`, { signal: AbortSignal.timeout(PRAZO_MS) });
  return resposta.ok ? resposta.json() : [];
}

export async function buscarEmpresasExternas(cidade: string, geo: ColecaoBairros, comGoogle: boolean) {
  const [osm, google] = await Promise.allSettled([
    doOpenStreetMap(cidade, geo), comGoogle ? doGoogle(cidade) : Promise.resolve([]),
  ]);
  return {
    osm: osm.status === 'fulfilled' ? osm.value : [],
    google: google.status === 'fulfilled' ? google.value : [],
  };
}
