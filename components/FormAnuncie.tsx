'use client';

import { useState, type FormEvent } from 'react';

export default function FormAnuncie() {
  const [enviando, setEnviando] = useState(false);

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setEnviando(true);
    const dados = new FormData(evento.currentTarget);
    const mensagem = [
      'Olá! Quero anunciar no Guia dos Bairros.',
      `Nome: ${dados.get('nome')}`,
      `Empresa: ${dados.get('empresa')}`,
      `Bairro de interesse: ${dados.get('bairro')}`,
      `WhatsApp: ${dados.get('whatsapp')}`,
      `Mensagem: ${dados.get('mensagem')}`,
    ].join('\n');
    window.open(`https://wa.me/5583999999999?text=${encodeURIComponent(mensagem)}`, '_blank', 'noopener,noreferrer');
    setEnviando(false);
  };

  return (
    <form className="form-anuncie" onSubmit={enviar}>
      <label>Seu nome<input name="nome" required maxLength={120} /></label>
      <label>Empresa ou estabelecimento<input name="empresa" required maxLength={120} /></label>
      <label>Bairro de interesse<input name="bairro" required maxLength={120} /></label>
      <label>WhatsApp (DDD e número)<input name="whatsapp" required inputMode="tel" pattern="[0-9 ()-]{10,20}" /></label>
      <label>Mensagem<textarea name="mensagem" required rows={5} maxLength={1000} /></label>
      <button className="botao-principal" disabled={enviando}>
        {enviando ? 'Preparando contato…' : 'Conversar no WhatsApp'}
      </button>
      <small>Ao continuar, você será redirecionado ao WhatsApp comercial.</small>
    </form>
  );
}
