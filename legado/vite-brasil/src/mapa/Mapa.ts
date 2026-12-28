/** Desenha GeoJSON em SVG, com zoom, arrasto, pinça e clique. */
import type { Geo } from '../tipos';

type Caixa = [number, number, number, number];
const NS = 'http://www.w3.org/2000/svg';

export class Mapa {
  private formas = new Map<string, SVGPathElement>();
  private inicio: Caixa = [0, 0, 1, 1];
  private vista: Caixa = [0, 0, 1, 1];
  private ponteiros = new Map<number, [number, number]>();
  private movido = 0;
  private alvo: Element | null = null;
  private aoClicar: (id: string) => void = () => {};

  constructor(private svg: SVGSVGElement, private dica: HTMLElement) {
    this.ligarEventos();
  }

  desenhar(geo: Geo, id: (p: Record<string, string>) => string,
           nome: (p: Record<string, string>) => string, aoClicar: (id: string) => void) {
    this.svg.textContent = '';
    this.formas.clear();
    this.aoClicar = aoClicar;

    let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
    let k = 0; // correção de proporção pela latitude

    for (const f of geo.features) {
      const g = f.geometry;
      if (!g) continue;
      const poligonos = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      k ||= Math.cos((poligonos[0][0][0][1] * Math.PI) / 180);
      let d = '';
      for (const poligono of poligonos) {
        for (const anel of poligono) {
          d += anel.map(([lon, lat], i) => {
            const x = lon * k, y = -lat;
            x0 = Math.min(x0, x); y0 = Math.min(y0, y);
            x1 = Math.max(x1, x); y1 = Math.max(y1, y);
            return `${i ? 'L' : 'M'}${x.toFixed(4)} ${y.toFixed(4)}`;
          }).join('') + 'Z';
        }
      }
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      path.dataset.id = id(f.properties);
      path.dataset.nome = nome(f.properties);
      const titulo = document.createElementNS(NS, 'title');
      titulo.textContent = path.dataset.nome;
      path.append(titulo);
      this.svg.append(path);
      this.formas.set(path.dataset.id, path);
    }

    const m = Math.max(x1 - x0, y1 - y0) * 0.04;
    this.inicio = [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m];
    this.enquadrar();
  }

  destacar(id: string) {
    this.formas.forEach((p) => p.classList.remove('sel'));
    const forma = this.formas.get(id);
    if (forma) { forma.classList.add('sel'); this.svg.append(forma); }
  }

  nomeDe(id: string) { return this.formas.get(id)?.dataset.nome ?? id; }

  enquadrar() { this.verCaixa([...this.inicio]); }

  zoom(fator: number, cx = this.vista[0] + this.vista[2] / 2, cy = this.vista[1] + this.vista[3] / 2) {
    const [x, y, w, h] = this.vista;
    const novo = Math.min(Math.max(w * fator, this.inicio[2] / 40), this.inicio[2] * 3);
    const k = novo / w;
    this.verCaixa([cx - (cx - x) * k, cy - (cy - y) * k, novo, h * k]);
  }

  private verCaixa(c: Caixa) {
    this.vista = c;
    this.svg.setAttribute('viewBox', c.join(' '));
  }

  private paraSvg(x: number, y: number) {
    return new DOMPoint(x, y).matrixTransform(this.svg.getScreenCTM()!.inverse());
  }

  private ligarEventos() {
    this.svg.addEventListener('pointerdown', (e) => {
      if (!this.ponteiros.size) { this.movido = 0; this.alvo = e.target as Element; }
      this.ponteiros.set(e.pointerId, [e.clientX, e.clientY]);
    });
    addEventListener('pointermove', (e) => {
      const nome = (e.target as HTMLElement).dataset?.nome;
      if (nome) this.dica.textContent = nome;
      const antes = this.ponteiros.get(e.pointerId);
      if (!antes) return;
      const outro = [...this.ponteiros].find(([id]) => id !== e.pointerId)?.[1];
      this.movido += Math.abs(e.clientX - antes[0]) + Math.abs(e.clientY - antes[1]);
      if (outro) {
        const d0 = Math.hypot(antes[0] - outro[0], antes[1] - outro[1]);
        const d1 = Math.hypot(e.clientX - outro[0], e.clientY - outro[1]);
        const c = this.paraSvg((e.clientX + outro[0]) / 2, (e.clientY + outro[1]) / 2);
        if (d1 > 0) this.zoom(d0 / d1, c.x, c.y);
      } else {
        const p = this.paraSvg(...antes), q = this.paraSvg(e.clientX, e.clientY);
        const [x, y, w, h] = this.vista;
        this.verCaixa([x + p.x - q.x, y + p.y - q.y, w, h]);
      }
      this.ponteiros.set(e.pointerId, [e.clientX, e.clientY]);
    });
    addEventListener('pointerup', (e) => {
      if (!this.ponteiros.delete(e.pointerId)) return;
      const id = (this.alvo as SVGElement | null)?.dataset.id;
      if (!this.ponteiros.size && this.movido < 8 && id) this.aoClicar(id);
    });
    addEventListener('pointercancel', (e) => this.ponteiros.delete(e.pointerId));
    this.svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = this.paraSvg(e.clientX, e.clientY);
      this.zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, p.x, p.y);
    }, { passive: false });
  }
}
