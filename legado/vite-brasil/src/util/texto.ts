/** Minúsculas e sem acentos, para comparar nomes. */
export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export const porNome = (a: [string, string], b: [string, string]) => a[1].localeCompare(b[1], 'pt');
