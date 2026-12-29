'use client';

export default function AcoesCidade() {
  function aproximarCidade() {
    window.dispatchEvent(new Event('guia-bairros:zoom-cidade'));
  }

  return (
    <div className="hero-acoes">
      <a className="botao-principal" href="#bairros" onClick={aproximarCidade}>Explorar bairros</a>
      <a className="botao-secundario" href="#destaques" onClick={aproximarCidade}>Ver pontos em destaque</a>
    </div>
  );
}
