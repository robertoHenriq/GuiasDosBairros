'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { lerGeometrias, listarBairros } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { exigirLogin } from '@/lib/supabase/editor';
import { clienteServidor } from '@/lib/supabase/servidor';

const texto = (v: unknown) => String(v ?? '').trim() || null;
const COORDENADAS = /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/;
const dentroDoAnel = ([lon, lat]: [number, number], anel: [number, number][]) =>
  anel.reduce((dentro, [x1, y1], i) => {
    const [x2, y2] = anel.at(i - 1) ?? anel[0];
    return (y1 > lat) !== (y2 > lat)
      && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1
      ? !dentro : dentro;
  }, false);
const pontoNoBairro = (geometria: { type: 'Polygon'; coordinates: [number, number][][] }
  | { type: 'MultiPolygon'; coordinates: [number, number][][][] }, ponto: [number, number]) =>
  (geometria.type === 'Polygon' ? [geometria.coordinates] : geometria.coordinates)
    .some(([fora, ...furos]) => dentroDoAnel(ponto, fora) && !furos.some((furo) => dentroDoAnel(ponto, furo)));
const extensoesImagem: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
};

async function salvarUpload(cidade: string, arquivo: FormDataEntryValue | null, prefixo: string) {
  if (!(arquivo instanceof File) || arquivo.size === 0) return null;
  const extensao = extensoesImagem[arquivo.type];
  if (!extensao) throw new Error('Use uma imagem JPG, PNG ou WebP.');
  if (arquivo.size > 5 * 1024 * 1024) throw new Error('A imagem deve ter no máximo 5 MB.');
  const nome = `${prefixo}-${Date.now()}-${crypto.randomUUID()}.${extensao}`;
  const destino = path.join(process.cwd(), 'public', 'fotos', cidade);
  await mkdir(destino, { recursive: true });
  await writeFile(path.join(destino, nome), Buffer.from(await arquivo.arrayBuffer()));
  return nome;
}

async function gravar(cidade: string, slug: string, dados: Record<string, unknown>) {
  const { supabase, pode } = await exigirLogin();
  const destino = `/painel/${encodeURIComponent(cidade)}/${encodeURIComponent(slug)}`;
  if (!pode(cidade)) redirect('/painel');
  const { error } = await supabase.from('conteudo_bairro')
    .upsert({ ...dados, cidade, slug }, { onConflict: 'cidade,slug' });
  if (error) {
    console.error(error.message);
    redirect(`${destino}?estado=erro`);
  }
  revalidatePath('/[cidade]', 'layout'); // atualiza as páginas públicas
  redirect(`${destino}?estado=salvo`);
}

export async function salvar(cidade: string, slug: string, form: FormData) {
  let uploadBandeira: string | null = null;
  const uploads: { arquivo: string; legenda: string; credito: string }[] = [];
  try {
    uploadBandeira = await salvarUpload(cidade, form.get('bandeira_upload'), `bandeira-${slug}`);
    for (let i = 0; i < 6; i++) {
      const arquivo = await salvarUpload(cidade, form.get(`foto_${i}`), `galeria-${slug}`);
      if (!arquivo) continue;
      uploads.push({
        arquivo,
        legenda: String(form.get(`foto_legenda_${i}`) ?? '').trim().slice(0, 300),
        credito: String(form.get(`foto_credito_${i}`) ?? '').trim().slice(0, 300),
      });
    }
  } catch (erro) {
    console.error('Não foi possível processar imagens do bairro:', erro);
    redirect(`/painel/${encodeURIComponent(cidade)}/${encodeURIComponent(slug)}?estado=erro-imagem`);
  }
  let fotosExistentes: { arquivo: string; legenda: string; credito: string }[] = [];
  try { fotosExistentes = JSON.parse(String(form.get('fotos_existentes') ?? '[]')); }
  catch { fotosExistentes = []; }
  await gravar(cidade, slug, {
    descricao: texto(form.get('descricao')),
    historia: texto(form.get('historia')),
    zona: texto(form.get('zona')),
    curiosidades: String(form.get('curiosidades') ?? '').split('\n').map((l) => l.trim()).filter(Boolean),
    bandeira: uploadBandeira ?? texto(form.get('bandeira_atual')),
    fotos: [...fotosExistentes, ...uploads],
  });
}

