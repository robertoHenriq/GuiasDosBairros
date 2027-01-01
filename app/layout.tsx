import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/overpass';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Guia dos Bairros', template: '%s | Guia dos Bairros' },
  description: 'Guia local de bairros, praias, pontos turísticos, comércio e serviços em João Pessoa.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://guiadosbairros.com'),
  openGraph: {
    type: 'website', locale: 'pt_BR',
    siteName: 'Guia dos Bairros',
    title: 'Guia dos Bairros de João Pessoa',
    description: 'Explore bairros, praias, lugares e comércios em João Pessoa.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Guia dos Bairros de João Pessoa',
    description: 'Bairros, lugares e comércios em João Pessoa.',
  },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
