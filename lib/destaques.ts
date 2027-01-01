export interface ItemComDestaque {
  nome: string;
  isFeatured?: boolean;
  featuredRank?: number | null;
}

export function compararDestaques(a: ItemComDestaque, b: ItemComDestaque) {
  const destaque = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
  if (destaque) return destaque;
  if (!a.isFeatured) return 0;
  const posicaoA = a.featuredRank ?? Number.POSITIVE_INFINITY;
  const posicaoB = b.featuredRank ?? Number.POSITIVE_INFINITY;
  return posicaoA === posicaoB ? 0 : posicaoA < posicaoB ? -1 : 1;
}

export function ordenarDestaques<T extends ItemComDestaque>(itens: readonly T[]) {
  return [...itens].sort((a, b) => compararDestaques(a, b) || a.nome.localeCompare(b.nome, 'pt'));
}