export async function restaurar(cidade: string, slug: string, id: number) {
  const { supabase } = await exigirLogin();
  const { data } = await supabase.from('historico_conteudo')
    .select('dados').eq('id', id).eq('cidade', cidade).eq('slug', slug).single();
  if (!data) redirect('/painel');
  const { descricao, historia, curiosidades, zona, bandeira, fotos } = data.dados;
  await gravar(cidade, slug, { descricao, historia, curiosidades, zona, bandeira, fotos });
}

export type ValoresPonto = Record<
  'nome' | 'categoria' | 'tags' | 'coordenadas' | 'horario' | 'descricao'
  | 'emDestaque' | 'posicaoDestaque' | 'rotuloDestaque', string>;
export interface EstadoPonto { erro?: string; aviso?: string; ok?: boolean; valores?: ValoresPonto; }

export async function salvarPonto(
  cidade: string, slug: string, id: number | null, _anterior: EstadoPonto, form: FormData,
): Promise<EstadoPonto> {
  const { supabase, pode } = await exigirLogin();
  const campo = (n: string) => String(form.get(n) ?? '').trim();
  const valores: ValoresPonto = {
    nome: campo('nome'), categoria: campo('categoria'), tags: campo('tags'),
    coordenadas: campo('coordenadas'), horario: campo('horario'), descricao: campo('descricao'),
    emDestaque: form.get('em_destaque') === 'on' ? 'true' : 'false',
    posicaoDestaque: campo('ordem_destaque'), rotuloDestaque: campo('rotulo_destaque'),
  };
  const falha = (erro: string) => ({ erro, valores }); // devolve o que foi digitado
  if (!buscarCidade(cidade) || !pode(cidade)) return falha('Sem permissão para esta cidade.');
  if (valores.nome.length < 2) return falha('Informe o nome.');
  if (valores.rotuloDestaque.length > 40) return falha('O selo do destaque pode ter até 40 caracteres.');
  const ordemDestaque = valores.emDestaque === 'true' && valores.posicaoDestaque
    ? Number(valores.posicaoDestaque) : null;
  if (ordemDestaque !== null && (!Number.isInteger(ordemDestaque) || ordemDestaque < 1 || ordemDestaque > 999)) {
    return falha('A posição do destaque deve ser um número entre 1 e 999.');
  }
  const categoria = await supabase.from('categorias').select('id')
    .eq('cidade', cidade).eq('entidade', 'ponto').eq('nome', valores.categoria).maybeSingle();
  if (categoria.error || !categoria.data) return falha('Escolha uma categoria cadastrada no painel.');

  // formato copiado do Google Maps: "-7.11510, -34.82310"
  const m = valores.coordenadas.match(COORDENADAS);
  if (!m) return falha('Coordenadas inválidas. Exemplo de formato: -7.11510, -34.82310');
  const [lat, lon] = [Number(m[1]), Number(m[2])];
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return falha('Coordenadas fora dos limites geográficos. Confira o local.');
  }
  let avisoPoligono: string | undefined;
  const geo = await lerGeometrias(cidade);
  const bairroGeo = geo.features.find((feature) => feature.properties.slug === slug)?.geometry;
  if (bairroGeo && !pontoNoBairro(bairroGeo, [lon, lat])) {
    avisoPoligono = 'A localização está fora do contorno aproximado deste bairro. Confira o ponto no mapa.';
  }

  const dados = {
    cidade, bairro: slug, nome: valores.nome, categoria: valores.categoria, lat, lon,
    horario: valores.horario || null, descricao: valores.descricao,
    tags: valores.tags.split(',').map((t) => t.trim()).filter(Boolean),
    em_destaque: valores.emDestaque === 'true',
    ordem_destaque: ordemDestaque,
    rotulo_destaque: valores.emDestaque === 'true' && valores.rotuloDestaque ? valores.rotuloDestaque : null,
  };
  const { data, error } = id === null
    ? await supabase.from('pontos').insert(dados).select('id')
    : await supabase.from('pontos').update(dados).eq('id', id).eq('cidade', cidade).select('id');
  if (error || !data.length) {
    console.error(error?.message ?? 'nenhuma linha gravada');
    return falha('Não foi possível salvar. Confira os campos e tente de novo.');
  }
  revalidatePath('/[cidade]', 'layout');
  revalidatePath(`/painel/${cidade}/${slug}`);
  return { ok: true, aviso: avisoPoligono, valores: id === null ? undefined : valores };
}

