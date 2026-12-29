'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import type { ComponentProps } from 'react';
import GuiaComercial from './GuiaComercial';

/** No layout da cidade: todas as empresas na capa, só as do bairro na página do bairro. */
export default function GuiaNaCidade(props: ComponentProps<typeof GuiaComercial>) {
  const segmento = useSelectedLayoutSegment();
  if (segmento === 'locais' || segmento === 'eventos') return null;
  return <GuiaComercial key={segmento ?? ''} {...props} bairro={segmento ?? undefined} />;
}
