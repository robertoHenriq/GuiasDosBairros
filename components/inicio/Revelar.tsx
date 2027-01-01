'use client';

/** Envolve um bloco e acrescenta ".visivel" quando ele entra na tela, para o fade/subida do CSS. */
import { useEffect, useRef } from 'react';

export default function Revelar({ como: Bloco = 'div', atraso = 0, className = '', children, ...resto }: {
  como?: 'div' | 'section' | 'li'; atraso?: number; className?: string; children: React.ReactNode;
} & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observador = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) { el.classList.add('visivel'); observador.disconnect(); }
    }, { threshold: 0.2 });
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return (
    // @ts-expect-error -- "Bloco" varia entre div/section/li, o ref serve para todos
    <Bloco ref={ref} className={`revelar ${className}`} style={{ '--atraso': `${atraso}ms` }} {...resto}>
      {children}
    </Bloco>
  );
}