export async function excluirPonto(cidade: string, slug: string, id: number) {
  const { supabase, pode } = await exigirLogin();
  if (!buscarCidade(cidade) || !pode(cidade)) redirect('/painel');
  const { data, error } = await supabase.from('pontos').delete()
    .eq('id', id).eq('cidade', cidade).eq('bairro', slug).select('id');
  if (error || !data?.length) console.error('Não foi possível excluir o ponto:', error?.message ?? 'registro não encontrado');
  revalidatePath('/[cidade]', 'layout');
  redirect(`/painel/${encodeURIComponent(cidade)}/${encodeURIComponent(slug)}?estado=${error || !data?.length ? 'erro' : 'salvo'}`);
}

export type CategoriaEntidade = 'local' | 'ponto' | 'evento';
export interface EstadoCategoria { erro?: string; ok?: boolean; }

export async function gerenciarCategoria(
  cidade: string, entidade: CategoriaEntidade, nomeAtual: string | null,
  _anterior: EstadoCategoria, form: FormData,
): Promise<EstadoCategoria> {
  const { supabase, pode } = await exigirLogin();
  const nome = String(form.get('nome') ?? '').trim();
  if (!buscarCidade(cidade) || !pode(cidade)) return { erro: 'Sem permissão para esta cidade.' };
  if (nome.length < 1 || nome.length > 40) return { erro: 'Use um nome de categoria de 1 a 40 caracteres.' };

  const { error } = await supabase.rpc('gerenciar_categoria', {
    p_cidade: cidade, p_entidade: entidade, p_nome: nome, p_nome_atual: nomeAtual,
  });
  if (error) {
    console.error('Não foi possível salvar categoria:', error.message);
    return { erro: error.code === '23505' ? 'Já existe uma categoria com esse nome.'
      : 'Não foi possível salvar. Confirme se a migração 008 está aplicada e tente novamente.' };
  }
  revalidatePath('/[cidade]', 'layout');
  revalidatePath(`/empresas/${cidade}`);
  revalidatePath(`/painel/${cidade}/categorias`);
  revalidatePath(`/painel/${cidade}/locais`);
  revalidatePath(`/painel/${cidade}/eventos`);
  revalidatePath(`/painel/${cidade}`);
  return { ok: true };
}

export async function excluirCategoria(
  cidade: string, entidade: CategoriaEntidade, nome: string,
): Promise<EstadoCategoria> {
  const { supabase, pode } = await exigirLogin();
  if (!buscarCidade(cidade) || !pode(cidade)) return { erro: 'Sem permissão para esta cidade.' };
  if (!['local', 'ponto', 'evento'].includes(entidade)) return { erro: 'Tipo de categoria inválido.' };
  if (!nome.trim() || nome.length > 40) return { erro: 'Categoria inválida.' };

  const { error } = await supabase.rpc('excluir_categoria', {
    p_cidade: cidade, p_entidade: entidade, p_nome: nome,
  });
  if (error) {
    console.error('Não foi possível excluir categoria:', error.message);
    return { erro: error.code === 'P0002' ? 'Esta categoria não existe mais.'
      : error.code === '22023' ? 'A categoria "Outro" é reservada e não pode ser excluída.'
        : 'Não foi possível excluir. Confirme se a migração 010 está aplicada e tente novamente.' };
  }
  revalidatePath('/[cidade]', 'layout');
  revalidatePath(`/empresas/${cidade}`);
  revalidatePath(`/painel/${cidade}/categorias`);
  revalidatePath(`/painel/${cidade}/locais`);
  revalidatePath(`/painel/${cidade}/eventos`);
  revalidatePath(`/painel/${cidade}`);
  return { ok: true };
}

