'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import { GRUPOS, grupoDe } from '@/lib/grupos';
import { configurarZona, zonaDoBairro, type ZoneId } from '@/lib/zonesConfig';
import BotoesZona from './BotoesZona';
import BotoesCategoria from './BotoesCategoria';
import { useGuia } from './ContextoGuia';

/** Barra acima do mapa: escolhe quais lugares e empresas aparecem nele. */
export default function FiltroMapa() {
  const { pontos, empresas, eventos, selecionados, carregando, zonaSelecionada } = useGuia();
  const segmento = useSelectedLayoutSegment();
  const bairro = segmento && segmento !== 'locais' && segmento !== 'eventos' ? segmento : undefined;

  const contagem = new Map<string, number>();
  const contagemZonas = new Map<ZoneId, number>();
  let quantidadeNoEscopo = 0;
  const itens = [
    ...pontos,
    ...empresas,
    ...eventos.filter((evento) => evento.lat != null && evento.lon != null)
      .map((evento) => ({ bairro: evento.bairro, grupo: grupoDe(evento.categoria) })),
  ];
  for (const item of itens) {
    if (!bairro || item.bairro === bairro) {
      quantidadeNoEscopo++;
      const zona = zonaDoBairro(item.bairro);
      if (zona) contagemZonas.set(zona, (contagemZonas.get(zona) ?? 0) + 1);
      if (!zonaSelecionada || zona === zonaSelecionada) {
        contagem.set(item.grupo, (contagem.get(item.grupo) ?? 0) + 1);
      }
    }
  }
  const grupos = GRUPOS.map((g) => g.id).filter((g) => contagem.has(g) || selecionados.has(g));
  const total = [...selecionados].reduce((soma, g) => soma + (contagem.get(g) ?? 0), 0);

  return (
    <section className="filtro-mapa" aria-labelledby="filtro-mapa-titulo">
      <header>
        <h2 id="filtro-mapa-titulo">O que mostrar no mapa</h2>
        <p role="status">
          {zonaSelecionada
            ? `${configurarZona(zonaSelecionada).nome}: ${selecionados.size
              ? `${total} endereços marcados`
              : 'todos os endereços estão visíveis; escolha categorias para filtrar'}.`
            : !selecionados.size ? `${quantidadeNoEscopo} endereços disponíveis no mapa.`
            : `${total} ${total === 1 ? 'endereço marcado' : 'endereços marcados'}${carregando ? ', ainda carregando' : ''}`}
        </p>
      </header>
      <BotoesZona contagem={contagemZonas} totalGeral={quantidadeNoEscopo} />
      <BotoesCategoria grupos={grupos} contagem={contagem} rotulo="Categorias no mapa" />
    </section>
  );
}
