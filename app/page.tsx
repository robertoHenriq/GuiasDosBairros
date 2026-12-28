import { redirect } from 'next/navigation';
import { CIDADE_PADRAO } from '@/lib/cidades';

export default function Inicio() {
  redirect(`/${CIDADE_PADRAO.slug}`);
}