export type ValoresLocal = Record<
  'nome' | 'tipo' | 'bairro' | 'categoria' | 'descricao' | 'endereco' | 'telefone' | 'whatsapp'
  | 'coordenadas' | 'horario' | 'site' | 'instagram' | 'imagem' | 'status' | 'emDestaque'
  | 'posicaoDestaque' | 'rotuloDestaque' | 'plano' | 'ativo', string> & {
    abre?: string | undefined,
    fecha?: string | undefined,
    dias?: string | undefined,
    aberto_24h?: boolean | undefined,
  };
export interface EstadoLocal { erro?: string; ok?: boolean; valores?: ValoresLocal; }

export async function salvarLocal(
  cidade: string, id: number | null, _anterior: EstadoLocal, form: FormData,
): Promise<EstadoLocal> {
  const { supabase, pode } = await exigirLogin();
  const campo = (nome: string) => String(form.get(nome) ?? '').trim();
  // Mapeia valores do formulário para valores aceitos pelo banco
  const tipoBruto = campo('tipo');
  const tipo = tipoBruto === 'comercio' || tipoBruto === 'servico_publico' ? tipoBruto : 'comercio';

  const statusBruto = campo('status');
  const status = statusBruto === 'pendente' || statusBruto === 'aprovado' || statusBruto === 'rejeitado'
    ? statusBruto : 'pendente';

  const valores: ValoresLocal = {
    nome: campo('nome'), tipo, bairro: campo('bairro'), categoria: campo('categoria'),
    descricao: campo('descricao'), endereco: campo('endereco'), telefone: campo('telefone'),
    whatsapp: campo('whatsapp'), coordenadas: campo('coordenadas'), horario: campo('horario'),
    site: campo('site'), instagram: campo('instagram'), imagem: campo('imagem'), status,
    emDestaque: form.get('em_destaque') === 'on' ? 'true' : 'false',
    posicaoDestaque: campo('ordem_destaque'), rotuloDestaque: campo('rotulo_destaque'),
    plano: campo('plano'), ativo: form.get('ativo') === 'on' ? 'true' : 'false',
    abre: campo('abre'), fecha: campo('fecha'), dias: campo('dias'),
    aberto_24h: form.get('aberto_24h') === 'on' ? 'true' : 'false',
  };
  const falha = (erro: string) => ({ erro, valores });
  if (!buscarCidade(cidade) || !pode(cidade)) return falha('Sem permissão para esta cidade.');
  if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return falha('Local inválido.');
  if (valores.nome.length < 2 || valores.nome.length > 120) return falha('O nome deve ter de 2 a 120 caracteres.');
  if (!['basico', 'destaque', 'premium'].includes(valores.plano)) valores.plano = 'basico';
  if (valores.categoria.length < 1 || valores.categoria.length > 40) return falha('Informe a categoria do local.');
  if (valores.descricao.length > 2000) return falha('A descrição pode ter até 2.000 caracteres.');
  if (valores.endereco.length < 5 || valores.endereco.length > 200) return falha('Informe um endereço de 5 a 200 caracteres.');
  if (valores.telefone.length > 30) return falha('O telefone pode ter até 30 caracteres.');
  const whatsappBruto = valores.whatsapp.replace(/\D/g, '');
  const whatsapp = /^55\d{10,11}$/.test(whatsappBruto) ? whatsappBruto.slice(2) : whatsappBruto;
  if (whatsapp && !/^\d{10,11}$/.test(whatsapp)) return falha('Informe WhatsApp com DDD (10 ou 11 dígitos).');
  const coordenadas = valores.coordenadas.match(COORDENADAS);
  if (!coordenadas) return falha('Coordenadas inválidas. Exemplo: -7.11510, -34.82310.');
  const [lat, lon] = [Number(coordenadas[1]), Number(coordenadas[2])];
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return falha('Coordenadas fora dos limites geográficos.');
  if (valores.horario?.length > 500) return falha('O horário pode ter até 500 caracteres.');
  if (valores.rotuloDestaque?.length > 40) return falha('O selo do destaque pode ter até 40 caracteres.');
  const ordemDestaque = valores.emDestaque === 'true' && valores.posicaoDestaque
    ? Number(valores.posicaoDestaque) : null;
  if (ordemDestaque !== null && (!Number.isInteger(ordemDestaque) || ordemDestaque < 1 || ordemDestaque > 999)) {
    return falha('A posição do destaque deve ser um número entre 1 e 999.');
  }
  const bairros = await listarBairros(cidade);
  if (!bairros.some((bairro) => bairro.slug === valores.bairro)) return falha('Escolha um bairro válido.');

  // Tenta encontrar a categoria; se não existir, cria automaticamente
  let categoriaId: number | null = null;
  const categoriaExistente = await supabase.from('categorias').select('id')
    .eq('cidade', cidade).eq('entidade', 'local').eq('nome', valores.categoria).maybeSingle();
  if (categoriaExistente.error || !categoriaExistente.data) {
    const { data: novaCategoria, error: catError } = await supabase.from('categorias')
      .insert({ cidade, entidade: 'local', nome: valores.categoria }).select('id').maybeSingle();
    if (catError || !novaCategoria) {
      return falha(`Não foi possível registrar a categoria "${valores.categoria}". Tente novamente.`);
    }
    categoriaId = novaCategoria.id;
  } else {
    categoriaId = categoriaExistente.data.id;
  }

  const site = valores.site ? valores.site : null;
  const instagram = valores.instagram ? valores.instagram : null;
  const imagem = valores.imagem ? valores.imagem : null;
  const segura = (url: string | null) => !url || (url.startsWith('https://') && !/[\s"'<>]/.test(url));
  if (!segura(site) || (site && site.length > 300) || !segura(imagem) || (imagem && imagem.length > 500)
    || (instagram && !/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9_.]{1,30}\/?$/.test(instagram))) {
    return falha('Use URLs HTTPS válidas; Instagram deve ser o link do perfil.');
  }

  // Colunas básicas que existem na migração 003 (sempre disponíveis)
  const dadosBasicos = {
    cidade, bairro: valores.bairro, nome: valores.nome, tipo, categoria: valores.categoria,
    descricao: valores.descricao, endereco: valores.endereco, telefone: valores.telefone || null,
    whatsapp: whatsapp || null, lat, lon, status,
    ativo: valores.ativo !== 'false',
  };

  // Colunas avançadas que podem não existir se as migrações 006-011 não foram aplicadas
  const diasArray = valores.dias ? valores.dias.split(',').map((d: string) => Number(d.trim())).filter((d: number) => !isNaN(d)) : [0,1,2,3,4,5,6];
  const dadosAvancados = {
    abre: valores.abre,
    fecha: valores.fecha,
    dias: diasArray,
    aberto_24h: valores.aberto_24h === 'true',
    horario_texto: valores.horario || null,
    site, instagram, imagem: imagem || null,
    plano: valores.plano || 'basico',
    foto: imagem || null,
    em_destaque: valores.emDestaque === 'true',
    ordem_destaque: ordemDestaque,
    rotulo_destaque: valores.emDestaque === 'true' && valores.rotuloDestaque ? valores.rotuloDestaque : null,
  };

  // Tenta primeiro com todas as colunas (incluindo avançadas)
  let { data, error } = id === null
    ? await supabase.from('locais').insert({ ...dadosBasicos, ...dadosAvancados }).select('id')
    : await supabase.from('locais').update({ ...dadosBasicos, ...dadosAvancados }).eq('id', id).eq('cidade', cidade).select('id');

  // Se der erro de coluna não encontrada, tenta de novo com apenas colunas básicas
  if (error && error.message?.includes("column") && error.message?.includes("does not exist")) {
    console.warn('Colunas avançadas não encontradas, tentando com colunas básicas apenas:', error.message);
    const resultado = id === null
      ? await supabase.from('locais').insert(dadosBasicos).select('id')
      : await supabase.from('locais').update(dadosBasicos).eq('id', id).eq('cidade', cidade).select('id');
    data = resultado.data;
    error = resultado.error;
  }

  if (error || !data?.length) {
    console.error('Não foi possível salvar o local:', error?.message ?? 'nenhuma linha gravada');
    return falha(`Erro ao salvar no banco: ${error?.message ?? 'verifique os campos e tente novamente.'}`);
  }
  revalidatePath('/[cidade]', 'layout');
  revalidatePath(`/empresas/${cidade}`);
  revalidatePath(`/painel/${cidade}/locais`);
  return { ok: true, valores };
}

export interface EstadoRankingDestaque { erro?: string; ok?: boolean; posicao?: number | null; }

export async function salvarOrdemDestaque(
  cidade: string, id: number, _anterior: EstadoRankingDestaque, form: FormData,
): Promise<EstadoRankingDestaque> {
  const { supabase, pode } = await exigirLogin();
  if (!buscarCidade(cidade) || !pode(cidade)) return { erro: 'Sem permissão para esta cidade.' };
  if (!Number.isSafeInteger(id) || id < 1) return { erro: 'Estabelecimento inválido.' };
  const bruto = String(form.get('ordem_destaque') ?? '').trim();
  const ordem = bruto ? Number(bruto) : null;
  if (ordem !== null && (!Number.isInteger(ordem) || ordem < 1 || ordem > 999)) {
    return { erro: 'A posição deve ser um número entre 1 e 999.' };
  }
  const { data, error } = await supabase.from('locais')
    .update({ ordem_destaque: ordem }).eq('cidade', cidade).eq('id', id).eq('em_destaque', true).select('id');
  if (error || !data?.length) {
    console.error('Não foi possível atualizar a posição do destaque:', error?.message ?? 'registro sem destaque');
    return { erro: 'Não foi possível atualizar a posição. Confira se o local continua em destaque.' };
  }
  revalidatePath('/[cidade]', 'layout');
  revalidatePath(`/empresas/${cidade}`);
  revalidatePath(`/painel/${cidade}/locais`);
  return { ok: true, posicao: ordem };
}

export interface ValoresEvento {
  nome: string; bairro: string; categoria: string; descricao: string; inicio: string;
  fim: string; endereco: string; coordenadas: string; status: string;
}
export interface EstadoEvento { erro?: string; ok?: boolean; valores?: ValoresEvento; }

export async function salvarEvento(
  cidade: string, id: number | null, _anterior: EstadoEvento, form: FormData,
): Promise<EstadoEvento> {
  const { supabase, pode } = await exigirLogin();
  const campo = (nome: string) => String(form.get(nome) ?? '').trim();
  const valores: ValoresEvento = {
    nome: campo('nome'), bairro: campo('bairro'), categoria: campo('categoria'),
    descricao: campo('descricao'), inicio: campo('inicio'), fim: campo('fim'),
    endereco: campo('endereco'), coordenadas: campo('coordenadas'), status: campo('status'),
  };
  const falha = (erro: string) => ({ erro, valores });
  if (!buscarCidade(cidade) || !pode(cidade)) return falha('Sem permissão para esta cidade.');
  if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return falha('Evento inválido.');
  if (valores.nome.length < 2 || valores.nome.length > 120) return falha('O nome deve ter de 2 a 120 caracteres.');
  if (valores.descricao.length > 2000) return falha('A descrição pode ter até 2.000 caracteres.');
  if (valores.endereco.length > 200) return falha('O endereço pode ter até 200 caracteres.');
  if (!['pendente', 'aprovado', 'rejeitado'].includes(valores.status)) return falha('Escolha um status válido.');
  const bairros = await listarBairros(cidade);
  if (!bairros.some((bairro) => bairro.slug === valores.bairro)) return falha('Escolha o bairro do evento.');
  const inicio = valores.inicio ? new Date(`${valores.inicio}:00-03:00`) : null;
  const fim = valores.fim ? new Date(`${valores.fim}:00-03:00`) : null;
  if (!inicio || Number.isNaN(inicio.getTime())) return falha('Informe uma data e hora de início válidas.');
  if (valores.fim && (!fim || Number.isNaN(fim.getTime()))) return falha('Confira a data e hora de encerramento.');
  if (fim && fim < inicio) return falha('O encerramento não pode ser antes do início.');
  let lat: number | null = null, lon: number | null = null;
  if (valores.coordenadas) {
    const coordenadas = valores.coordenadas.match(COORDENADAS);
    if (!coordenadas) return falha('Coordenadas inválidas. Exemplo: -7.11510, -34.82310.');
    [lat, lon] = [Number(coordenadas[1]), Number(coordenadas[2])];
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return falha('Coordenadas fora dos limites geográficos.');
  }
  const categoria = await supabase.from('categorias').select('id')
    .eq('cidade', cidade).eq('entidade', 'evento').eq('nome', valores.categoria).maybeSingle();
  if (categoria.error || !categoria.data) return falha('Escolha uma categoria de evento cadastrada.');

  const dados = {
    cidade, bairro: valores.bairro, nome: valores.nome, categoria: valores.categoria,
    descricao: valores.descricao, inicio: inicio.toISOString(), fim: fim?.toISOString() ?? null,
    endereco: valores.endereco || null, lat, lon, status: valores.status,
  };
  const { data, error } = id === null
    ? await supabase.from('eventos').insert(dados).select('id')
    : await supabase.from('eventos').update(dados).eq('id', id).eq('cidade', cidade).select('id');
  if (error || !data?.length) {
    console.error('Não foi possível salvar o evento:', error?.message ?? 'nenhuma linha gravada');
    return falha('Não foi possível salvar. Confira os campos e suas permissões.');
  }
  revalidatePath('/[cidade]', 'layout');
  revalidatePath(`/painel/${cidade}/eventos`);
  revalidatePath(`/${cidade}/eventos`);
  return { ok: true, valores };
}

export async function excluirEvento(cidade: string, id: number) {
  const { supabase, pode } = await exigirLogin();
  if (!buscarCidade(cidade) || !pode(cidade) || !Number.isSafeInteger(id) || id < 1) redirect('/painel');
  const { data, error } = await supabase.from('eventos').delete()
    .eq('cidade', cidade).eq('id', id).select('id');
  if (error || !data?.length) console.error('Não foi possível excluir o evento:', error?.message ?? 'registro não encontrado');
  revalidatePath('/[cidade]', 'layout');
  revalidatePath(`/${cidade}/eventos`);
  revalidatePath(`/painel/${cidade}/eventos`);
  redirect(`/painel/${cidade}/eventos?estado=${error || !data?.length ? 'erro' : 'excluido'}`);
}

export async function excluirLocal(cidade: string, id: number) {
  const { supabase, pode } = await exigirLogin();
  if (!buscarCidade(cidade) || !pode(cidade) || !Number.isSafeInteger(id) || id < 1) redirect('/painel');
  const { data, error } = await supabase.from('locais').delete()
    .eq('cidade', cidade).eq('id', id).select('id');
  if (error || !data?.length) {
    console.error('Não foi possível excluir o local:', error?.message ?? 'registro não encontrado');
  }
  revalidatePath('/[cidade]', 'layout');
  revalidatePath(`/empresas/${cidade}`);
  revalidatePath(`/${cidade}/locais`);
  revalidatePath(`/painel/${cidade}/locais`);
  redirect(`/painel/${cidade}/locais?estado=${error || !data?.length ? 'erro' : 'local-excluido'}`);
}

export async function sair() {
  await (await clienteServidor()).auth.signOut();
  redirect('/entrar');
}
