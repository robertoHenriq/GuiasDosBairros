import { ALTURA, LARGURA, type MiniMapa } from '@/lib/mini-mapa';

export default function MiniMapaBairro({ mapa }: { mapa: MiniMapa }) {
  return (
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} aria-hidden="true">
      <path d={mapa.contorno} />
      <circle cx={mapa.x} cy={mapa.y} r="10" className="halo" />
      <circle cx={mapa.x} cy={mapa.y} r="4.5" />
    </svg>
  );
}
