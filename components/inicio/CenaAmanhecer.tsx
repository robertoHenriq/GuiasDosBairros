'use client';

/**
 * Cena do herói: amanhecer sobre o mar, farol e coqueiros, tudo desenhado (sem fotos).
 * Reage ao scroll em paralaxe leve; cada camada também "respira" sozinha (CSS).
 * Respeita prefers-reduced-motion: então fica parada, só com o degradê.
 */
import { useEffect, useRef } from 'react';

export default function CenaAmanhecer() {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let pedido = 0;
    const mover = () => {
      pedido = 0;
      const y = Math.min(window.scrollY, window.innerHeight) / window.innerHeight; // 0 a 1
      raiz.current?.style.setProperty('--avanco', String(y));
    };
    const aoRolar = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
    mover();
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => { window.removeEventListener('scroll', aoRolar); cancelAnimationFrame(pedido); };
  }, []);

  return (
    <div className="cena-amanhecer" ref={raiz} aria-hidden="true">
      <svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffd98a" />
            <stop offset="35%" stopColor="#ff9d6c" />
            <stop offset="65%" stopColor="#ff6f91" />
            <stop offset="100%" stopColor="#2a3a7c" />
          </linearGradient>
          <radialGradient id="sol" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff6d8" />
            <stop offset="55%" stopColor="#ffd35c" />
            <stop offset="100%" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffb37a" />
            <stop offset="100%" stopColor="#0f3d6b" />
          </linearGradient>
        </defs>

        <rect width="1200" height="700" fill="url(#ceu)" />
        <g className="camada-nuvens">
          <ellipse cx="180" cy="120" rx="140" ry="22" fill="#fff" opacity=".25" />
          <ellipse cx="980" cy="90" rx="190" ry="26" fill="#fff" opacity=".18" />
          <ellipse cx="620" cy="60" rx="110" ry="16" fill="#fff" opacity=".2" />
        </g>

        <circle className="sol" cx="600" cy="430" r="230" fill="url(#sol)" />
        <circle className="sol-disco" cx="600" cy="430" r="92" fill="#fffbe9" />

        <g className="camada-aves">
          <path d="M120 180q18-16 36 0q18-16 36 0" stroke="#3a2b55" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M1020 230q14-13 28 0q14-13 28 0" stroke="#3a2b55" strokeWidth="3.500" fill="none" strokeLinecap="round" />
        </g>

        <rect y="430" width="1200" height="270" fill="url(#mar)" />
        <g className="camada-ondas" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="3">
          <path d="M-50 470q75 22 150 0t150 0t150 0t150 0t150 0t150 0t150 0t150 0" />
          <path d="M-50 540q75 -22 150 0t150 0t150 0t150 0t150 0t150 0t150 0t150 0" opacity=".7" />
        </g>

        {/* falésia e farol do Cabo Branco, estilizados */}
        <g className="camada-farol">
          <path d="M760 700V560q0-70 90-90q90 20 90 90v140z" fill="#8a5a3a" />
          <path d="M860 470l40-90 40 90z" fill="#fdf9ef" stroke="#14366e" strokeWidth="5" strokeLinejoin="round" />
          <rect x="888" y="440" width="24" height="18" fill="#14366e" />
          <g className="luz-farol">
            <path d="M900 450 L1180 370 L1180 440 Z" fill="#fff2c2" opacity=".55" />
          </g>
        </g>

        <g className="camada-coqueiros">
          <path d="M70 700V520" stroke="#6b4423" strokeWidth="14" strokeLinecap="round" />
          <path d="M70 520q-46-34-86-22M70 520q50-30 92-10M70 520q-10-50 14-80M70 520q20-46 4-84" stroke="#1d6b3c" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M220 700V560" stroke="#6b4423" strokeWidth="11" strokeLinecap="round" />
          <path d="M220 560q-38-28-72-18M220 560q42-24 76-8M220 560q-8-40 12-64" stroke="#237d46" strokeWidth="8" fill="none" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}
