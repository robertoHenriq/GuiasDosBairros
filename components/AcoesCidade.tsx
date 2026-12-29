'use client';

export default function AcoesCidade() {
  function aproximarCidade() {
    window.dispatchEvent(new Event('guia-bairros:zoom-cidade'));
  }

  return (
    <div className="hero-acoes">
      <a className="botao-principal" href="#bairros" onClick={aproximarCidade}>Escolher um bairro</a>
      <a className="botao-secundario" href="#destaques" onClick={aproximarCidade}>Lugares para visitar</a>
    </div>
  );
}
