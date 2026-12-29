import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/manrope';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Guia dos Bairros', template: '%s | Guia dos Bairros' },
  description: 'Mapa dos bairros com praças, igrejas, praias, comércio e serviços.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
