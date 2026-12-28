export const $ = <T extends Element = HTMLElement>(id: string) =>
  document.getElementById(id) as unknown as T;

export function criar<K extends keyof HTMLElementTagNameMap>(
  tag: K, texto = '', props: Partial<HTMLElementTagNameMap[K]> = {},
): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), { textContent: texto }, props);
}
