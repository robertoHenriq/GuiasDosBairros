/** Leitor de CSV (vírgula ou ponto e vírgula, aspas e quebras de linha dentro de aspas). */
export function lerCsv(texto: string): Record<string, string>[] {
  const s = texto.replace(/^\uFEFF/, '');
  const cabecalho = s.slice(0, s.indexOf('\n'));
  const sep = cabecalho.split(';').length > cabecalho.split(',').length ? ';' : ',';
  const linhas: string[][] = [[]];
  let campo = '', aspas = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (aspas) {
      if (c === '"' && s[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') aspas = false; else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linhas.at(-1)!.push(campo); campo = ''; }
    else if (c === '\n') { linhas.at(-1)!.push(campo); campo = ''; linhas.push([]); }
    else if (c !== '\r') campo += c;
  }
  linhas.at(-1)!.push(campo);
  const [chaves, ...resto] = linhas;
  return resto.filter((l) => l.some(Boolean)).map((l) => Object.fromEntries(chaves.map((k, i) => [k.trim(), l[i] ?? ''])));
}
