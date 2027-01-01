'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import GuiaComercial from './GuiaComercial';

/** No layout da cidade: todas as empresas na capa, só as do bairro na página do bairro. */
export default function GuiaNaCidade() {
  const segmento = useSelectedLayoutSegment();
  if (segmento === 'locais' || segmento === 'eventos') return null;
  return <GuiaComercial key={segmento ?? ''} bairro={segmento ?? undefined} />;
}
