/**
 * Webhook de importação. Desligado sem IMPORT_WEBHOOK_SECRET.
 * POST com "Authorization: Bearer <segredo>" e o JSON do provedor. Entra como "pendente".
 */
import { timingSafeEqual } from 'node:crypto';
import { lerGeometrias } from '@/lib/bairros';
import { gravar } from '@/services/importacao/gravar';
import { ehProvedor, preparar } from '@/services/importacao/mappers';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ provedor: string }> }) {
  const { provedor } = await params;
  const segredo = process.env.IMPORT_WEBHOOK_SECRET ?? '';
  if (segredo.length < 24 || !ehProvedor(provedor)) return new Response(null, { status: 404 });
  const recebido = Buffer.from(request.headers.get('authorization') ?? ''), esperado = Buffer.from(`Bearer ${segredo}`);
  if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) return new Response(null, { status: 401 });

  const corpo = await request.text();
  if (corpo.length > 4_000_000) return new Response('Envie em lotes menores.', { status: 413 });
  let dados: unknown;
  try { dados = JSON.parse(corpo); } catch { return new Response('JSON inválido.', { status: 400 }); }

  const { empresas, ignoradas } = preparar(provedor, dados, await lerGeometrias('joao-pessoa'));
  if (!empresas.length) return Response.json({ novas: 0, ignoradasNaLeitura: ignoradas });
  try {
    return Response.json({ ...await gravar('joao-pessoa', empresas, false), ignoradasNaLeitura: ignoradas });
  } catch (erro) {
    console.error('Importação falhou:', erro instanceof Error ? erro.message : erro);
    return new Response('Não foi possível gravar.', { status: 500 });
  }
}
